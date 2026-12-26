import assert from "node:assert/strict";
import test from "node:test";
import { buildSite, entry } from "./site.mjs";

test("the blog exposes current metadata without activating the theme in static HTML", () => {
  const html = buildSite([entry]);
  const root = html.match(/<html\b[^>]*>/)[0];
  assert.match(root, /data-redesign-id="2026-12-29-01"/);
  assert.match(root, /data-redesign-expires-at="2026-12-30T09:12:00Z"/);
  assert.doesNotMatch(root, /\sdata-redesign(?:[\s=>])/);
  assert.match(html, /style\.css.*prism\.css.*redesign\.css\?v=2026-12-29-01/s);
});
