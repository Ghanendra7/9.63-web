import { sanityClient } from "./sanity";
import type { FooterData, FooterLink, SanityFooterDoc } from "../types/footer";

export const DEFAULT_FOOTER: FooterData = {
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
  socialLinks: [{ label: "Instagram", url: "https://instagram.com" }],
  inquiriesLinks: [
    { label: "Email", url: "mailto:studio@ninepointsixthree.co" },
  ],
  copyrightText: "© Copyright, Terms & Conditions, Privacy Policy",
  newsletterHeading:
    "Be part of In Another Form. Creative stories, conversations, and perspectives delivered to your inbox.",
};

export const FOOTER_QUERY = `*[_type == "footer" && !(_id in path('drafts.**'))] | order(_updatedAt desc)[0] {
  _id,
  services,
  press,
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
  copyrightText,
  newsletterHeading
}`;

function nonEmpty(value: string | undefined | null, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

function normalizeStrings(items: string[] | undefined, fallback: string[]): string[] {
  if (!Array.isArray(items)) return fallback;
  return items.map((item) => item?.trim()).filter((item): item is string => Boolean(item));
}

function normalizeLinks(
  items: FooterLink[] | undefined,
  fallback: FooterLink[],
): FooterLink[] {
  if (!Array.isArray(items)) return fallback;
  return items
    .map((item): FooterLink | null => {
      const label = item?.label?.trim();
      const url = item?.url?.trim();
      if (!label || !url) return null;
      return { _key: item._key, label, url };
    })
    .filter((item): item is FooterLink => item !== null);
}

export function normalizeFooter(doc: SanityFooterDoc | null | undefined): FooterData {
  if (!doc) return DEFAULT_FOOTER;

  return {
    services: normalizeStrings(doc.services, DEFAULT_FOOTER.services),
    press: normalizeStrings(doc.press, DEFAULT_FOOTER.press),
    socialLinks: normalizeLinks(doc.socialLinks, DEFAULT_FOOTER.socialLinks),
    inquiriesLinks: normalizeLinks(doc.inquiriesLinks, DEFAULT_FOOTER.inquiriesLinks),
    copyrightText: nonEmpty(doc.copyrightText, DEFAULT_FOOTER.copyrightText),
    newsletterHeading: nonEmpty(doc.newsletterHeading, DEFAULT_FOOTER.newsletterHeading),
  };
}

export async function getFooter(): Promise<FooterData> {
  try {
    const doc = await sanityClient.fetch<SanityFooterDoc | null>(FOOTER_QUERY);
    return normalizeFooter(doc);
  } catch (error) {
    console.warn("Failed to fetch footer from Sanity:", error);
    return DEFAULT_FOOTER;
  }
}
