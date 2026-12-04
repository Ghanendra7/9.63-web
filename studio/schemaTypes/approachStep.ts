import { defineArrayMember, defineField, defineType } from "sanity";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";

const entryObject = defineArrayMember({
  type: "object",
  name: "approachEntry",
  title: "Item",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
    }),
    defineField({
      name: "body",
      title: "Description",
      type: "text",
      rows: 3,
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: "title",
      body: "body",
    },
    prepare({ title, body }) {
      const snippet = typeof body === "string" ? body.slice(0, 72) : "";
      return {
        title: title || snippet || "Item",
      };
    },
  },
});

export const approachStepType = defineType({
  name: "approachStep",
  title: "Step",
  type: "document",
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({ type: "approachStep" }),
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "intro",
      title: "Intro",
      type: "array",
      of: [
        defineArrayMember({
          type: "block",
          styles: [{ title: "Normal", value: "normal" }],
          lists: [],
          marks: {
            decorators: [{ title: "Underline", value: "underline" }],
            annotations: [
              {
                name: "link",
                title: "Link",
                type: "object",
                fields: [
                  defineField({
                    name: "href",
                    title: "URL",
                    type: "string",
                    validation: (rule) => rule.required(),
                  }),
                ],
              },
            ],
          },
        }),
      ],
    }),
    defineField({
      name: "image",
      title: "Image",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "sections",
      title: "Sections",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "approachSection",
          title: "Section",
          fields: [
            defineField({
              name: "title",
              title: "Title",
              type: "string",
            }),
            defineField({
              name: "subtitle",
              title: "Subtitle",
              type: "text",
              rows: 2,
            }),
            defineField({
              name: "leftColumn",
              title: "Left Column",
              type: "array",
              of: [entryObject],
            }),
            defineField({
              name: "rightColumn",
              title: "Right Column",
              type: "array",
              of: [entryObject],
            }),
          ],
          preview: {
            select: {
              title: "title",
              leftColumn: "leftColumn",
            },
            prepare({ title, leftColumn }) {
              const firstTitle =
                Array.isArray(leftColumn) && leftColumn[0]?.title
                  ? leftColumn.map((item) => item?.title).filter(Boolean).join(", ")
                  : "";
              return {
                title: title || firstTitle || "Section",
              };
            },
          },
        }),
      ],
      validation: (rule) => rule.min(1).error("Add at least 1 section"),
    }),
  ],
  preview: {
    select: {
      title: "title",
      media: "image",
    },
    prepare({ title, media }) {
      return {
        title: title || "Untitled",
        media,
      };
    },
  },
});
