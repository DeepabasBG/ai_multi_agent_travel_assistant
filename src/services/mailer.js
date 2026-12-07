import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

let cachedTransporter = null;

async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  return cachedTransporter;
}

export async function sendItineraryEmail({ to, subject, planMarkdown }) {
  if (!to || !to.includes("@")) {
    throw new Error("A valid recipient email address is required.");
  }

  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM || '"AI Travel Assistant" <assistant@example.com>',
    to,
    subject: subject || "Your Personalized Travel Plan",
    text: planMarkdown,
    html: `<div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 680px; margin: auto; padding: 20px; border: 1px solid #d9edf7; border-radius: 12px;">
      <h2 style="color: #0b141a; border-bottom: 2px solid #00a884; padding-bottom: 8px;">Your Personalized Travel Plan</h2>
      <pre style="white-space: pre-wrap; font-family: inherit; color: #111b21;">${planMarkdown}</pre>
    </div>`,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info) || null;
  return {
    messageId: info.messageId,
    previewUrl,
  };
}
