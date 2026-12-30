import { defineArrayMember, defineField, defineType } from "sanity";
import { GalleryArrayInput } from "../components/GalleryArrayInput";

export const DEFAULT_JOURNAL_CATEGORY_ITEMS = [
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

export const journalCategoriesType = defineType({
  name: "journalCategories",
  title: "Journal Categories",
  type: "document",
  initialValue: {
    categories: DEFAULT_JOURNAL_CATEGORY_ITEMS.map((item, idx) => ({
      _key: `default-cat-${idx}`,
      _type: "journalCategory",
      title: item.title,
      highlight: item.highlight,
    })),
  },
  fields: [
    defineField({
      name: "categories",
      title: "Categories",
      type: "array",
      components: {
        input: GalleryArrayInput,
      },
      of: [
        defineArrayMember({
          type: "object",
          name: "journalCategory",
          title: "Category",
          fields: [
            defineField({
              name: "title",
              title: "Name",
              type: "string",
              validation: (rule) =>
                rule
                  .required()
                  .custom((val) =>
                    typeof val === "string" && val.trim().length > 0
                      ? true
                      : "Category name cannot be empty"
                  ),
            }),
            defineField({
              name: "highlight",
              title: "Highlight (Red)",
              type: "boolean",
              initialValue: false,
            }),
          ],
          preview: {
            select: {
              title: "title",
              highlight: "highlight",
            },
            prepare({ title, highlight }) {
              return {
                title: title || "Untitled category",
                subtitle: highlight ? "Highlighted (Red)" : undefined,
              };
            },
          },
        }),
      ],
      validation: (rule) =>
        rule.custom((items) => {
          if (!Array.isArray(items)) return true;
          const seen = new Set<string>();
          for (const item of items) {
            const raw =
              typeof item === "object" && item !== null && "title" in item
                ? String((item as { title?: unknown }).title ?? "")
                : "";
            const key = raw.trim().toLowerCase();
            if (!key) continue;
            if (seen.has(key)) {
              return `Duplicate category name: "${raw.trim()}"`;
            }
            seen.add(key);
          }
          return true;
        }),
    }),
  ],
  preview: {
    select: {
      categories: "categories",
    },
    prepare({ categories }) {
      const count = Array.isArray(categories) ? categories.length : 0;
      return {
        title: "Journal Categories",
        subtitle: `${count} ${count === 1 ? "category" : "categories"}`,
      };
    },
  },
});
