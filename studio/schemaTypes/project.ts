import { defineField, defineType } from "sanity";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";
import { GalleryArrayInput } from "../components/GalleryArrayInput";

export const projectType = defineType({
  name: "project",
  title: "Project",
  type: "document",
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({ type: "project" }),
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "client",
      title: "Subtitle",
      type: "string",
    }),
    defineField({
      name: "images",
      title: "Project Media",
      type: "array",
      options: {
        layout: "grid",
      },
      components: {
        input: GalleryArrayInput,
      },
      of: [
        {
          type: "image",
          title: "Image",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "alt",
              title: "Alternative Text",
              type: "string",
            }),
          ],
        },
        {
          name: "video",
          title: "Video",
          type: "object",
          fields: [
            defineField({
              name: "file",
              title: "Video File (MP4 / WebM)",
              type: "file",
              options: {
                accept: "video/mp4,video/webm",
              },
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "poster",
              title: "Poster Image (Optional)",
              type: "image",
              options: { hotspot: true },
            }),
            defineField({
              name: "title",
              title: "Title",
              type: "string",
            }),
          ],
          preview: {
            select: {
              title: "title",
              filename: "file.asset.originalFilename",
              media: "poster",
            },
            prepare({ title, filename, media }) {
              return {
                title: title || filename || "Video",
                subtitle: "Video",
                media,
              };
            },
          },
        },
      ],
      validation: (rule) => rule.min(1).error("Add at least 1 media item"),
    }),
    defineField({
      name: "comingSoon",
      title: "Coming Soon",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: {
        source: "title",
        maxLength: 96,
      },
      hidden: true,
    }),
  ],
  preview: {
    select: {
      title: "title",
      subtitle: "client",
      media: "images.0",
      fallbackMedia: "coverImage",
    },
    prepare({ title, subtitle, media, fallbackMedia }) {
      return {
        title: title || "Untitled",
        subtitle: subtitle || "",
        media: media || fallbackMedia,
      };
    },
  },
});
