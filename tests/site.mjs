import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

export const policy = readFileSync("public/_headers", "utf8")
  .match(/^  Content-Security-Policy: (.+)$/m)[1];

export async function openSite(t, html, {
  now = "2026-12-29T12:00:00Z", css = "", javaScriptEnabled = true,
} = {}) {
  const browser = await chromium.launch({ chromiumSandbox: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ javaScriptEnabled });
  if (javaScriptEnabled) await page.clock.install({ time: new Date(now) });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== "https://blog.test") return route.abort();
    if (url.pathname === "/") return route.fulfill({
      contentType: "text/html", body: html, headers: { "Content-Security-Policy": policy },
    });
    if (url.pathname === "/css/redesign.css") {
      return route.fulfill({ contentType: "text/css", body: css });
    }
    if (["/css/style.css", "/css/prism.css"].includes(url.pathname)) {
      return route.fulfill({ path: join("public", url.pathname) });
    }
    return route.abort();
  });
  await page.goto("https://blog.test/");
  return page;
}

// Exercise the real layout without modifying the working tree or published history.
export function buildSite(history, { routes = ["index.html"] } = {}) {
  const root = mkdtempSync(join(tmpdir(), "blog-redesign-"));
  try {
    for (const file of ["astro.config.mjs", "tsconfig.json", "package.json", "src", "public"]) {
      cpSync(file, join(root, file), { recursive: true });
    }
    symlinkSync(resolve("node_modules"), join(root, "node_modules"), "dir");
    writeFileSync(join(root, "src/data/redesigns.json"), JSON.stringify(history));
    execFileSync(resolve("node_modules/.bin/astro"), ["build"], { cwd: root });
    return routes.map(route => readFileSync(join(root, "dist", route), "utf8"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export const entry = {
  id: "2026-12-29-01",
  name: "Priya",
  xHandle: "priya_example",
  prompt: "Bright colors and large type",
  publishedAt: "2026-12-29T09:12:00Z",
  expiresAt: "2026-12-30T09:12:00Z",
  baseCommit: "8a935c7",
  disabled: false,
};
