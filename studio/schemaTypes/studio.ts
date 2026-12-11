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

export const studioPageType = defineType({
  name: "studioPage",
  title: "Studio",
  type: "document",
  fields: [
    defineField({
      name: "paragraphs",
      title: "Bio",
      type: "array",
      of: [{ type: "text", rows: 4 }],
      initialValue: [
        "We are a design consultancy working at the intersection of intuition, culture, and strategy.",
        "Our expertise takes the shape of a multi-disciplinary and cross-cultural practice. Defined by our groundedness, fluidity, and effervescence, our work spans brand positioning, visual identity, and digital design. And so, we've built a space where our niche isn't who we work with but how we think. From fine art to advanced technologies, we bring a sense of rich discernment to our work.",
        "A few in the making, we're guided by an East meets West mindset. We're deeply engaged in the connections and friendships we make and look forward to evolving the studio into something even more whole than we could ever imagine. This is why we feel like the potential for partnerships, workshops, and collaboration is limitless. Our mission is to spread the resources and knowledge we gather with everyone we meet. Every tête à tête is a window into the world. So with every new tendril extended, we become equipped to craft design that's alluring and intelligent.",
        "If this ethos resonates, (even if you're not sure how) we'd love to hear from you.",
      ],
    }),
    defineField({
      name: "featuredJournal",
      title: "Featured Journal",
      type: "reference",
      to: [{ type: "journal" }],
    }),
    defineField({
      name: "socialLinks",
      title: "Social",
      type: "array",
      of: [createLinkItem("studioSocialLink", ["http", "https"])],
    }),
    defineField({
      name: "inquiriesLinks",
      title: "Inquiries",
      type: "array",
      of: [createLinkItem("studioInquiryLink", ["http", "https", "mailto", "tel"])],
    }),
  ],
  preview: {
    prepare() {
      return {
        title: "Studio",
      };
    },
  },
});
