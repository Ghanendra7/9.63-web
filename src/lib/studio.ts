import { sanityClient } from "./sanity";
import { getFooter } from "./footer";
import { getJournals } from "./journals";
import type { FooterLink } from "../types/footer";
import type { JournalEntry } from "../types/journal";
import type { SanityStudioDoc, StudioData } from "../types/studio";

export const DEFAULT_STUDIO_PARAGRAPHS: string[] = [
  "We are a design consultancy working at the intersection of intuition, culture, and strategy.",
  "Our expertise takes the shape of a multi-disciplinary and cross-cultural practice. Defined by our groundedness, fluidity, and effervescence, our work spans brand positioning, visual identity, and digital design. And so, we've built a space where our niche isn't who we work with but how we think. From fine art to advanced technologies, we bring a sense of rich discernment to our work.",
  "A few in the making, we're guided by an East meets West mindset. We're deeply engaged in the connections and friendships we make and look forward to evolving the studio into something even more whole than we could ever imagine. This is why we feel like the potential for partnerships, workshops, and collaboration is limitless. Our mission is to spread the resources and knowledge we gather with everyone we meet. Every tête à tête is a window into the world. So with every new tendril extended, we become equipped to craft design that's alluring and intelligent.",
  "If this ethos resonates, (even if you're not sure how) we'd love to hear from you.",
];

export const DEFAULT_FEATURED_JOURNAL: JournalEntry = {
  _id: "default-featured-journal",
  title: "Lorem Ipsum",
  excerpt:
    "Foundational to our working process, is a methodology rooted in a trans-disciplinary way of thinking, seeking to find points of connection within the various fields which we operate in.",
  categories: [],
  images: [
    { asset: { url: "/placeholders/pd1.png" }, alt: "Featured Journal 1" },
    { asset: { url: "/placeholders/pd2.png" }, alt: "Featured Journal 2" },
  ],
};

export const STUDIO_QUERY = `*[_type == "studioPage" && !(_id in path('drafts.**'))] | order(_updatedAt desc)[0] {
  _id,
  paragraphs,
  socialLinks[] {
    _key,
    label,
    url
  },
  inquiriesLinks[] {
    _key,
    label,
    url
  },
  featuredJournal-> {
    _id,
    _type,
    title,
    excerpt,
    categories,
    category,
    images[] {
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
    }
  }
}`;

export const FEATURED_JOURNAL_QUERY = `*[_type == "journal" && featured == true && !(_id in path('drafts.**'))] | order(orderRank asc)[0] {
  _id,
  _type,
  title,
  excerpt,
  categories,
  category,
  images[] {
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
  }
}`;

function normalizeLinks(
  items: FooterLink[] | undefined,
  fallback: FooterLink[],
): FooterLink[] {
  if (!Array.isArray(items) || items.length === 0) return fallback;
  const cleaned = items
    .map((item): FooterLink | null => {
      const label = item?.label?.trim();
      const url = item?.url?.trim();
      if (!label || !url) return null;
      return { _key: item._key, label, url };
    })
    .filter((item): item is FooterLink => item !== null);
  return cleaned.length > 0 ? cleaned : fallback;
}

function normalizeJournal(entry: JournalEntry | null | undefined): JournalEntry | null {
  if (!entry || !entry._id) return null;
  return {
    ...entry,
    categories:
      Array.isArray(entry.categories) && entry.categories.length > 0
        ? entry.categories
        : entry.category
          ? [entry.category]
          : [],
    images: (entry.images || []).filter((img) => Boolean(img?.asset?._id || img?.asset?.url)),
  };
}

export async function getStudioData(): Promise<StudioData> {
  const [footerData, studioDoc, explicitFeatured, allJournals] = await Promise.all([
    getFooter(),
    sanityClient.fetch<SanityStudioDoc | null>(STUDIO_QUERY).catch(() => null),
    sanityClient.fetch<JournalEntry | null>(FEATURED_JOURNAL_QUERY).catch(() => null),
    getJournals(),
  ]);

  const paragraphs =
    Array.isArray(studioDoc?.paragraphs) && studioDoc.paragraphs.length > 0
      ? studioDoc.paragraphs.map((p) => p?.trim()).filter(Boolean)
      : DEFAULT_STUDIO_PARAGRAPHS;

  const socialLinks = normalizeLinks(studioDoc?.socialLinks, footerData.socialLinks);
  const inquiriesLinks = normalizeLinks(studioDoc?.inquiriesLinks, footerData.inquiriesLinks);

  const featuredJournal =
    normalizeJournal(studioDoc?.featuredJournal) ||
    normalizeJournal(explicitFeatured) ||
    allJournals[0] ||
    DEFAULT_FEATURED_JOURNAL;

  return {
    paragraphs: paragraphs.length > 0 ? paragraphs : DEFAULT_STUDIO_PARAGRAPHS,
    socialLinks,
    inquiriesLinks,
    featuredJournal,
  };
}
