import type { FooterLink } from "./footer";
import type { JournalEntry } from "./journal";

export interface StudioData {
  paragraphs: string[];
  socialLinks: FooterLink[];
  inquiriesLinks: FooterLink[];
  featuredJournal: JournalEntry | null;
}

export interface SanityStudioDoc {
  _id?: string;
  paragraphs?: string[];
  socialLinks?: FooterLink[];
  inquiriesLinks?: FooterLink[];
  featuredJournal?: JournalEntry | null;
}
