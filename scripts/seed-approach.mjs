import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient } from "@sanity/client";
import { LexoRank } from "../studio/node_modules/lexorank/lib/index.js";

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

const entry = (title, body) => ({
  _key: key(),
  _type: "approachEntry",
  ...(title ? { title } : {}),
  body,
});

const section = (title, subtitle, leftColumn, rightColumn = []) => ({
  _key: key(),
  _type: "approachSection",
  ...(title ? { title } : {}),
  ...(subtitle ? { subtitle } : {}),
  leftColumn,
  rightColumn,
});

const plainBlock = (text) => ({
  _key: key(),
  _type: "block",
  style: "normal",
  markDefs: [],
  children: [{ _key: key(), _type: "span", text, marks: [] }],
});

const STEPS = [
  {
    _id: "approach-step-principles",
    title: "Principles",
    intro: [
      plainBlock(
        "We partner with organizations and individuals who see design as a tool for change, clarity, and mindfulness. Through research, strategy, and design, we create systems that are built to last."
      ),
      {
        _key: key(),
        _type: "block",
        style: "normal",
        markDefs: [
          { _key: "l-cohesion", _type: "link", href: "#cohesion" },
          { _key: "l-curation", _type: "link", href: "#curation" },
          { _key: "l-agility", _type: "link", href: "#agility" },
          { _key: "l-tactility", _type: "link", href: "#tactility" },
        ],
        children: [
          { _key: key(), _type: "span", text: "Our approach is guided by four principles: ", marks: [] },
          { _key: key(), _type: "span", text: "Cohesion", marks: ["l-cohesion"] },
          { _key: key(), _type: "span", text: ", ", marks: [] },
          { _key: key(), _type: "span", text: "Curation", marks: ["l-curation"] },
          { _key: key(), _type: "span", text: ", ", marks: [] },
          { _key: key(), _type: "span", text: "Agility", marks: ["l-agility"] },
          { _key: key(), _type: "span", text: ", and ", marks: [] },
          { _key: key(), _type: "span", text: "Tactility", marks: ["l-tactility"] },
          {
            _key: key(),
            _type: "span",
            text: ". These values shape how we think, how we work, and how we build partnerships.",
            marks: [],
          },
        ],
      },
    ],
    sections: [
      section(undefined, undefined, [
        entry(
          "Cohesion",
          "Every project is shaped around a clear idea, expressed consistently across form and function."
        ),
        entry(
          "Curation",
          "We think before we make and aren’t afraid to scrap ideas that we’re not 100% in on. That clarity allows our work to go the distance."
        ),
        entry(
          "Agility",
          "Every organization has a different rhythm. We work closely with you to find a cadence that serves everyone. Workshops and regular check-ins are part of our daily practice."
        ),
        entry(
          "Tactility",
          "In the age of information, we create with our hands. Our work isn’t just an answer to a search query, it’s an ever-expanding expression of the human experience."
        ),
      ]),
    ],
  },
  {
    _id: "approach-step-programs",
    title: "Programs",
    intro: [
      plainBlock("How we help your brand grow, find its place, and thrive in its industry."),
    ],
    sections: [
      section(
        "Positioning",
        "Build a brand around what makes you distinct. We clarify your position and translate it into an identity that gives people a reason to choose you.",
        [
          entry(
            "Brand Positioning",
            "Defining where you stand, why it matters, and what sets you apart."
          ),
          entry(
            "Market & Cultural Intelligence",
            "Analyzing shifts in culture, landscape, and competitors to uncover your distinct advantage."
          ),
        ],
        [
          entry(
            "Audience Insights",
            "Identifying high-value audiences and what resonates with them."
          ),
          entry(
            "Core Messaging & Voice",
            "Crafting clear, memorable language that articulates value across touchpoints."
          ),
        ]
      ),
      section(
        "Visual Identity",
        "We create visual systems that express your brand's essence across physical and digital mediums.",
        [
          entry(
            "Identity Systems",
            "Dynamic visual frameworks that breathe and expand with your brand."
          ),
          entry(
            "Art Direction & Imagery",
            "Curating tone, visual narrative, and photographic direction."
          ),
        ],
        [
          entry(
            "Print & Editorial",
            "Tactile expressions including bespoke publications, packaging, and brand ephemera."
          ),
        ]
      ),
      section(
        "Website Design",
        "Translating brand identity into intuitive digital spaces.",
        [
          entry(
            "Information Architecture & UX",
            "Mapping user flows, navigation, and content structure for seamless browsing."
          ),
          entry(
            "Interface & Digital Design",
            "Crafting visual systems, responsive layouts, and interactive details tailored to your brand."
          ),
          entry(
            "Development",
            "Building clean, responsive websites with smooth motion and intuitive CMS management."
          ),
        ],
        [
          entry(
            "Information Architecture",
            "Establish a clear structure for how your brand is articulated."
          ),
          entry(
            "User Interface Design",
            "Translate your brand into a digital experience."
          ),
        ]
      ),
    ],
  },
  {
    _id: "approach-step-methodology",
    title: "Methodology",
    intro: [],
    sections: [
      section(
        "01: Immerse",
        "Understanding the brand, context, and culture.",
        [
          entry(
            undefined,
            "We examine the organization as it exists today: its audience, landscape, and ambitions. Through research and cultural analysis, we uncover patterns and strategic tension to establish a shared foundation."
          ),
        ],
        [
          entry(
            "Outcome",
            "Research synthesis, audience insights, and strategic roadmap."
          ),
        ]
      ),
      section(
        "02: Define",
        "Establishing the core idea and strategic direction.",
        [
          entry(
            undefined,
            "We articulate your purpose, distinct perspective, and market advantage. This strategic foundation determines how the brand should be understood, communicated, and experienced."
          ),
        ],
        [
          entry(
            "Outcome",
            "Brand positioning, value proposition, and messaging framework."
          ),
        ]
      ),
      section(
        "03: Design & Develop",
        "Translating positioning into identity and digital realms.",
        [
          entry(
            undefined,
            "Positioning becomes tangible through craft. We explore visual territories, establish complete design systems across typography, palette, motion, and digital interfaces, and refine the user experience."
          ),
        ],
        [
          entry(
            "Outcome",
            "Complete visual identity system and responsive website build."
          ),
        ]
      ),
      section(
        "04: Activate & Evolve",
        "Launching into the world and growing beyond.",
        [
          entry(
            undefined,
            "We roll out the brand across physical touchpoints and digital platforms, delivering the assets and toolkits needed for sustained momentum."
          ),
          entry(
            undefined,
            "We’re able to work with you on a regular (ie. monthly, quarterly etc) basis to produce web, social, digital, campaign-specific assets that work to expand the brand’s universe."
          ),
        ],
        [
          entry(
            "Outcome",
            "Brand guidelines, digital launch, and ongoing creative direction."
          ),
        ]
      ),
    ],
  },
];

async function seedApproach() {
  let rank = LexoRank.middle();

  for (const step of STEPS) {
    await client.createOrReplace({
      _id: step._id,
      _type: "approachStep",
      orderRank: rank.toString(),
      title: step.title,
      intro: step.intro,
      sections: step.sections,
    });
    console.log(`Seeded ${step.title} (${step._id}) with orderRank ${rank.toString()}`);
    rank = rank.genNext();
  }

  console.log("Seeded Approach steps in Sanity.");
}

seedApproach().catch((err) => {
  console.error("Failed to seed approach steps:", err);
  process.exit(1);
});
