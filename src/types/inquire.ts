export interface InquireFieldConfig {
  label: string;
  placeholder: string;
  required: boolean;
}

export interface InquireBudgetConfig {
  label: string;
  required: boolean;
  options: string[];
}

export interface SanityInquireDoc {
  _id: string;
  introText?: string;
  nameField?: Partial<InquireFieldConfig>;
  emailField?: Partial<InquireFieldConfig>;
  websiteField?: Partial<InquireFieldConfig>;
  projectField?: Partial<InquireFieldConfig>;
  stageField?: Partial<InquireFieldConfig>;
  timelineField?: Partial<InquireFieldConfig>;
  budgetField?: Partial<InquireBudgetConfig>;
  submitLabel?: string;
  successMessage?: string;
  recipientEmail?: string;
}

export interface InquirePageData {
  introText: string;
  nameField: InquireFieldConfig;
  emailField: InquireFieldConfig;
  websiteField: InquireFieldConfig;
  projectField: InquireFieldConfig;
  stageField: InquireFieldConfig;
  timelineField: InquireFieldConfig;
  budgetField: InquireBudgetConfig;
  submitLabel: string;
  successMessage: string;
  recipientEmail: string;
}
