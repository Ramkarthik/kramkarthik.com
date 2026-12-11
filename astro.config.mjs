import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import remarkCodeTitles from "remark-code-titles";
import mdx from '@astrojs/mdx';

// Tag each link in a post with lc-0/1/2 so underline colors rotate
// through the whole article (see .lc-* in public/css/style.css).
function rehypeLinkColors() {
  return (tree) => {
    let i = 0;
    const walk = (node) => {
      if (node.type === "element" && node.tagName === "a") {
        const cls = node.properties.className;
        node.properties.className = [
          ...(Array.isArray(cls) ? cls : cls ? [cls] : []),
          `lc-${i++ % 3}`,
        ];
      }
      (node.children || []).forEach(walk);
    };
    walk(tree);
  };
}

// https://astro.build/config
export default defineConfig({
  site: "https://kramkarthik.com",
  integrations: [sitemap(), mdx()],
  markdown: {
    syntaxHighlight: "prism",
    remarkPlugins: [remarkCodeTitles],
    rehypePlugins: [rehypeLinkColors],
  },
});
