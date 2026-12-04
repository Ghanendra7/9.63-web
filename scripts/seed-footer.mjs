import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient } from "@sanity/client";

function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return {};
  const lines = fs.readFileSync(envPath, "utf-8").split("\n");
  const env = {};
  for (const line of lines) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      env[match[1]] = match[2].trim().replace(/^['"](.*)['"]$/, "$1");
    }
  }
  return env;
}

const env = loadEnv();
const projectId = env.PUBLIC_SANITY_PROJECT_ID || "0jfix9cd";
const dataset = env.PUBLIC_SANITY_DATASET || "production";
const token = env.SANITY_API_TOKEN;

if (!token) {
  console.error("Missing SANITY_API_TOKEN in .env");
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-03-01",
  token,
  useCdn: false,
});

const key = () => crypto.randomUUID().slice(0, 12);

async function seedFooter() {
  await client.createOrReplace({
    _id: "footer",
    _type: "footer",
    services: [
      "Brand Positioning",
      "Brand Architecture",
      "Visual Identity Development",
      "Art Direction",
      "Print",
      "Digital",
    ],
    press: [
      "Visual Journal",
      "Visuelle",
      "Contemporary Type",
      "Klikkentheke",
      "Creative Circle Awards",
      "Design Everywhere",
    ],
    socialLinks: [
      {
        _key: key(),
        _type: "socialLink",
        label: "Instagram",
        url: "https://instagram.com",
      },
    ],
    inquiriesLinks: [
      {
        _key: key(),
        _type: "inquiryLink",
        label: "Email",
        url: "mailto:studio@ninepointsixthree.co",
      },
    ],
    copyrightText: "© Copyright, Terms & Conditions, Privacy Policy",
    newsletterHeading:
      "Be part of In Another Form. Creative stories, conversations, and perspectives delivered to your inbox.",
  });

  console.log("Seeded Footer singleton in Sanity.");
}

seedFooter().catch((err) => {
  console.error("Failed to seed footer:", err);
  process.exit(1);
});
