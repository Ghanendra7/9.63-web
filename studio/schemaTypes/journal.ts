import { defineField, defineType } from "sanity";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";
import { TwoColumnCategoriesInput } from "../components/TwoColumnCategoriesInput";
import { DEFAULT_JOURNAL_CATEGORY_ITEMS } from "./journalCategories";

export const JOURNAL_CATEGORY_OPTIONS = DEFAULT_JOURNAL_CATEGORY_ITEMS.map((item) => ({
  title: item.title,
  value: item.title,
}));

export const journalType = defineType({
  name: "journal",
  title: "Journal",
  type: "document",
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({ type: "journal" }),
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "excerpt",
      title: "Description",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "date",
      title: "Date",
      type: "date",
      description: "Optional display date. Falls back to the entry creation date if left blank.",
      options: {
        dateFormat: "MMM D, YYYY",
      },
    }),
    defineField({
      name: "categories",
      title: "Categories",
      type: "array",
      of: [{ type: "string" }],
      components: {
        input: TwoColumnCategoriesInput,
      },
      validation: (rule) => rule.min(1).error("Select at least 1 category"),
    }),
    defineField({
      name: "images",
      title: "Images",
      type: "array",
      of: [
        {
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "alt",
              title: "Alternative Text",
              type: "string",
            }),
          ],
        },
      ],
      options: {
        layout: "grid",
      },
      validation: (rule) => rule.min(1).error("Add at least 1 image"),
    }),
  ],
  preview: {
    select: {
      title: "title",
      categories: "categories",
      media: "images.0",
    },
    prepare({ title, categories, media }) {
      const subtitle = Array.isArray(categories) ? categories.join(", ") : "";
      return {
        title: title || "Untitled",
        subtitle,
        media,
      };
    },
  },
});
