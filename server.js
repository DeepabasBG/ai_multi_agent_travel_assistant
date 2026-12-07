import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { createTraceEmitter } from "./src/core/eventBus.js";
import { supervisorAgent } from "./src/agents/supervisorAgent.js";
import { sendItineraryEmail } from "./src/services/mailer.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/plan/stream", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "Travel request prompt is required." });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const { emitter, emitTrace } = createTraceEmitter();

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  emitter.on("trace", (tracePayload) => {
    sendEvent("trace", tracePayload);
  });

  try {
    emitTrace("supervisor", "thinking", "Splitting request into tasks...");
    const finalPlan = await supervisorAgent.run(prompt.trim(), {
      emitTrace,
      retryState: { count: 0, maxRetries: 2 },
    });

    sendEvent("final", { plan: finalPlan });
  } catch (err) {
    emitTrace("supervisor", "error", err.message || "Unexpected error");
    sendEvent("error", { message: err.message || "Execution failed" });
  } finally {
    res.end();
  }
});

app.post("/api/email", async (req, res) => {
  const { email, plan } = req.body;
  if (!email || !plan) {
    return res.status(400).json({ error: "Email and travel plan are required." });
  }

  try {
    const result = await sendItineraryEmail({
      to: email.trim(),
      subject: "Your Personalized Travel Plan",
      planMarkdown: plan,
    });
    res.json({
      success: true,
      messageId: result.messageId,
      previewUrl: result.previewUrl,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Travel Assistant running at http://localhost:${PORT}`);
});
