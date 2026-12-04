import { sanityClient } from "./sanity";
import type {
  ApproachEntry,
  ApproachIntroBlock,
  ApproachSection,
  ApproachStep,
} from "../types/approach";

export function slugifyAnchor(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const DEFAULT_APPROACH_STEPS: ApproachStep[] = [
  {
    _id: "approach-step-principles",
    title: "Principles",
    intro: [
      {
        _key: "p1",
        _type: "block",
        style: "normal",
        children: [
          {
            _key: "p1-s1",
            _type: "span",
            text: "We partner with organizations and individuals who see design as a tool for change, clarity, and mindfulness. Through research, strategy, and design, we create systems that are built to last.",
          },
        ],
        markDefs: [],
      },
      {
        _key: "p2",
        _type: "block",
        style: "normal",
        markDefs: [
          { _key: "l-cohesion", _type: "link", href: "#cohesion" },
          { _key: "l-curation", _type: "link", href: "#curation" },
          { _key: "l-agility", _type: "link", href: "#agility" },
          { _key: "l-tactility", _type: "link", href: "#tactility" },
        ],
        children: [
          {
            _key: "p2-s1",
            _type: "span",
            text: "Our approach is guided by four principles: ",
          },
          {
            _key: "p2-s2",
            _type: "span",
            text: "Cohesion",
            marks: ["l-cohesion"],
          },
          { _key: "p2-s3", _type: "span", text: ", " },
          {
            _key: "p2-s4",
            _type: "span",
            text: "Curation",
            marks: ["l-curation"],
          },
          { _key: "p2-s5", _type: "span", text: ", " },
          {
            _key: "p2-s6",
            _type: "span",
            text: "Agility",
            marks: ["l-agility"],
          },
          { _key: "p2-s7", _type: "span", text: ", and " },
          {
            _key: "p2-s8",
            _type: "span",
            text: "Tactility",
            marks: ["l-tactility"],
          },
          {
            _key: "p2-s9",
            _type: "span",
            text: ". These values shape how we think, how we work, and how we build partnerships.",
          },
        ],
      },
    ],
    sections: [
      {
        _key: "principles-list",
        leftColumn: [
          {
            _key: "cohesion",
            title: "Cohesion",
            body: "Every project is shaped around a clear idea, expressed consistently across form and function.",
          },
          {
            _key: "curation",
            title: "Curation",
            body: "We think before we make and aren’t afraid to scrap ideas that we’re not 100% in on. That clarity allows our work to go the distance.",
          },
          {
            _key: "agility",
            title: "Agility",
            body: "Every organization has a different rhythm. We work closely with you to find a cadence that serves everyone. Workshops and regular check-ins are part of our daily practice.",
          },
          {
            _key: "tactility",
            title: "Tactility",
            body: "In the age of information, we create with our hands. Our work isn’t just an answer to a search query, it’s an ever-expanding expression of the human experience.",
          },
        ],
        rightColumn: [],
      },
    ],
  },
  {
    _id: "approach-step-programs",
    title: "Programs",
    intro: [
      {
        _key: "prog-p1",
        _type: "block",
        style: "normal",
        children: [
          {
            _key: "prog-s1",
            _type: "span",
            text: "How we help your brand grow, find its place, and thrive in its industry.",
          },
        ],
        markDefs: [],
      },
    ],
    sections: [
      {
        _key: "positioning",
        title: "Positioning",
        subtitle:
          "Build a brand around what makes you distinct. We clarify your position and translate it into an identity that gives people a reason to choose you.",
        leftColumn: [
          {
            _key: "brand-positioning",
            title: "Brand Positioning",
            body: "Defining where you stand, why it matters, and what sets you apart.",
          },
          {
            _key: "market-intelligence",
            title: "Market & Cultural Intelligence",
            body: "Analyzing shifts in culture, landscape, and competitors to uncover your distinct advantage.",
          },
        ],
        rightColumn: [
          {
            _key: "audience-insights",
            title: "Audience Insights",
            body: "Identifying high-value audiences and what resonates with them.",
          },
          {
            _key: "core-messaging",
            title: "Core Messaging & Voice",
            body: "Crafting clear, memorable language that articulates value across touchpoints.",
          },
        ],
      },
      {
        _key: "visual-identity",
        title: "Visual Identity",
        subtitle:
          "We create visual systems that express your brand's essence across physical and digital mediums.",
        leftColumn: [
          {
            _key: "identity-systems",
            title: "Identity Systems",
            body: "Dynamic visual frameworks that breathe and expand with your brand.",
          },
          {
            _key: "art-direction",
            title: "Art Direction & Imagery",
            body: "Curating tone, visual narrative, and photographic direction.",
          },
        ],
        rightColumn: [
          {
            _key: "print-editorial",
            title: "Print & Editorial",
            body: "Tactile expressions including bespoke publications, packaging, and brand ephemera.",
          },
        ],
      },
      {
        _key: "website-design",
        title: "Website Design",
        subtitle: "Translating brand identity into intuitive digital spaces.",
        leftColumn: [
          {
            _key: "ia-ux",
            title: "Information Architecture & UX",
            body: "Mapping user flows, navigation, and content structure for seamless browsing.",
          },
          {
            _key: "interface-digital",
            title: "Interface & Digital Design",
            body: "Crafting visual systems, responsive layouts, and interactive details tailored to your brand.",
          },
          {
            _key: "development",
            title: "Development",
            body: "Building clean, responsive websites with smooth motion and intuitive CMS management.",
          },
        ],
        rightColumn: [
          {
            _key: "information-architecture",
            title: "Information Architecture",
            body: "Establish a clear structure for how your brand is articulated.",
          },
          {
            _key: "ui-design",
            title: "User Interface Design",
            body: "Translate your brand into a digital experience.",
          },
        ],
      },
    ],
  },
  {
    _id: "approach-step-methodology",
    title: "Methodology",
    intro: [],
    sections: [
      {
        _key: "immerse",
        title: "01: Immerse",
        subtitle: "Understanding the brand, context, and culture.",
        leftColumn: [
          {
            _key: "immerse-body",
            body: "We examine the organization as it exists today: its audience, landscape, and ambitions. Through research and cultural analysis, we uncover patterns and strategic tension to establish a shared foundation.",
          },
        ],
        rightColumn: [
          {
            _key: "immerse-outcome",
            title: "Outcome",
            body: "Research synthesis, audience insights, and strategic roadmap.",
          },
        ],
      },
      {
        _key: "define",
        title: "02: Define",
        subtitle: "Establishing the core idea and strategic direction.",
        leftColumn: [
          {
            _key: "define-body",
            body: "We articulate your purpose, distinct perspective, and market advantage. This strategic foundation determines how the brand should be understood, communicated, and experienced.",
          },
        ],
        rightColumn: [
          {
            _key: "define-outcome",
            title: "Outcome",
            body: "Brand positioning, value proposition, and messaging framework.",
          },
        ],
      },
      {
        _key: "design-develop",
        title: "03: Design & Develop",
        subtitle: "Translating positioning into identity and digital realms.",
        leftColumn: [
          {
            _key: "design-develop-body",
            body: "Positioning becomes tangible through craft. We explore visual territories, establish complete design systems across typography, palette, motion, and digital interfaces, and refine the user experience.",
          },
        ],
        rightColumn: [
          {
            _key: "design-develop-outcome",
            title: "Outcome",
            body: "Complete visual identity system and responsive website build.",
          },
        ],
      },
      {
        _key: "activate-evolve",
        title: "04: Activate & Evolve",
        subtitle: "Launching into the world and growing beyond.",
        leftColumn: [
          {
            _key: "activate-body-1",
            body: "We roll out the brand across physical touchpoints and digital platforms, delivering the assets and toolkits needed for sustained momentum.",
          },
          {
            _key: "activate-body-2",
            body: "We’re able to work with you on a regular (ie. monthly, quarterly etc) basis to produce web, social, digital, campaign-specific assets that work to expand the brand’s universe.",
          },
        ],
        rightColumn: [
          {
            _key: "activate-outcome",
            title: "Outcome",
            body: "Brand guidelines, digital launch, and ongoing creative direction.",
          },
        ],
      },
    ],
  },
];

export const APPROACH_STEPS_QUERY = `*[_type == "approachStep" && !(_id in path('drafts.**'))] | order(orderRank asc) {
  _id,
  _type,
  title,
  intro,
  image {
    _key,
    _type,
    asset-> {
      _id,
      url,
      metadata {
        dimensions
      }
    },
    hotspot,
    crop,
    alt
  },
  sections[] {
    _key,
    title,
    subtitle,
    leftColumn[] {
      _key,
      title,
      body
    },
    rightColumn[] {
      _key,
      title,
      body
    }
  },
  orderRank
}`;

function normalizeEntries(items: ApproachEntry[] | undefined | null): ApproachEntry[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((item): ApproachEntry | null => {
      const body = item?.body?.trim();
      if (!body) return null;
      const title = item?.title?.trim();
      return {
        _key: item._key,
        ...(title ? { title } : {}),
        body,
      };
    })
    .filter((item): item is ApproachEntry => item !== null);
}

function normalizeSections(
  sections: ApproachSection[] | undefined | null,
): ApproachSection[] {
  if (!Array.isArray(sections)) return [];
  return sections
    .map((section): ApproachSection | null => {
      const leftColumn = normalizeEntries(section?.leftColumn);
      const rightColumn = normalizeEntries(section?.rightColumn);
      const title = section?.title?.trim();
      const subtitle = section?.subtitle?.trim();
      if (!title && !subtitle && leftColumn.length === 0 && rightColumn.length === 0) {
        return null;
      }
      return {
        _key: section._key,
        ...(title ? { title } : {}),
        ...(subtitle ? { subtitle } : {}),
        leftColumn,
        rightColumn,
      };
    })
    .filter((section): section is ApproachSection => section !== null);
}

function normalizeIntro(
  intro: ApproachIntroBlock[] | undefined | null,
): ApproachIntroBlock[] {
  if (!Array.isArray(intro)) return [];
  return intro.filter(
    (block) =>
      block?._type === "block" &&
      Array.isArray(block.children) &&
      block.children.some((span) => Boolean(span?.text?.trim())),
  );
}

export async function getApproachSteps(): Promise<ApproachStep[]> {
  try {
    const rawSteps = await sanityClient.fetch<ApproachStep[]>(APPROACH_STEPS_QUERY);
    if (Array.isArray(rawSteps) && rawSteps.length > 0) {
      const normalized = rawSteps
        .map((step): ApproachStep | null => {
          const title = step?.title?.trim();
          const sections = normalizeSections(step?.sections);
          if (!title || sections.length === 0) return null;
          return {
            _id: step._id,
            _type: step._type,
            title,
            intro: normalizeIntro(step.intro),
            image: step.image?.asset?._id || step.image?.asset?.url ? step.image : undefined,
            sections,
            orderRank: step.orderRank,
          };
        })
        .filter((step): step is ApproachStep => step !== null);

      if (normalized.length > 0) {
        return normalized;
      }
    }
  } catch (error) {
    console.warn("Failed to fetch approach steps from Sanity:", error);
  }

  return DEFAULT_APPROACH_STEPS;
}
