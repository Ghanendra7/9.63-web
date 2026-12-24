import { defineArrayMember, defineField, defineType } from "sanity";

export const audioType = defineType({
  name: "siteAudio",
  title: "Site Music",
  type: "document",
  fields: [
    defineField({
      name: "enabled",
      title: "Enable Music Player",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "tracks",
      title: "Tracks",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "track",
          title: "Track",
          fields: [
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "audioFile",
              title: "Audio File",
              type: "file",
              options: {
                accept: "audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,.mp3,.m4a,audio/*",
              },
              validation: (rule) => rule.required(),
            }),
          ],
          preview: {
            select: {
              title: "title",
              filename: "audioFile.asset.originalFilename",
            },
            prepare({ title, filename }) {
              return {
                title: title || filename || "Untitled Track",
                subtitle: filename,
              };
            },
          },
        }),
      ],
    }),
  ],
  preview: {
    select: {
      enabled: "enabled",
      tracks: "tracks",
    },
    prepare({ enabled, tracks }) {
      const count = Array.isArray(tracks) ? tracks.length : 0;
      return {
        title: "Site Music",
        subtitle: enabled === false ? "Hidden" : `${count} track${count === 1 ? "" : "s"}`,
      };
    },
  },
});
