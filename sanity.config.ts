import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./sanity/schemas";
import { MarkShippedAction } from "./sanity/orderActions";
import { NewPage } from "./sanity/NewPage";

// Documents there's exactly one of, each with its id = its type
const SINGLETONS = [
  { id: "siteSettings", title: "Site Settings" },
  { id: "heroPages", title: "Hero Pages" },
  { id: "heroMedia", title: "Hero Media" },
  { id: "subscribeMedia", title: "Subscribe Media" },
  { id: "articlesHeroMedia", title: "Articles Hero Media" },
  { id: "heroTexts", title: "Hero Texts" },
  { id: "shippingRates", title: "Shipping Rates" },
];
const SINGLETON_IDS = new Set(SINGLETONS.map(({ id }) => id));

export default defineConfig({
  name: "default",
  title: "L'Amour La Mort",
  basePath: "/studio",
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production",
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Content")
          .items([
            // Orders, made by the Stripe webhook once paid: the ones to
            // pack and post first ("Mark as shipped" once posted)
            S.listItem()
              .title("Orders")
              .child(
                S.list()
                  .title("Orders")
                  .items([
                    S.listItem()
                      .title("To ship")
                      .child(
                        S.documentTypeList("order")
                          .title("To ship")
                          .filter('_type == "order" && status == "new"')
                          .defaultOrdering([
                            { field: "createdAt", direction: "asc" },
                          ]),
                      ),
                    S.listItem()
                      .title("Shipped")
                      .child(
                        S.documentTypeList("order")
                          .title("Shipped")
                          .filter('_type == "order" && status == "shipped"')
                          .defaultOrdering([
                            { field: "shippedAt", direction: "desc" },
                          ]),
                      ),
                    S.listItem()
                      .title("All orders")
                      .child(
                        S.documentTypeList("order")
                          .title("All orders")
                          .defaultOrdering([
                            { field: "createdAt", direction: "desc" },
                          ]),
                      ),
                  ]),
              ),
            S.divider(),
            // The site's own pages, in its menu below "Prenumerera"
            S.listItem()
              .title("Pages")
              .child(
                S.list()
                  .title("Pages")
                  .items([
                    S.listItem()
                      .id("new-page")
                      .title("+ New page")
                      .child(
                        S.component(NewPage).id("new-page").title("New page"),
                      ),
                    S.divider(),
                    S.listItem()
                      .id("all-pages")
                      .title("All pages")
                      .child(
                        S.documentTypeList("page")
                          .title("All pages")
                          .defaultOrdering([
                            { field: "order", direction: "asc" },
                            { field: "_createdAt", direction: "asc" },
                          ]),
                      ),
                  ]),
              ),
            S.listItem()
              .title("Issues")
              .child(S.documentTypeList("issue").title("Issues")),
            S.listItem()
              .title("Articles")
              .child(S.documentTypeList("article").title("Articles")),
            S.listItem()
              .title("Authors")
              .child(S.documentTypeList("author").title("Authors")),
            S.listItem()
              .title("Series")
              .child(S.documentTypeList("series").title("Series")),
            // The hero's images and videos, any number (Hero Media picks
            // the one in use)
            S.listItem()
              .title("Media Library")
              .child(S.documentTypeList("mediaItem").title("Media Library")),
            // The subscriptions offered on the subscribe page
            S.listItem()
              .title("Subscription Plans")
              .child(
                S.documentTypeList("subscriptionPlan").title(
                  "Subscription Plans",
                ),
              ),
            // One document each, not a list
            ...SINGLETONS.map(({ id, title }) =>
              S.listItem()
                .title(title)
                .child(S.document().schemaType(id).documentId(id)),
            ),
          ]),
    }),
    visionTool(),
  ],
  schema: {
    types: schemaTypes,
    // The singletons are one document each: no creating another
    // (Hero Pages keeps its template: it's filled in from the start; left
    // out of "create" below instead).
    // Orders come only from Stripe: no making them by hand either.
    // Pages: only with "New page", which keeps them private (NewPage)
    templates: (templates) =>
      templates.filter(
        (template) =>
          (!SINGLETON_IDS.has(template.schemaType) ||
            template.schemaType === "heroPages") &&
          template.schemaType !== "order" &&
          template.schemaType !== "page",
      ),
  },
  document: {
    newDocumentOptions: (options) =>
      options.filter(({ templateId }) => templateId !== "heroPages"),
    // Singletons: no deleting or duplicating them.
    // Orders: "Mark as shipped" first; no duplicating. Pages: no
    // duplicating (the copy wouldn't be private)
    actions: (actions, { schemaType }) =>
      schemaType === "order"
        ? [
            MarkShippedAction,
            ...actions.filter(({ action }) => action !== "duplicate"),
          ]
        : schemaType === "page"
          ? actions.filter(({ action }) => action !== "duplicate")
          : SINGLETON_IDS.has(schemaType)
            ? actions.filter(
                ({ action }) => action !== "delete" && action !== "duplicate",
              )
            : actions,
  },
});
