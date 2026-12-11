import type { CollectionEntry } from "astro:content";

type Post = CollectionEntry<"posts">;

// Post files are named "NNNN-<slug>.md(x)". The number only orders the files
// in the folder; it is never part of a URL or a feed link.
const NUMBERED_FILE = /^(\d{4})-(.+)$/;

/** URL slug for a post: the file name without its "NNNN-" prefix. */
export function postSlug(post: Post): string {
  const match = NUMBERED_FILE.exec(post.slug);
  if (!match) {
    // Fail the build rather than silently publish a post at a different URL
    // (e.g. "2020-yearly-review" would otherwise lose its "2020-").
    throw new Error(
      `Post "${post.id}" must start with a 4-digit number, like "0025-${post.slug}". ` +
        `Create posts with ./new.sh to get the next number.`,
    );
  }
  return match[2];
}

/** Site path for a post, without a trailing slash: "/slug" or "/category/slug". */
export function postPath(post: Post): string {
  const slug = postSlug(post);
  return post.data.category === "essays"
    ? `/${slug}`
    : `/${post.data.category}/${slug}`;
}
