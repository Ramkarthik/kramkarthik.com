import { AppConfig } from "@/utils/AppConfig";
import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import { postPath, postSlug } from "@/utils/posts";
import sanitizeHtml from "sanitize-html";
import MarkdownIt from "markdown-it";
const parser = new MarkdownIt();

export async function GET() {
  const allPosts = await getCollection("posts");
  const programming = allPosts.filter(p => p.data.category === "programming");
  // Keep the historical item order (by URL slug, which was the file name
  // order before files were numbered) so the feed is unchanged for readers.
  programming.sort((a, b) => (postSlug(a) < postSlug(b) ? -1 : postSlug(a) > postSlug(b) ? 1 : 0));

  return rss({
    title: "Ramkarthik Krishnamurthy's Programming Notes",
    description: AppConfig.description,
    site: AppConfig.site,
    items: programming.map((post) => ({
      title: post.data.title,
      pubDate: post.data.createdDate,
      description: post.data.summary,
      link: `${postPath(post)}/`,
      content: sanitizeHtml(parser.render(post.body), {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
      }),
    })),
  });
}

