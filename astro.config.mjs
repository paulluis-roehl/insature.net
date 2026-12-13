import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import astroD2 from "astro-d2";
import { unified } from "@astrojs/markdown-remark";
import remarkMath from "remark-math";
import rehypeCallouts from "rehype-callouts";
import rehypeTemml from "./src/lib/rehype-temml.js";
import remarkD2Theme from "./src/lib/remark-d2-theme.js";

export default defineConfig({
  site: "https://insature.net",
  integrations: [
    astroD2({
      experimental: { useD2js: true },
      theme: { default: "0", dark: false },
      pad: 20,
      fonts: {
        regular: "src/assets/fonts/d2/STIXTwoText-Regular.ttf",
        italic: "src/assets/fonts/d2/STIXTwoText-Italic.ttf",
        bold: "src/assets/fonts/d2/STIXTwoText-Bold.ttf",
        semibold: "src/assets/fonts/d2/STIXTwoText-SemiBold.ttf",
      },
    }),
    mdx(),
  ],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, remarkD2Theme],
      rehypePlugins: [rehypeCallouts, rehypeTemml],
    }),
  },
});
