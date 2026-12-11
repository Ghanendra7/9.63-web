import { sanityClient } from "./sanity";
import type {
  InquireBudgetConfig,
  InquireFieldConfig,
  InquirePageData,
  SanityInquireDoc,
} from "../types/inquire";

export const DEFAULT_INQUIRE: InquirePageData = {
  introText:
    "Our studio aims to build a community full of multitudes. Our work is steeped in design-thinking and we’re equipped to help you incubate your ideas no matter what stage you’re at. As a malleable entity of creativity and research, we dig deeply into the details and chase what feels magnetic. Whatever your medium of choice is, tell us more about who you are and what you envision.",
  nameField: {
    label: "Name",
    placeholder: "Name",
    required: true,
  },
  emailField: {
    label: "Email",
    placeholder: "Email",
    required: true,
  },
  websiteField: {
    label: "Website or Instagram",
    placeholder: "Website or Instagram",
    required: false,
  },
  projectField: {
    label: "What are you looking to create?",
    placeholder: "Describe your project",
    required: true,
  },
  stageField: {
    label: "What stage are you at?",
    placeholder:
      "Whether you’re starting something new, evolving your brand, creating a new website or campaign assets, or still exploring, we’d like to hear more.",
    required: false,
  },
  timelineField: {
    label: "Desired launch date or timeline.",
    placeholder: "January 2027 or flexible",
    required: false,
  },
  budgetField: {
    label: "Budget",
    required: false,
    options: [
      "$25K - $30K USD",
      "$30K - $50K USD",
      "$50K - $80K USD",
      "More than $80K USD",
    ],
  },
  submitLabel: "Submit",
  successMessage:
    "Thank you — we’ve received your inquiry and will be in touch soon.",
  recipientEmail: "ghanendrasahu7@gmail.com",
};

export const INQUIRE_QUERY = `*[_type == "inquirePage" && !(_id in path('drafts.**'))] | order(_updatedAt desc)[0] {
  _id,
  introText,
  nameField,
  emailField,
  websiteField,
  projectField,
  stageField,
  timelineField,
  budgetField,
  submitLabel,
  successMessage,
  recipientEmail
}`;

function nonEmpty(value: string | undefined | null, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

function normalizeField(
  field: Partial<InquireFieldConfig> | undefined,
  fallback: InquireFieldConfig,
): InquireFieldConfig {
  return {
    label: nonEmpty(field?.label, fallback.label),
    placeholder: nonEmpty(field?.placeholder, fallback.placeholder),
    required:
      typeof field?.required === "boolean" ? field.required : fallback.required,
  };
}

function normalizeBudget(
  field: Partial<InquireBudgetConfig> | undefined,
  fallback: InquireBudgetConfig,
): InquireBudgetConfig {
  const options = Array.isArray(field?.options)
    ? field.options
        .map((item) => item?.trim())
        .filter((item): item is string => Boolean(item))
    : fallback.options;

  return {
    label: nonEmpty(field?.label, fallback.label),
    required:
      typeof field?.required === "boolean" ? field.required : fallback.required,
    options: options.length > 0 ? options : fallback.options,
  };
}

export function normalizeInquire(
  doc: SanityInquireDoc | null | undefined,
): InquirePageData {
  if (!doc) return DEFAULT_INQUIRE;

  return {
    introText: nonEmpty(doc.introText, DEFAULT_INQUIRE.introText),
    nameField: normalizeField(doc.nameField, DEFAULT_INQUIRE.nameField),
    emailField: normalizeField(doc.emailField, DEFAULT_INQUIRE.emailField),
    websiteField: normalizeField(doc.websiteField, DEFAULT_INQUIRE.websiteField),
    projectField: normalizeField(doc.projectField, DEFAULT_INQUIRE.projectField),
    stageField: normalizeField(doc.stageField, DEFAULT_INQUIRE.stageField),
    timelineField: normalizeField(
      doc.timelineField,
      DEFAULT_INQUIRE.timelineField,
    ),
    budgetField: normalizeBudget(doc.budgetField, DEFAULT_INQUIRE.budgetField),
    submitLabel: nonEmpty(doc.submitLabel, DEFAULT_INQUIRE.submitLabel),
    successMessage: nonEmpty(doc.successMessage, DEFAULT_INQUIRE.successMessage),
    recipientEmail: nonEmpty(doc.recipientEmail, DEFAULT_INQUIRE.recipientEmail),
  };
}

export async function getInquirePage(): Promise<InquirePageData> {
  try {
    const doc = await sanityClient.fetch<SanityInquireDoc | null>(INQUIRE_QUERY);
    return normalizeInquire(doc);
  } catch (error) {
    console.warn("Failed to fetch inquire page from Sanity:", error);
    return DEFAULT_INQUIRE;
  }
}
