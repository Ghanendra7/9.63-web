import type { ProjectImage } from "./project";

export interface JournalCategoryItem {
  _key?: string;
  title: string;
  highlight?: boolean;
}

export const DEFAULT_JOURNAL_CATEGORIES: JournalCategoryItem[] = [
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

export const JOURNAL_CATEGORIES = DEFAULT_JOURNAL_CATEGORIES.map((c) => c.title);

export type JournalCategory = string;

export interface JournalEntry {
  _id: string;
  _type?: "journal";
  _createdAt?: string;
  title: string;
  excerpt: string;
  date?: string;
  categories: string[];
  category?: string;
  images: ProjectImage[];
  orderRank?: string | number;
}
