import { sanityClient } from "./sanity";
import {
  DEFAULT_JOURNAL_CATEGORIES,
  type JournalCategoryItem,
  type JournalEntry,
} from "../types/journal";

export const JOURNAL_CATEGORIES_QUERY = `*[_type == "journalCategories" && !(_id in path('drafts.**'))] | order(_updatedAt desc)[0] {
  categories[] {
    _key,
    title,
    highlight
  }
}`;

export const JOURNALS_QUERY = `*[_type == "journal" && !(_id in path('drafts.**'))] | order(orderRank asc) {
  _id,
  _type,
  _createdAt,
  title,
  excerpt,
  date,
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
  },
  orderRank
}`;

function normalizeCategory(cat: string): string {
  return cat === "Press & Feature" ? "Press & Features" : cat;
}

function cleanJournalCategories(items: unknown): JournalCategoryItem[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const result: JournalCategoryItem[] = [];

  for (const item of items) {
    const title =
      typeof item === "string"
        ? item.trim()
        : typeof item === "object" && item !== null && "title" in item
          ? String((item as { title?: unknown }).title ?? "").trim()
          : "";
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    result.push({
      _key:
        typeof item === "object" && item !== null && "_key" in item
          ? String((item as { _key?: unknown })._key ?? "")
          : undefined,
      title,
      highlight:
        typeof item === "object" && item !== null && "highlight" in item
          ? Boolean((item as { highlight?: unknown }).highlight)
          : false,
    });
  }

  return result;
}

export async function getJournalCategories(): Promise<JournalCategoryItem[]> {
  try {
    const doc = await sanityClient.fetch<{ categories?: unknown } | null>(
      JOURNAL_CATEGORIES_QUERY,
    );
    if (doc && Array.isArray(doc.categories)) {
      return cleanJournalCategories(doc.categories);
    }
  } catch (error) {
    console.warn("Failed to fetch journal categories from Sanity:", error);
  }

  return DEFAULT_JOURNAL_CATEGORIES;
}

export async function getJournals(
  activeCategories?: JournalCategoryItem[],
): Promise<JournalEntry[]> {
  try {
    const [rawJournals, resolvedCategories] = await Promise.all([
      sanityClient.fetch<JournalEntry[]>(JOURNALS_QUERY),
      activeCategories ? Promise.resolve(activeCategories) : getJournalCategories(),
    ]);

    const activeCategorySet = new Set(resolvedCategories.map((cat) => cat.title));

    if (rawJournals && rawJournals.length > 0) {
      return rawJournals.map((entry) => {
        const rawCategories =
          Array.isArray(entry.categories) && entry.categories.length > 0
            ? entry.categories
            : entry.category
              ? [entry.category]
              : [];

        const normalizedCategories = rawCategories
          .filter((cat): cat is string => typeof cat === "string")
          .map((cat) => normalizeCategory(cat.trim()))
          .filter((cat) => cat.length > 0 && activeCategorySet.has(cat));

        return {
          ...entry,
          categories: Array.from(new Set(normalizedCategories)),
          images: (entry.images || []).filter((img) => Boolean(img?.asset?._id || img?.asset?.url)),
        };
      });
    }
  } catch (error) {
    console.warn("Failed to fetch journals from Sanity:", error);
  }

  return [];
}
