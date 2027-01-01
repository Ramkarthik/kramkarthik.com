import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { buildSite, entry, openSite } from "./site.mjs";

const [html, todo, markdown] = buildSite([entry], {
  routes: ["index.html", "utils/todo/index.html", "utils/markdown-viewer/index.html"],
});

test("standalone utilities contain no theme links, flags or controls", () => {
  const rules = readFileSync("public/_headers", "utf8").split("\n")
    .filter(line => line && !line.startsWith("#"));
  assert.equal(rules[0], "/*");
  assert.match(rules[1], /^  Content-Security-Policy: /);
  assert.deepEqual(rules.slice(2), ["/utils/*", "  ! Content-Security-Policy"]);
  for (const utility of [todo, markdown]) {
    assert.doesNotMatch(utility, /redesign\.css|data-redesign|redesign-bar|redesign-chat/);
  }
});

test("the browser rejects third-party styles, images and fonts", async t => {
  const page = await openSite(t, html);
  await page.evaluate(() => {
    window.blocked = [];
    document.addEventListener("securitypolicyviolation", event => {
      if (event.blockedURI.includes("untrusted.test")) window.blocked.push(event.effectiveDirective);
    });
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://untrusted.test/test.css";
    document.head.append(link);
    new Image().src = "https://untrusted.test/test.png";
    new FontFace("blocked", "url(https://untrusted.test/font.woff2)").load().catch(() => {});
  });
  await page.waitForFunction(() => window.blocked.length >= 3, null, { timeout: 3000 });
  assert.deepEqual(await page.evaluate(() => window.blocked.sort()), ["font-src", "img-src", "style-src-elem"]);
});

test("historical text stays out of the page and current text cannot inject markup", async t => {
  const payload = '"><img id="injected" src="x" onerror="window.injected=true">';
  const previous = {
    ...entry, id: "2026-12-28-01", name: "old-name" + payload,
    xHandle: "old-handle" + payload, prompt: "old-prompt" + payload,
  };
  const current = { ...entry, name: payload, xHandle: payload, prompt: "new-prompt" + payload };
  const [result] = buildSite([previous, current]);
  assert.doesNotMatch(result, /old-name|old-handle|old-prompt|new-prompt/);
  const page = await openSite(t, result);
  assert.equal(await page.locator("#injected").count(), 0);
  assert.equal(await page.evaluate(() => window.injected), undefined);
  assert.equal(await page.locator("redesign-bar bdi").textContent(), payload);
  assert.equal(await page.locator('redesign-bar a[href^="https://x.com/"]').count(), 0);
});

test("the live credit displays the designer and optional handle", async t => {
  const page = await openSite(t, html);
  const bar = page.locator("redesign-bar aside");
  const profile = bar.getByRole("link", { name: "@priya_example" });
  assert.equal(await profile.getAttribute("href"), "https://x.com/priya_example");
  const gallery = bar.getByRole("link", { name: "Gallery" });
  assert.equal(await gallery.getAttribute("href"), "https://redesign.kramkarthik.com/");
  assert.match(await bar.innerText(), /Today’s design by Priya\s*\(@priya_example\)/);
});

test("the keyboard switches both ways and preserves focus", async t => {
  const page = await openSite(t, html);
  const button = page.getByRole("button", { name: "View original" });
  await button.focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("html[data-redesign]").count(), 0);
  assert(await page.getByRole("button", { name: "View redesign" }).isVisible());
  await page.keyboard.press("Space");
  assert.equal(await page.locator("html[data-redesign]").count(), 1);
  assert(await button.isVisible());
});

test("hostile theme styles cannot hide or recolor the shadow controls", async t => {
  const page = await openSite(t, html, { css: `
    html[data-redesign] main { color: red }
    html[data-redesign] redesign-bar { display: none !important; opacity: 0 !important }
    html[data-redesign] button { color: red !important }
  ` });
  const color = el => getComputedStyle(el).color;
  assert.equal(await page.locator("main").evaluate(color), "rgb(255, 0, 0)");
  const button = page.getByRole("button", { name: "View original" });
  assert(await button.isVisible());
  assert.equal(await page.locator("redesign-bar").evaluate(el => getComputedStyle(el).opacity), "1");
  assert.equal(await button.evaluate(color), "rgb(31, 30, 30)");
  await button.click();
  assert(await page.getByRole("button", { name: "View redesign" }).isVisible());
});

test("the original preference survives reload until switched back", async t => {
  const page = await openSite(t, html);
  await page.getByRole("button", { name: "View original" }).click();
  await page.reload();
  assert.equal(await page.locator("html[data-redesign]").count(), 0);
  await page.getByRole("button", { name: "View redesign" }).click();
  await page.reload();
  assert.equal(await page.locator("html[data-redesign]").count(), 1);
});

test("blocked storage still allows a local switch", async t => {
  const page = await openSite(t, html);
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new Error("denied"); } });
  });
  await page.reload();
  await page.getByRole("button", { name: "View original" }).click();
  assert.equal(await page.locator("html[data-redesign]").count(), 0);
});

test("a new publication resets the preference even on the same date", async t => {
  const page = await openSite(t, html);
  await page.getByRole("button", { name: "View original" }).click();
  const [replacement] = buildSite([entry, { ...entry, id: "2026-12-29-02" }]);
  await page.route("https://blog.test/", route => route.fulfill({
    contentType: "text/html", body: replacement,
  }));
  await page.reload();
  assert.equal(await page.locator("html[data-redesign]").getAttribute("data-redesign-id"), "2026-12-29-02");
  assert(await page.getByRole("button", { name: "View original" }).isVisible());
});

test("the blog exposes current metadata without activating the theme in static HTML", () => {
  const root = html.match(/<html\b[^>]*>/)[0];
  assert.match(root, /data-redesign-id="2026-12-29-01"/);
  assert.match(root, /data-redesign-expires-at="2026-12-30T09:12:00Z"/);
  assert.doesNotMatch(root, /\sdata-redesign(?:[\s=>])/);
  assert.match(html, /style\.css.*prism\.css.*redesign\.css\?v=2026-12-29-01/s);
});

test("a theme is active only inside its published window", async t => {
  const page = await openSite(t, html);
  assert.equal(await page.locator("html[data-redesign]").count(), 1);
  for (const now of ["2026-12-29T09:11:59Z", entry.expiresAt]) {
    await page.clock.setFixedTime(new Date(now));
    await page.reload();
    assert.equal(await page.locator("html[data-redesign]").count(), 0);
  }
});

test("a disabled replacement leaves the blog in its original state", async t => {
  const [disabled] = buildSite([entry, { ...entry, id: "2026-12-29-02", disabled: true }]);
  assert.doesNotMatch(disabled, /redesign\.css|<redesign-bar/);
  const page = await openSite(t, disabled);
  assert.equal(await page.locator("html[data-redesign]").count(), 0);
  assert(await page.locator("main").isVisible());
});

test("a hand-written theme restores the original appearance on toggle, expiry and takedown", async t => {
  const css = `
    html[data-redesign] body { background: #16253c; color: #faf5ea; }
    html[data-redesign] main { border-top: 4px solid #f0bf66; }
  `;
  const page = await openSite(t, html, { css, now: "2026-12-30T09:11:00Z" });
  const background = () => page.locator("body").evaluate(el => getComputedStyle(el).backgroundColor);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForFunction(() => getComputedStyle(document.body).backgroundColor === "rgb(22, 37, 60)");
    const button = page.getByRole("button", { name: "View original" });
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    assert(box && box.x >= 0 && box.x + box.width <= width);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await button.click();
    assert.equal(await background(), "rgb(248, 246, 246)");
    await page.getByRole("button", { name: "View redesign" }).click();
    assert.equal(await background(), "rgb(22, 37, 60)");
  }
  await page.clock.fastForward(60_000);
  assert.equal(await background(), "rgb(248, 246, 246)");
  assert.equal(await page.locator("redesign-bar").isVisible(), false);

  const [disabled] = buildSite([{ ...entry, disabled: true }]);
  const afterTakedown = await openSite(t, disabled, { css });
  assert.equal(await afterTakedown.locator("body").evaluate(el => getComputedStyle(el).backgroundColor),
    "rgb(248, 246, 246)");
  assert.equal(await afterTakedown.locator("redesign-bar").count(), 0);
});

test("an open tab drops the theme at expiry", async t => {
  const page = await openSite(t, html, { now: "2026-12-30T09:11:50Z" });
  assert(await page.locator("redesign-bar:has(~ footer)").isVisible());
  assert.equal(await page.locator("html[data-redesign]").count(), 1);
  await page.clock.fastForward(10_000);
  assert.equal(await page.locator("html[data-redesign]").count(), 0);
  assert.equal(await page.locator("#redesign-css").getAttribute("media"), "not all");
  assert.equal(await page.locator("redesign-bar").isVisible(), false);
});

test("returning to a suspended tab checks the clock before the timer fires", async t => {
  const page = await openSite(t, html);
  await page.clock.setFixedTime(new Date(entry.expiresAt));
  assert.equal(await page.locator("html[data-redesign]").count(), 1);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  assert.equal(await page.locator("html[data-redesign]").count(), 0);
});

test("without JavaScript the original styles, main content and navigation remain", async t => {
  const page = await openSite(t, html, {
    javaScriptEnabled: false,
    css: "html[data-redesign] body { color: red }",
  });
  assert.equal(await page.locator("html[data-redesign]").count(), 0);
  assert(await page.locator("main").isVisible());
  assert(await page.locator("nav a").first().isVisible());
  assert(await page.locator("body").evaluate(el => getComputedStyle(el).getPropertyValue("--paper")));
  assert.equal(await page.locator("redesign-bar").isVisible(), false);
});

test("11.05 a reader can follow the featured post without JavaScript", async t => {
  const page = await openSite(t, html, { javaScriptEnabled: false });
  const link = page.locator(".lead-title a");
  const path = await link.getAttribute("href");
  assert.match(path, /^\/(?!\/)[a-z0-9-]+\/?$/);
  const [post] = buildSite([entry], { routes: [path.replace(/^\/|\/$/g, "") + "/index.html"] });
  await page.route("https://blog.test" + path, route => route.fulfill({ contentType: "text/html", body: post }));
  await link.click();
  assert(await page.locator("main h1").first().isVisible());
  assert.equal(await page.locator("html[data-redesign]").count(), 0);
  assert(await page.locator("nav a").first().isVisible());
});

test("11.06 original preference survives navigation and cannot reactivate an expired theme", async t => {
  const page = await openSite(t, html);
  await page.getByRole("button", { name: "View original" }).click();
  await page.reload();
  assert.equal(await page.locator("#redesign-css").getAttribute("media"), "not all");
  await page.clock.setFixedTime(new Date(entry.expiresAt));
  await page.reload();
  assert.equal(await page.locator("html[data-redesign-available]").count(), 0);
  assert.equal(await page.locator("redesign-bar").isVisible(), false);
  assert.equal(await page.locator("#redesign-css").getAttribute("media"), "not all");
});

test("11.21 an uninterrupted tab reverts after exactly one day", async t => {
  const page = await openSite(t, html, { now: entry.publishedAt });
  await page.clock.pauseAt(new Date(Date.parse(entry.publishedAt) + 60_000));
  await page.clock.fastForward(86_339_999);
  assert.equal(await page.locator("#redesign-css").getAttribute("media"), "all");
  await page.clock.fastForward(1);
  assert.equal(await page.locator("#redesign-css").getAttribute("media"), "not all");
  assert.equal(await page.locator("html[data-redesign]").count(), 0);
});

test("11.22 the following IST day's publication replaces a still-valid design", async t => {
  const next = { ...entry, name: "Dev", id: "2026-12-30-01",
    publishedAt: "2026-12-29T18:31:00Z", expiresAt: "2026-12-30T18:31:00Z" };
  const [replacement] = buildSite([entry, next]);
  const now = "2026-12-29T18:32:00Z";
  const page = await openSite(t, html, { now });
  assert.equal(await page.locator("html[data-redesign]").getAttribute("data-redesign-id"), entry.id);
  await page.route("https://blog.test/", route => route.fulfill({ contentType: "text/html", body: replacement }));
  await page.reload();
  assert.equal(await page.locator("html[data-redesign]").getAttribute("data-redesign-id"), next.id);
  assert.equal(await page.locator("#redesign-css").getAttribute("href"), "/css/redesign.css?v=" + next.id);
  assert.equal(await page.locator("redesign-bar bdi").textContent(), next.name);
});

test("holiday art stays outside the reading column and disappears with the theme", async t => {
  const [post] = buildSite([{...entry, scene:"christmas"}]);
  const page = await openSite(t,post);
  await page.addStyleTag({content:readFileSync("public/css/margins.css","utf8")});
  const measure = () => page.evaluate(() => {
    const art=getComputedStyle(document.body,"::before");
    const main=document.querySelector("main").getBoundingClientRect();
    return {width:parseFloat(art.width),left:main.left,background:art.backgroundImage,pointer:art.pointerEvents};
  });
  const desktop=await measure();
  assert.ok(desktop.width>100 && desktop.width<desktop.left);
  assert.match(desktop.background,/evergreen.svg/);
  assert.equal(desktop.pointer,"none");
  await page.setViewportSize({width:390,height:844});
  assert.equal((await measure()).width,0);
  await page.evaluate(()=>document.dispatchEvent(new Event("redesign-toggle")));
  assert.equal((await measure()).background,"none");
});

test("the current guest's drawings are scoped to empty gutters and disappear in original mode",async t=>{
  const panel=["@fish 90 120 125 0 #fe00fe #ffcc00","none #111111 4 M10 12Q50 20 60 80","#ddddee none 0 M20 90L90 20L44 110Z"];
  const [drawing]=buildSite([{...entry,scene:"drawn",art:[panel,panel.slice().reverse()]}]);
  const page=await openSite(t,drawing);
  await page.addStyleTag({content:readFileSync("public/css/margins.css","utf8")});
  const layers=()=>page.evaluate(()=>["::before","::after"].map(side=>getComputedStyle(document.body,side).backgroundImage));
  const [left,right]=await layers();
  assert.match(left,/data:image\/svg\+xml;base64/);
  assert.notEqual(left,right);
  await page.setViewportSize({ width:390,height:844 });
  const detail=()=>page.evaluate(()=>getComputedStyle(document.querySelector(".lead"),"::before").backgroundImage);
  assert.match(await detail(),/data:image\/svg\+xml;base64/);
  await page.evaluate(()=>document.dispatchEvent(new Event("redesign-toggle")));
  assert.deepEqual(await layers(),["none","none"]);
  assert.equal(await detail(),"none");
});

test("homepage opens the public studio directly without the legacy daily slot or code form", async t => {
  const page = await openSite(t, html, {javaScriptEnabled:false});
  const link = page.getByRole("link", {name:"Redesign this site"});
  assert.equal(await link.getAttribute("href"),"https://redesign.kramkarthik.com/demo#host");
  assert.ok(await link.isVisible());
  assert.doesNotMatch(html,/redesign-chat|Have a code|One redesign goes live/);
});
