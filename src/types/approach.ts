import type { ProjectImage } from "./project";

export interface ApproachIntroMarkDef {
  _key: string;
  _type: "link" | string;
  href?: string;
}

export interface ApproachIntroSpan {
  _key?: string;
  _type: "span";
  text: string;
  marks?: string[];
}

export interface ApproachIntroBlock {
  _key?: string;
  _type: "block";
  style?: string;
  children: ApproachIntroSpan[];
  markDefs?: ApproachIntroMarkDef[];
}

export interface ApproachEntry {
  _key?: string;
  title?: string;
  body: string;
}

export interface ApproachSection {
  _key?: string;
  title?: string;
  subtitle?: string;
  leftColumn: ApproachEntry[];
  rightColumn: ApproachEntry[];
}

export interface ApproachStep {
  _id: string;
  _type?: "approachStep";
  title: string;
  intro: ApproachIntroBlock[];
  image?: ProjectImage;
  sections: ApproachSection[];
  orderRank?: string | number;
}
