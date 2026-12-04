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

async function seedGallery() {
  const existing = await client.fetch(
    `*[_type == "gallery" && _id == "gallery"][0]{ _id, "count": count(images) }`,
  );

  if (existing && existing.count > 0) {
    console.log(`Gallery singleton already has ${existing.count} images. Skipping.`);
    return;
  }

  const projects = await client.fetch(
    `*[_type == "project" && !(_id in path('drafts.**'))] | order(orderRank asc) {
      title,
      images,
      coverImage
    }`,
  );

  const collected = [];
  for (const p of projects) {
    const first = (p.images && p.images[0]) || p.coverImage;
    if (first?.asset?._ref) {
      collected.push({
        _key: crypto.randomUUID().slice(0, 12),
        _type: "image",
        asset: first.asset,
        ...(first.hotspot ? { hotspot: first.hotspot } : {}),
        ...(first.crop ? { crop: first.crop } : {}),
        ...(first.alt ? { alt: first.alt } : {}),
      });
    }
  }

  // Top up to 14 images using additional project images if needed
  if (collected.length < 14) {
    for (const p of projects) {
      const rest = (p.images || []).slice(1);
      for (const img of rest) {
        if (collected.length >= 14) break;
        if (img?.asset?._ref) {
          collected.push({
            _key: crypto.randomUUID().slice(0, 12),
            _type: "image",
            asset: img.asset,
            ...(img.hotspot ? { hotspot: img.hotspot } : {}),
            ...(img.crop ? { crop: img.crop } : {}),
            ...(img.alt ? { alt: img.alt } : {}),
          });
        }
      }
      if (collected.length >= 14) break;
    }
  }

  await client.createOrReplace({
    _id: "gallery",
    _type: "gallery",
    images: collected,
  });

  console.log(`Seeded Gallery singleton with ${collected.length} images.`);
}

seedGallery().catch((err) => {
  console.error("Failed to seed gallery:", err);
  process.exit(1);
});
