import { CohereClientV2 } from "cohere-ai";
import dotenv from "dotenv";

dotenv.config();

const cohere = new CohereClientV2({
  token: process.env.COHERE_API_KEY,
});

const DEFAULT_MODEL = process.env.COHERE_MODEL || "command-r-plus-08-2024";

export class Agent {
  constructor({
    id,
    name,
    systemPrompt,
    tools = [],
    maxSteps = 6,
    model = DEFAULT_MODEL,
  }) {
    this.id = id;
    this.name = name;
    this.systemPrompt = systemPrompt;
    this.tools = tools;
    this.maxSteps = maxSteps;
    this.model = model;
  }

  getToolDefinitions() {
    return this.tools.map((t) => ({
      type: "function",
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));
  }

  async run(userPrompt, context = {}) {
    const { emitTrace } = context;
    const messages = [
      { role: "system", content: this.systemPrompt },
      { role: "user", content: userPrompt },
    ];

    const toolDefs = this.getToolDefinitions();
    const toolMap = new Map(this.tools.map((t) => [t.name, t]));

    for (let step = 1; step <= this.maxSteps; step++) {
      emitTrace?.(
        this.id,
        "thinking",
        `Step ${step} of ${this.maxSteps}: Analyzing request...`
      );

      const response = await cohere.chat({
        model: this.model,
        messages,
        tools: toolDefs.length > 0 ? toolDefs : undefined,
        temperature: 0.1,
      });

      const assistantMsg = response.message;
      messages.push(assistantMsg);

      if (assistantMsg.toolCalls && assistantMsg.toolCalls.length > 0) {
        const toolResults = await Promise.all(
          assistantMsg.toolCalls.map(async (tc) => {
            const fnName = tc.function.name;
            let args = {};
            try {
              args =
                typeof tc.function.arguments === "string"
                  ? JSON.parse(tc.function.arguments)
                  : tc.function.arguments || {};
            } catch {
              args = {};
            }

            emitTrace?.(
              this.id,
              "tool_call",
              `Running action: ${fnName}`,
              { toolName: fnName, args }
            );

            const tool = toolMap.get(fnName);
            let output;
            if (!tool) {
              output = { error: `Unauthorized or unknown tool: ${fnName}` };
            } else {
              try {
                output = await tool.execute(args, context);
              } catch (err) {
                output = { error: err.message };
              }
            }

            emitTrace?.(
              this.id,
              "tool_result",
              `Completed: ${fnName}`,
              { toolName: fnName, output }
            );

            return {
              role: "tool",
              toolCallId: tc.id,
              content: JSON.stringify(output),
            };
          })
        );

        messages.push(...toolResults);
        continue;
      }

      const textContent = (assistantMsg.content || [])
        .filter((c) => c.type === "text")
        .map((c) => c.text)
        .join("\n")
        .trim();

      emitTrace?.(this.id, "done", `${this.name} completed its task.`);
      return textContent;
    }

    const guardMsg = `Maximum step limit (${this.maxSteps}) reached for ${this.name}. Returning best available findings.`;
    emitTrace?.(this.id, "error", guardMsg);
    return guardMsg;
  }
}

export function agentAsTool({ agent, toolName, description }) {
  return {
    name: toolName,
    description,
    parameters: {
      type: "object",
      properties: {
        task: {
          type: "string",
          description:
            "Clear task instructions specifying origin, destination, travel dates, time preference, check-in/check-out dates, guest count, or budget.",
        },
      },
      required: ["task"],
    },
    execute: async ({ task }, context) => {
      context.emitTrace?.(
        agent.id,
        "thinking",
        `Assigned Task: ${task}`
      );
      const result = await agent.run(task, context);
      return {
        specialist: agent.name,
        report: result,
      };
    },
  };
}
