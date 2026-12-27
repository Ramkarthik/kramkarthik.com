import assert from "node:assert/strict";
import {test,before,after} from "node:test";
import {readFileSync} from "node:fs";
import {chromium} from "playwright";
let browser;
before(async()=>{browser=await chromium.launch({chromiumSandbox:true})});
after(async()=>browser?.close());
async function open(t,setup){
 const page=await browser.newPage(); t.after(()=>page.close());page.setDefaultTimeout(1800);
 const markup=readFileSync("src/components/RedesignChat.astro","utf8");
 await page.route("**/*",route=>{
 const url=new URL(route.request().url());
 if(url.origin!=="https://blog.test")return route.abort();
 return url.pathname==="/"?route.fulfill({contentType:"text/html; charset=utf-8",body:markup}):route.fulfill({path:"public/redesign-chat.js",contentType:"text/javascript"});
 });
 await availabilityStub(page,{status:"available"});
 await setup?.(page);await page.goto("https://blog.test/");
 return page;
}
test("redesign launcher belongs on the homepage",async t=>{
 const page=await open(t);assert.ok(await page.getByRole("button",{name:"Redesign this site"}).isVisible());
 assert.match(readFileSync("src/pages/index.astro","utf8"),/<RedesignChat/);
});

async function expand(t,setup){const p=await open(t,setup);await p.locator("#launch").click();await p.waitForFunction(()=>!document.querySelector("redesign-chat").shadowRoot.getElementById("notice").textContent.startsWith("Checking today"));return p}
test("panel opens and closes",async t=>{const p=await expand(t); assert.ok(await p.getByRole("dialog").isVisible());await p.locator("#close").click();assert.ok(await p.locator("#panel").isHidden())});

test("matches the serif and monospace reading site",async t=>{const p=await expand(t);assert.match(await p.locator("h2").evaluate(e=>getComputedStyle(e).fontFamily),/Newsreader/)});

test("theme declarations cannot restyle the controls",async t=>{const p=await expand(t);await p.addStyleTag({content:"button, h2, redesign-chat {color:red!important;position:absolute!important;font-size:1px!important}"});assert.equal(await p.locator("redesign-chat").evaluate(e=>getComputedStyle(e).position),"fixed");assert.equal(await p.locator("h2").evaluate(e=>getComputedStyle(e).fontSize),"26px")});

test("form asks for a name, optional handle and prompt without native data submission",async t=>{const p=await expand(t);assert.ok(await p.getByLabel("Display name").isVisible());assert.equal(await p.locator("#handle").getAttribute("required"),null);assert.ok(await p.getByLabel("Design idea").isVisible());assert.equal(await p.locator("form [name]").count(),0)});

test("counter counts trimmed Unicode characters",async t=>{const p=await expand(t);await p.locator("#prompt").fill(" 🌿".trim().repeat(10));assert.equal(await p.locator("#count").innerText(),"10 / 500")});

test("discloses permanent publication",async t=>{const p=await expand(t);assert.ok(await p.getByText(/Git history permanently/).isVisible())});

test("code control starts collapsed",async t=>{const p=await expand(t);assert.equal(await p.locator("#override").evaluate(e=>e.open),false)});

test("access code stays masked and is cleared on collapse",async t=>{const p=await expand(t);await p.locator("summary").click();const field=p.locator("#code");assert.equal(await field.getAttribute("type"),"password");await field.fill("synthetic");await p.locator("summary").click();await p.waitForFunction(()=>!document.querySelector("redesign-chat").shadowRoot.querySelector("#code").value)});

test("code entry can be reached with keyboard",async t=>{const p=await expand(t);await p.locator("summary").press("Enter");assert.ok(await p.getByLabel("Access code").isVisible())});

test("submission clears code synchronously",async t=>{const p=await expand(t);await p.locator("summary").click();await p.locator("#code").fill("private");await p.locator("form").dispatchEvent("submit");assert.equal(await p.locator("#code").inputValue(),"")});

async function widgetStub(p){
 await p.addInitScript(()=>{window.turnstile={render:(_el,config)=>{window.widget=config;config.callback("token");return "id"},remove(){}}});
}
test("Turnstile expiry blocks submission and old challenges cannot revive the form",async t=>{
 const p=await expand(t,widgetStub);
 await p.waitForFunction(()=>window.widget);
 assert.equal(await p.evaluate(()=>window.widget.action),"redesign");
 assert.ok(await p.locator("#submit").isEnabled());
 await p.evaluate(()=>window.widget["expired-callback"]());
 assert.ok(await p.locator("#submit").isDisabled());
 await p.locator("#close").click();await p.evaluate(()=>window.widget.callback("old"));
 assert.ok(await p.locator("#submit").isDisabled());
});

test("opening moves focus and Escape restores the launcher",async t=>{
 const p=await expand(t);
 const focus=()=>p.locator("redesign-chat").evaluate(e=>e.shadowRoot.activeElement?.id);
 assert.equal(await focus(),"heading");await p.keyboard.press("Tab");assert.equal(await focus(),"close");
 await p.keyboard.press("Escape");assert.equal(await focus(),"launch");
});

test("panel fits narrow phones and reduced keyboard height",async t=>{
 const p=await expand(t);await p.setViewportSize({width:320,height:420});
 const box=await p.locator("#panel").boundingBox();assert.ok(box.x>=0&&box.x+box.width<=320&&box.height<=400);
 await p.locator("#prompt").focus();await p.keyboard.press("Escape");assert.ok(await p.locator("#launch").isVisible());
});

async function availabilityStub(page,state) {
 await page.route("**/api/availability",r=>r.fulfill({json:state,headers:{"access-control-allow-origin":"https://blog.test"}}));
}
test("availability is fetched only on open",async t=>{
 let count=0;const p=await open(t,page=>page.on("request",r=>{if(r.url().endsWith("/availability"))count++}));
 assert.equal(count,0);await Promise.all([p.waitForResponse("**/api/availability"),p.locator("#launch").click()]);assert.equal(count,1);
});

test("available state keeps code optional",async t=>{const p=await expand(t);assert.ok(await p.locator("form").isVisible());assert.ok(!await p.locator("#code").evaluate(e=>e.required))});

test("busy name is plain text and the form stays closed",async t=>{const p=await expand(t,page=>availabilityStub(page,{status:"busy",designerName:"<img>"}));assert.equal(await p.locator("#notice img").count(),0);assert.match(await p.locator("#notice").innerText(),/<img>/);assert.ok(await p.locator("#form").isHidden())});

test("used slot keeps a required code and safe gallery link",async t=>{const p=await expand(t,page=>availabilityStub(page,{status:"used",designId:"2026-12-27-01"}));assert.ok(await p.locator("#code").isVisible());assert.ok(await p.locator("#code").evaluate(e=>e.required));assert.match(await p.locator("#notice a").getAttribute("href"),/designs\/2026-12-27-01$/)});

test("daily and IP limits are distinct and cannot show the override",async t=>{for(const [status,text] of [["ip_limit","five"],["daily_limit","ten"]]){const p=await expand(t,page=>availabilityStub(page,{status}));assert.match(await p.locator("#notice").innerText(),new RegExp(text));assert.ok(await p.locator("summary").isHidden())}});

test("disabled or unreachable stays closed",async t=>{for(const setup of [p=>availabilityStub(p,{status:"disabled"}),p=>p.route("**/api/availability",r=>r.abort())]){const p=await expand(t,setup);assert.match(await p.locator("#notice").innerText(),/temporarily unavailable/);assert.ok(await p.locator("form").isHidden())}});

const mockId="j".repeat(32);
const cors={"access-control-allow-origin":"https://blog.test"};
async function send(t,setup=()=>{}) {
 const posts=[];
 const p=await expand(t,async page=>{
 await widgetStub(page);await setup(page);
 await page.route("**/api/redesigns",r=>{posts.push(r.request().postDataJSON());return r.fulfill({status:202,json:{jobId:mockId},headers:cors})});
 });
 await p.locator("#name").fill("Priya");await p.locator("#prompt").fill("A bright garden");
 await p.locator("summary").click();await p.locator("#code").fill("test-only");
 await p.locator("#submit").click();await p.locator("#form").waitFor({state:"hidden"});return {p,posts};
}
test("submits exactly once directly with the challenge and clears the override",async t=>{
 const {p,posts}=await send(t);assert.deepEqual(posts,[{name:"Priya",prompt:"A bright garden",turnstileToken:"token",secretCode:"test-only",xHandle:""}]);
 assert.equal(await p.locator("#code").inputValue(),"");
});

test("queued progress replaces the form",async t=>{const {p}=await send(t);assert.equal(await p.locator("#progress li").count(),8);assert.match(await p.locator("[aria-current]").innerText(),/Waiting to start/)});

function statusStub(stage,extra={}){return page=>page.route("**/api/jobs/*",r=>r.fulfill({json:{jobId:mockId,stage,...extra},headers:cors}))}
test("polls by opaque ID and marks the active step",async t=>{
 const {p}=await send(t,statusStub("reviewing"));await p.getByText("Reviewing screenshots",{exact:true}).waitFor();
 assert.match(await p.locator("[aria-current]").innerText(),/Reviewing/);
});

test("refresh restores only an opaque ID and does not resubmit",async t=>{
 const {p,posts}=await send(t,statusStub("moderating"));
 assert.deepEqual(await p.evaluate(()=>Object.values(sessionStorage)),[mockId]);
 await p.reload();await p.getByText("Checking your request",{exact:true}).waitFor();assert.equal(posts.length,1);
});

test("only validated rounds and fixed failure messages appear",async t=>{
 const {p}=await send(t,statusStub("verifying",{round:2}));await p.getByText(/Round 2 of 3/).waitFor();
 const {p:failed}=await send(t,statusStub("failed",{message:"leak"}));await failed.getByText(/complete this design safely/).waitFor();assert.doesNotMatch(await failed.locator("#panel").innerText(),/leak/);
});

test("temporary status outage retries only the read request",async t=>{
 let reads=0;
 const {p,posts}=await send(t,page=>page.route("**/api/jobs/*",r=>++reads===1?r.abort():r.fulfill({json:{jobId:mockId,stage:"saving"},headers:cors})));
 await p.getByText("Saving the design",{exact:true}).waitFor({timeout:5000});assert.equal(posts.length,1);assert.equal(reads,2);
});

test("result accepts an approved same-service preview only",async t=>{
 const {p}=await send(t,statusStub("saving",{screenshot:"/api/shots/safe/home-desktop.png"}));
 await p.waitForFunction(()=>document.querySelector("redesign-chat").shadowRoot.querySelector("#preview").src);
 assert.equal(await p.locator("#preview").getAttribute("src"),"https://redesign.kramkarthik.com/api/shots/safe/home-desktop.png");
 const {p:other}=await send(t,statusStub("saving",{screenshot:"https://other.test/image"}));
 assert.equal(await other.locator("#preview").getAttribute("src"),null);
});

test("result announces a confirmed publication",async t=>{
 const {p}=await send(t,statusStub("live",{designId:"abc"}));await p.getByText("Your design is live!").waitFor();
});

test("result links point to the blog and permanent entry",async t=>{
 const {p}=await send(t,statusStub("live",{designId:"abc"}));assert.equal(await p.getByText("Gallery entry").getAttribute("href"),"https://redesign.kramkarthik.com/designs/abc");
});

test("result shares the permalink without private fields",async t=>{
 const {p}=await send(t,statusStub("live",{designId:"abc"}));const href=await p.getByText("Share on X").getAttribute("href");assert.doesNotMatch(href,/Priya|test-only|token/);assert.equal(new URL(href).searchParams.get("url"),"https://redesign.kramkarthik.com/designs/abc");
});

test("result terminal states clear recovery and stop the timer",async t=>{
 let reads=0;
 const {p}=await send(t,page=>page.route("**/api/jobs/*",r=>{reads++;return r.fulfill({json:{stage:"cancelled",jobId:mockId},headers:cors})}));
 await p.getByText("This design was cancelled.").waitFor();
 assert.equal(await p.evaluate(()=>sessionStorage.length),0);
 await p.waitForTimeout(2200);assert.equal(reads,1);
});
