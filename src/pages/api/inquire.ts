import type { APIRoute } from "astro";
import { createClient } from "@sanity/client";
import { Resend } from "resend";
import { getInquirePage } from "../../lib/inquire";

export const prerender = false;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface InquirePayload {
  name?: unknown;
  email?: unknown;
  website?: unknown;
  project?: unknown;
  stage?: unknown;
  timeline?: unknown;
  budget?: unknown;
  honeypot?: unknown;
  startedAt?: unknown;
}

function getEnv(key: string): string | undefined {
  const fromImportMeta = (import.meta.env as Record<string, string | undefined>)?.[key];
  const proc = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process;
  const fromProcess = proc?.env?.[key];
  return (fromImportMeta || fromProcess)?.trim() || undefined;
}

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildEmailText(data: {
  name: string;
  email: string;
  website: string;
  project: string;
  stage: string;
  timeline: string;
  budget: string;
}): string {
  const rows = [
    ["Name", data.name],
    ["Email", data.email],
    ["Website or Instagram", data.website || "—"],
    ["Budget", data.budget || "—"],
    ["Desired launch date or timeline", data.timeline || "—"],
    ["What are you looking to create?", data.project],
    ["What stage are you at?", data.stage || "—"],
  ];

  return rows.map(([label, val]) => `${label}:\n${val}`).join("\n\n");
}

function buildEmailHtml(data: {
  name: string;
  email: string;
  website: string;
  project: string;
  stage: string;
  timeline: string;
  budget: string;
}): string {
  const rows: Array<[string, string]> = [
    ["Name", data.name],
    ["Email", data.email],
    ["Website or Instagram", data.website || "—"],
    ["Budget", data.budget || "—"],
    ["Desired launch date or timeline", data.timeline || "—"],
    ["What are you looking to create?", data.project],
    ["What stage are you at?", data.stage || "—"],
  ];

  const rowsHtml = rows
    .map(
      ([label, val]) => `
        <tr>
          <td valign="top" style="padding: 12px 16px 12px 0; vertical-align: top; color: #828282; font-size: 13px; line-height: 1.5; width: 210px; border-bottom: 1px solid #efefef;">${escapeHtml(label)}</td>
          <td valign="top" style="padding: 12px 0; vertical-align: top; color: #000000; font-size: 13px; line-height: 1.5; white-space: pre-wrap; border-bottom: 1px solid #efefef;">${escapeHtml(val)}</td>
        </tr>`,
    )
    .join("");

  return `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px; color: #000000;">
      <p style="font-size: 15px; margin: 0 0 20px 0; letter-spacing: 0.03em;">
        New 9.63 Studio Inquiry
      </p>
      <table style="width: 100%; border-collapse: collapse;">
        ${rowsHtml}
      </table>
    </div>
  `;
}

export const POST: APIRoute = async ({ request }) => {
  let body: InquirePayload;
  try {
    body = (await request.json()) as InquirePayload;
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: "Invalid request payload." }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  // Silent bot trap: honeypot or impossibly fast submission (< 1.2s)
  const honeypot = cleanString(body.honeypot, 100);
  const startedAt = typeof body.startedAt === "number" ? body.startedAt : 0;
  if (honeypot || (startedAt > 0 && Date.now() - startedAt < 1200)) {
    return new Response(
      JSON.stringify({
        ok: true,
        message: "Thank you — we’ve received your inquiry and will be in touch soon.",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  }

  const config = await getInquirePage();

  const name = cleanString(body.name, 200);
  const email = cleanString(body.email, 254);
  const website = cleanString(body.website, 300);
  const project = cleanString(body.project, 5000);
  const stage = cleanString(body.stage, 5000);
  const timeline = cleanString(body.timeline, 300);
  const budget = cleanString(body.budget, 200);

  const fieldErrors: Record<string, string> = {};

  if (config.nameField.required && !name) {
    fieldErrors.name = "Please enter your name.";
  }
  if (config.emailField.required && !email) {
    fieldErrors.email = "Please enter your email address.";
  } else if (email && !EMAIL_RE.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }
  if (config.websiteField.required && !website) {
    fieldErrors.website = "Please enter your website or Instagram.";
  }
  if (config.projectField.required && !project) {
    fieldErrors.project = "Please tell us what you are looking to create.";
  }
  if (config.stageField.required && !stage) {
    fieldErrors.stage = "Please share what stage you are at.";
  }
  if (config.timelineField.required && !timeline) {
    fieldErrors.timeline = "Please enter your desired timeline.";
  }
  if (config.budgetField.required && !budget) {
    fieldErrors.budget = "Please select a budget range.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "Please fill in the required fields.",
        fieldErrors,
      }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const resendApiKey = getEnv("RESEND_API_KEY");
  const fromEmail =
    getEnv("RESEND_FROM_EMAIL") || "9.63 Studio <onboarding@resend.dev>";
  const rawRecipients =
    config.recipientEmail ||
    getEnv("INQUIRE_TO_EMAIL") ||
    "ghanendrasahu7@gmail.com";
  const toEmails = rawRecipients
    .split(",")
    .map((addr) => addr.trim())
    .filter((addr) => EMAIL_RE.test(addr));
  const finalRecipients =
    toEmails.length > 0 ? toEmails : ["ghanendrasahu7@gmail.com"];

  let emailStatus: "sent" | "failed" | "skipped" = "skipped";
  let emailId = "";
  let emailErrorMessage = "";

  if (resendApiKey) {
    try {
      const resend = new Resend(resendApiKey);
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: finalRecipients,
        replyTo: email || undefined,
        subject: `New Inquiry from ${name || "Client"}`,
        text: buildEmailText({
          name,
          email,
          website,
          project,
          stage,
          timeline,
          budget,
        }),
        html: buildEmailHtml({
          name,
          email,
          website,
          project,
          stage,
          timeline,
          budget,
        }),
      });

      if (error) {
        emailStatus = "failed";
        emailErrorMessage = error.message || "Email delivery failed.";
        console.error("Resend error:", error);
      } else {
        emailStatus = "sent";
        emailId = data?.id || "";
      }
    } catch (err) {
      emailStatus = "failed";
      emailErrorMessage =
        err instanceof Error ? err.message : "Email delivery failed.";
      console.error("Resend exception:", err);
    }
  } else {
    emailErrorMessage = "RESEND_API_KEY is not configured.";
    console.warn(emailErrorMessage);
  }

  // Log backup in Sanity if SANITY_WRITE_TOKEN is configured
  let sanitySaved = false;
  const sanityWriteToken = getEnv("SANITY_WRITE_TOKEN");
  if (sanityWriteToken) {
    try {
      const writeClient = createClient({
        projectId: getEnv("PUBLIC_SANITY_PROJECT_ID") || "0jfix9cd",
        dataset: getEnv("PUBLIC_SANITY_DATASET") || "production",
        apiVersion: getEnv("PUBLIC_SANITY_API_VERSION") || "2024-03-01",
        useCdn: false,
        token: sanityWriteToken,
      });

      await writeClient.create({
        _type: "inquirySubmission",
        submittedAt: new Date().toISOString(),
        name,
        email,
        website,
        project,
        stage,
        timeline,
        budget,
        emailStatus,
        emailId,
      });
      sanitySaved = true;
    } catch (err) {
      console.error("Failed to save inquiry backup to Sanity:", err);
    }
  }

  if (emailStatus !== "sent" && !sanitySaved) {
    return new Response(
      JSON.stringify({
        ok: false,
        error:
          "We couldn’t submit your inquiry right now. Please try again or email studio@ninepointsixthree.co directly.",
      }),
      { status: 502, headers: { "Content-Type": "application/json" } },
    );
  }

  return new Response(
    JSON.stringify({
      ok: true,
      message: config.successMessage,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
};
