import { defineField, defineType } from "sanity";
import { GalleryArrayInput } from "../components/GalleryArrayInput";

export const galleryType = defineType({
  name: "gallery",
  title: "Gallery",
  type: "document",
  fields: [
    defineField({
      name: "images",
      title: "Media",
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
              name: "title",
              title: "Title",
              type: "string",
            }),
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
    }),
  ],
  preview: {
    select: {
      images: "images",
      media: "images.0",
    },
    prepare({ images, media }) {
      const count = Array.isArray(images) ? images.length : 0;
      return {
        title: "Gallery",
        subtitle: `${count} item${count === 1 ? "" : "s"}`,
        media,
      };
    },
  },
});
