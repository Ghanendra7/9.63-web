import { defineField, defineType } from "sanity";

export const inquirySubmissionType = defineType({
  name: "inquirySubmission",
  title: "Inquiry Submissions",
  type: "document",
  fields: [
    defineField({
      name: "submittedAt",
      title: "Submitted At",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "email",
      title: "Email",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "website",
      title: "Website or Instagram",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "project",
      title: "What are you looking to create?",
      type: "text",
      rows: 4,
      readOnly: true,
    }),
    defineField({
      name: "stage",
      title: "What stage are you at?",
      type: "text",
      rows: 4,
      readOnly: true,
    }),
    defineField({
      name: "timeline",
      title: "Desired launch date or timeline",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "budget",
      title: "Budget",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "emailStatus",
      title: "Email Status",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "emailId",
      title: "Resend Email ID",
      type: "string",
      readOnly: true,
    }),
  ],
  orderings: [
    {
      title: "Newest First",
      name: "submittedAtDesc",
      by: [{ field: "submittedAt", direction: "desc" }],
    },
  ],
  preview: {
    select: {
      name: "name",
      email: "email",
      budget: "budget",
      submittedAt: "submittedAt",
    },
    prepare({ name, email, budget, submittedAt }) {
      const date = submittedAt
        ? new Date(submittedAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "";
      const meta = [email, budget, date].filter(Boolean).join(" · ");
      return {
        title: name || "Untitled Inquiry",
        subtitle: meta,
      };
    },
  },
});
