import { defineField, defineType } from "sanity";

const createFieldConfig = (
  name: string,
  title: string,
  defaultLabel: string,
  defaultPlaceholder: string,
  defaultRequired: boolean,
) =>
  defineField({
    name,
    title,
    type: "object",
    options: { collapsible: true, collapsed: true },
    fields: [
      defineField({
        name: "label",
        title: "Label",
        type: "string",
        initialValue: defaultLabel,
        validation: (rule) => rule.required(),
      }),
      defineField({
        name: "placeholder",
        title: "Placeholder",
        type: "string",
        initialValue: defaultPlaceholder,
      }),
      defineField({
        name: "required",
        title: "Required",
        type: "boolean",
        initialValue: defaultRequired,
      }),
    ],
  });

export const inquirePageType = defineType({
  name: "inquirePage",
  title: "Inquire",
  type: "document",
  fields: [
    defineField({
      name: "introText",
      title: "Intro Copy",
      type: "text",
      rows: 5,
      initialValue:
        "Our studio aims to build a community full of multitudes. Our work is steeped in design-thinking and we’re equipped to help you incubate your ideas no matter what stage you’re at. As a malleable entity of creativity and research, we dig deeply into the details and chase what feels magnetic. Whatever your medium of choice is, tell us more about who you are and what you envision.",
      validation: (rule) => rule.required(),
    }),
    createFieldConfig("nameField", "Name Field", "Name", "Name", true),
    createFieldConfig("emailField", "Email Field", "Email", "Email", true),
    createFieldConfig(
      "websiteField",
      "Website / Instagram Field",
      "Website or Instagram",
      "Website or Instagram",
      false,
    ),
    createFieldConfig(
      "projectField",
      "Project Description Field",
      "What are you looking to create?",
      "Describe your project",
      true,
    ),
    createFieldConfig(
      "stageField",
      "Stage Field",
      "What stage are you at?",
      "Whether you’re starting something new, evolving your brand, creating a new website or campaign assets, or still exploring, we’d like to hear more.",
      false,
    ),
    createFieldConfig(
      "timelineField",
      "Timeline Field",
      "Desired launch date or timeline.",
      "January 2027 or flexible",
      false,
    ),
    defineField({
      name: "budgetField",
      title: "Budget Field",
      type: "object",
      options: { collapsible: true, collapsed: false },
      fields: [
        defineField({
          name: "label",
          title: "Label",
          type: "string",
          initialValue: "Budget",
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "required",
          title: "Required",
          type: "boolean",
          initialValue: false,
        }),
        defineField({
          name: "options",
          title: "Budget Tiers",
          type: "array",
          of: [{ type: "string" }],
          initialValue: [
            "$25K - $30K USD",
            "$30K - $50K USD",
            "$50K - $80K USD",
            "More than $80K USD",
          ],
        }),
      ],
    }),
    defineField({
      name: "submitLabel",
      title: "Submit Button Label",
      type: "string",
      initialValue: "Submit",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "successMessage",
      title: "Success Message",
      type: "text",
      rows: 2,
      initialValue:
        "Thank you — we’ve received your inquiry and will be in touch soon.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "recipientEmail",
      title: "Notification Recipient Email",
      type: "string",
      description:
        "Email address that receives inquiries (defaults to INQUIRE_TO_EMAIL or ghanendrasahu7@gmail.com).",
      initialValue: "ghanendrasahu7@gmail.com",
      validation: (rule) => rule.email().warning("Enter a valid email address"),
    }),
  ],
  preview: {
    prepare() {
      return {
        title: "Inquire Page",
      };
    },
  },
});
