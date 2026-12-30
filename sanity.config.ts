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
            S.divider(),
            S.listItem()
              .title("Journals")
              .id("journals-group")
              .child(
                S.list()
                  .title("Journals")
                  .items([
                    orderableDocumentListDeskItem({
                      type: "journal",
                      title: "Entries",
                      S,
                      context,
                    }),
                    S.listItem()
                      .title("Categories")
                      .id("journalCategories")
                      .child(
                        S.document()
                          .schemaType("journalCategories")
                          .documentId("journalCategories")
                      ),
                  ])
              ),
            S.divider(),
            orderableDocumentListDeskItem({
              type: "approachStep",
              title: "Approach",
              S,
              context,
            }),
            S.divider(),
            S.listItem()
              .title("Studio")
              .id("studioPage")
              .child(S.document().schemaType("studioPage").documentId("studioPage")),
            S.divider(),
            S.listItem()
              .title("Inquire")
              .id("inquirePage")
              .child(S.document().schemaType("inquirePage").documentId("inquirePage")),
            S.documentTypeListItem("inquirySubmission").title("Inquiries"),
            S.divider(),
            S.listItem()
              .title("Footer")
              .id("footer")
              .child(S.document().schemaType("footer").documentId("footer")),
            S.divider(),
            S.listItem()
              .title("Music")
              .id("siteAudio")
              .child(S.document().schemaType("siteAudio").documentId("siteAudio")),
            ...S.documentTypeListItems().filter(
              (listItem) =>
                ![
                  "project",
                  "gallery",
                  "journal",
                  "journalCategories",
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
