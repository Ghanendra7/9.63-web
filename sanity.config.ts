import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./studio/schemaTypes";
import { orderableDocumentListDeskItem } from "@sanity/orderable-document-list";

export default defineConfig({
  name: "default",
  title: "9.63 Website",
  projectId: "0jfix9cd",
  dataset: "production",
  basePath: "/sanity",
  plugins: [
    structureTool({
      structure: (S, context) => {
        return S.list()
          .title("Content")
          .items([
            orderableDocumentListDeskItem({
              type: "project",
              title: "Projects",
              S,
              context,
            }),
            S.listItem()
              .title("Gallery")
              .id("gallery")
              .child(S.document().schemaType("gallery").documentId("gallery")),
            orderableDocumentListDeskItem({
              type: "approachStep",
              title: "Approach",
              S,
              context,
            }),
            S.listItem()
              .title("Studio")
              .id("studioPage")
              .child(S.document().schemaType("studioPage").documentId("studioPage")),
            orderableDocumentListDeskItem({
              type: "journal",
              title: "Journals",
              S,
              context,
            }),
            S.listItem()
              .title("Music")
              .id("siteAudio")
              .child(S.document().schemaType("siteAudio").documentId("siteAudio")),
            S.listItem()
              .title("Footer")
              .id("footer")
              .child(S.document().schemaType("footer").documentId("footer")),
            S.listItem()
              .title("Inquire")
              .id("inquirePage")
              .child(S.document().schemaType("inquirePage").documentId("inquirePage")),
            S.documentTypeListItem("inquirySubmission").title("Inquiries"),
            ...S.documentTypeListItems().filter(
              (listItem) =>
                ![
                  "project",
                  "gallery",
                  "journal",
                  "approachStep",
                  "studioPage",
                  "siteAudio",
                  "footer",
                  "inquirePage",
                  "inquirySubmission",
                ].includes(listItem.getId() || "")
            ),
          ]);
      },
    }),
    visionTool(),
  ],
  schema: {
    types: schemaTypes,
  },
});
