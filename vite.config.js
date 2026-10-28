import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { resolveSeoEnvironment } from "./src/seo/site.js";
import { seoPlugin } from "./scripts/seo-plugin.js";

export default defineConfig(({ mode, command }) => {
  const seo = resolveSeoEnvironment({
    ...loadEnv(mode, process.cwd(), ""),
    ...process.env,
  });
  if (command === "serve") seo.noindex = true;
  return {
    plugins: [react(), seoPlugin(seo)],
    define: {
      "import.meta.env.VITE_SITE_URL": JSON.stringify(seo.siteUrl),
      "import.meta.env.VITE_SEO_NOINDEX": JSON.stringify(String(seo.noindex)),
    },
  };
});
