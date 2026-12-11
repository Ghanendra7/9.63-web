import { defineConfig } from "astro/config";
import sanity from "@sanity/astro";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";

export default defineConfig({
  adapter: vercel(),
  devToolbar: {
    enabled: false,
  },
  vite: {
    build: {
      cssMinify: false,
    },
  },
  integrations: [
    sanity({
      projectId: "0jfix9cd",
      dataset: "production",
      useCdn: false,
      studioBasePath: "/sanity",
    }),
    react(),
  ],
});
