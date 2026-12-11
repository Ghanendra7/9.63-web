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
      title: "Intro",
      type: "text",
      rows: 5,
      initialValue:
        "Our studio aims to build a community full of multitudes. Our work is steeped in design-thinking and we’re equipped to help you incubate your ideas no matter what stage you’re at. As a malleable entity of creativity and research, we dig deeply into the details and chase what feels magnetic. Whatever your medium of choice is, tell us more about who you are and what you envision.",
      validation: (rule) => rule.required(),
    }),
    createFieldConfig("nameField", "Name", "Name", "Name", true),
    createFieldConfig("emailField", "Email", "Email", "Email", true),
    createFieldConfig(
      "websiteField",
      "Website / Instagram",
      "Website or Instagram",
      "Website or Instagram",
      false,
    ),
    createFieldConfig(
      "projectField",
      "Project",
      "What are you looking to create?",
      "Describe your project",
      true,
    ),
    createFieldConfig(
      "stageField",
      "Stage",
      "What stage are you at?",
      "Whether you’re starting something new, evolving your brand, creating a new website or campaign assets, or still exploring, we’d like to hear more.",
      false,
    ),
    createFieldConfig(
      "timelineField",
      "Timeline",
      "Desired timeline.",
      "January 2027 or flexible",
      false,
    ),
    defineField({
      name: "budgetField",
      title: "Budget",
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
          title: "Options",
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
      title: "Submit Label",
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
      title: "Recipient Email(s)",
      type: "string",
      initialValue: "ghanendrasahu7@gmail.com",
      validation: (rule) =>
        rule.custom((val) => {
          if (!val || typeof val !== "string") return true;
          const emails = val
            .split(",")
            .map((e) => e.trim())
            .filter(Boolean);
          const invalid = emails.find(
            (e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e),
          );
          return invalid ? `Invalid email: ${invalid}` : true;
        }),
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
