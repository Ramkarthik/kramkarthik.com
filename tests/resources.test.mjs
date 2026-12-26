import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";
import { buildSite, policy } from "./site.mjs";

// Opt in with LIVE_RESOURCES=1 npm test. Never send an analytics event or
// submit a challenge to the production application.
test("blog CSP permits fonts, post images, Plausible and a Turnstile test widget", {
  skip: process.env.LIVE_RESOURCES !== "1",
}, async t => {
  const [post] = buildSite([], { routes: ["the-start-stop-problem/index.html"] });
  const browser = await chromium.launch({ chromiumSandbox: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const html = post.replace("</body>", `
    <div class="cf-turnstile" data-sitekey="1x00000000000000000000AA"></div>
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" defer></script>
    </body>`);
  const allowed = new Set([
    "https://fonts.googleapis.com", "https://fonts.gstatic.com",
    "https://assets.kramkarthik.com", "https://challenges.cloudflare.com",
  ]);
  let analyticsLoaded = false;
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin === "http://localhost") {
      if (url.pathname === "/") return route.fulfill({
        contentType: "text/html", body: html, headers: { "Content-Security-Policy": policy },
      });
      if (["/css/style.css", "/css/prism.css"].includes(url.pathname)) {
        return route.fulfill({ path: "public" + url.pathname });
      }
    }
    if (url.href === "https://plausible.kramkarthik.com/js/script.outbound-links.tagged-events.js") {
      const response = await route.fetch({ maxRedirects: 0 });
      analyticsLoaded = response.ok();
      return route.fulfill({ response });
    }
    return allowed.has(url.origin) ? route.continue() : route.abort();
  });
  await page.goto("http://localhost/");
  assert(analyticsLoaded, "Plausible script failed to load");
  assert(await page.locator("main img").first().evaluate(img => img.naturalWidth > 0));
  for (const family of ["Newsreader", "IBM Plex Mono"]) {
    assert(await page.evaluate(async f => (await document.fonts.load(`16px "${f}"`)).length > 0, family));
  }
  await page.waitForFunction(() => !!document.querySelector('[name="cf-turnstile-response"]')?.value,
    null, { timeout: 15000 });
});
