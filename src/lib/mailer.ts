import nodemailer from "nodemailer";
import { prisma } from "./prisma";

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  eventType: string;
}

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendNotificationEmail({
  to,
  subject,
  text,
  eventType,
}: SendEmailInput) {
  const recipient = to.trim();
  if (!recipient) return;

  const transporter = createTransporter();
  const from =
    process.env.SMTP_FROM ?? process.env.SMTP_USER ?? "noreply@leadorbit.app";

  if (!transporter) {
    await prisma.notificationLog.create({
      data: {
        toEmail: recipient,
        subject,
        body: text,
        eventType,
        status: "QUEUED_NO_SMTP",
        error: "SMTP_HOST / SMTP_USER / SMTP_PASS not configured in environment.",
      },
    });
    return;
  }

  try {
    await transporter.sendMail({
      from,
      to: recipient,
      subject,
      text,
    });
    await prisma.notificationLog.create({
      data: {
        toEmail: recipient,
        subject,
        body: text,
        eventType,
        status: "SENT",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Email send failed:", message);
    await prisma.notificationLog.create({
      data: {
        toEmail: recipient,
        subject,
        body: text,
        eventType,
        status: "FAILED",
        error: message,
      },
    });
  }
}

export async function notifyMany(items: SendEmailInput[]) {
  await Promise.allSettled(items.map((item) => sendNotificationEmail(item)));
}
