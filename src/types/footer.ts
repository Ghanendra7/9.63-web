export interface FooterLink {
  _key?: string;
  label: string;
  url: string;
}

export interface SanityFooterDoc {
  _id: string;
  services?: string[];
  press?: string[];
  socialLinks?: FooterLink[];
  inquiriesLinks?: FooterLink[];
  copyrightText?: string;
  newsletterHeading?: string;
}

export interface FooterData {
  services: string[];
  press: string[];
  socialLinks: FooterLink[];
  inquiriesLinks: FooterLink[];
  copyrightText: string;
  newsletterHeading: string;
}
