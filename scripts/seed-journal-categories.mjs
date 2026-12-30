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

const INITIAL_CATEGORIES = [
  { title: "Brand Identity", highlight: false },
  { title: "Editorial or Print", highlight: false },
  { title: "Editorial", highlight: false },
  { title: "Brand Positioning", highlight: false },
  { title: "Digital Design", highlight: false },
  { title: "Case Study", highlight: false },
  { title: "Press & Features", highlight: false },
  { title: "In Another Form", highlight: true },
  { title: "Project Spotlights", highlight: false },
];

async function seedJournalCategories() {
  const result = await client.createIfNotExists({
    _id: "journalCategories",
    _type: "journalCategories",
    categories: INITIAL_CATEGORIES.map((item) => ({
      _key: key(),
      _type: "journalCategory",
      title: item.title,
      highlight: item.highlight,
    })),
  });

  console.log(
    `Ensured journalCategories singleton exists (${result.categories?.length ?? 0} categories).`,
  );
}

seedJournalCategories().catch((err) => {
  console.error("Failed to seed journal categories:", err);
  process.exit(1);
});
