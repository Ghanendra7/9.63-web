import { defineField, defineType } from "sanity";

const createLinkItem = (name: string, schemes: string[]) => ({
  type: "object",
  name,
  title: "Link",
  fields: [
    defineField({
      name: "label",
      title: "Label",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "url",
      title: "URL",
      type: "url",
      validation: (rule) =>
        rule.required().uri({
          scheme: schemes,
          allowRelative: true,
        }),
    }),
  ],
  preview: {
    select: {
      title: "label",
      subtitle: "url",
    },
  },
});

export const footerType = defineType({
  name: "footer",
  title: "Footer",
  type: "document",
  fields: [
    defineField({
      name: "services",
      title: "Services",
      type: "array",
      of: [{ type: "string" }],
    }),
    defineField({
      name: "press",
      title: "Press & Features",
      type: "array",
      of: [{ type: "string" }],
    }),
    defineField({
      name: "socialLinks",
      title: "Social",
      type: "array",
      of: [createLinkItem("socialLink", ["http", "https"])],
    }),
    defineField({
      name: "inquiriesLinks",
      title: "Inquiries",
      type: "array",
      of: [createLinkItem("inquiryLink", ["http", "https", "mailto", "tel"])],
    }),
    defineField({
      name: "copyrightText",
      title: "Copyright",
      type: "string",
      initialValue: "© Copyright, Terms & Conditions, Privacy Policy",
    }),
    defineField({
      name: "newsletterHeading",
      title: "Editorial Text",
      type: "text",
      rows: 2,
      initialValue:
        "Be part of In Another Form. Creative stories, conversations, and perspectives delivered to your inbox.",
    }),
  ],
  preview: {
    prepare() {
      return {
        title: "Footer",
      };
    },
  },
});
