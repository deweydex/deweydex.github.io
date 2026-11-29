// Touch, iPhone user agent, dark mode: tap the title and the first paragraph, type, and see the page's file change.
import { chromium } from "playwright";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
const REPO = new URL("../../", import.meta.url).pathname;
const files = new Map<string, Buffer>();
(function walk(d: string) { for (const n of readdirSync(join(REPO, d))) { const p = d + "/" + n; statSync(join(REPO, p)).isDirectory() ? walk(p) : files.set(p, readFileSync(join(REPO, p))); } })("content");
const commits: any[] = [];
// These tests drive the GitLab side of the editor, so they serve a GitLab edit.json
// whatever the repository's own edit.json says (the GitHub copy of the site has a GitHub one).
const GITLAB_CFG = { gitlab: "https://gitlab.com", projectId: 88038632, branch: "main", clientId: "dffbc96b2f720c7580cf9a45392db5af9efea6123e393ed7e1c103b6b813316a", roots: ["content"], contentRoot: "content", siteBase: "https://deweydex.gitlab.io/jsaaron/" };
const server = Bun.serve({ port: 0, fetch: (r) => { if (new URL(r.url).pathname.endsWith("edit.json")) return Response.json(GITLAB_CFG); let u = decodeURIComponent(new URL(r.url).pathname); if (u.endsWith("/")) u += "index.html"; const f = join(REPO, "public", u); return existsSync(f) && statSync(f).isFile() ? new Response(Bun.file(f)) : new Response("", { status: 404 }); } });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome" });
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3, colorScheme: "dark", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
await ctx.addInitScript(() => localStorage.setItem("access_token", "fake"));
const page = await ctx.newPage();
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route("https://gitlab.com/api/v4/**", async (route) => {
  const req = route.request(); const url = new URL(req.url()); const path = decodeURIComponent(url.pathname.replace("/api/v4/projects/88038632", ""));
  const json = (b: any, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(b) });
  if (url.pathname.endsWith("/user")) return json({ username: "deweydex" });
  if (path.startsWith("/repository/tree")) { const n = +(url.searchParams.get("page") ?? 1); return json([...files.keys()].map((p) => ({ type: "blob", path: p })).slice((n - 1) * 100, n * 100)); }
  if (path.startsWith("/repository/files/")) { const b = files.get(path.replace("/repository/files/", "")); return b ? json({ content: b.toString("base64"), last_commit_id: "abc" }) : json({}, 404); }
  if (path.startsWith("/repository/commits") && req.method() === "POST") { const body = JSON.parse(req.postData()!); commits.push(body); return json({ short_id: "c0ffee", web_url: "x" }, 201); }
  return json({}, 404);
});
const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
page.on("dialog", (d) => d.accept());
const base = `http://localhost:${server.port}/`;
await page.goto(base + "?edit");
await page.locator(".inplace-editor .fm-title").waitFor();
await page.screenshot({ path: "/tmp/rt/phone-dark.png" });
ok(await page.locator(".fm-raw").isHidden(), "the YAML is hidden until asked for");
const t0 = await page.locator(".fm-title").inputValue();
ok(t0.length > 0, "title shown in place: " + t0);
await page.locator(".fm-title").tap();
ok(await page.evaluate(() => document.activeElement?.className === "fm-title"), "tapping the title puts the caret in it");
await page.keyboard.type(" Z");
await page.locator(".fm-summary").tap();
await page.keyboard.type(" Q");
const para = page.locator(".inplace-editor .ProseMirror p").first();
await para.tap();
ok(await page.evaluate(() => { const s = getSelection(); return !!s && s.rangeCount > 0 && !!document.activeElement?.closest(".ProseMirror"); }), "tapping a paragraph focuses the editor with a selection");
await page.keyboard.type("W");
const caret = await page.evaluate(() => getComputedStyle(document.querySelector(".inplace-editor .ProseMirror p")!).caretColor + " on " + getComputedStyle(document.body).backgroundColor);
ok(!/0, 0, 0, 0\)/.test(caret.split(" on ")[0]!), "the caret is not transparent: " + caret);
await page.waitForTimeout(800);
ok((await page.locator(".inplace-bar .status").innerText()).includes("Unsaved"), "status says Unsaved after editing: " + await page.locator(".inplace-bar .status").innerText());
await page.screenshot({ path: "/tmp/rt/phone-dark-editing.png" });
await page.getByRole("button", { name: "Save", exact: true }).first().tap();
await page.locator(".modal input").fill("phone");
await page.locator(".modal").getByRole("button", { name: "Save" }).tap();
await page.getByText("Saved as commit").waitFor();
const saved: string = commits.at(-1).actions[0].content;
console.log(saved.split("\n").slice(0, 6).join("\n"));
ok(/^---\n[\s\S]*title: .* Z/m.test(saved) && /summary: .* Q/.test(saved), "title and summary changes reach the front matter");
ok(saved.includes("W"), "the paragraph change is saved");
// the same editor holds About and Contact further down
const about = page.locator(".inplace-editor .ProseMirror h2", { hasText: "About" });
await about.scrollIntoViewIfNeeded();
await page.locator(".inplace-editor .ProseMirror h2", { hasText: "About" }).locator("xpath=following-sibling::p[1]").tap();
await page.keyboard.type("V");
await page.getByRole("button", { name: "Save", exact: true }).first().tap();
await page.locator(".modal input").fill("about");
await page.locator(".modal").getByRole("button", { name: "Save" }).tap();
await page.getByText("Saved as commit").waitFor();
const last = commits.at(-1).actions[0];
ok(last.file_path === "content/index.md" && /## About\n\n[^\n]*V/.test(last.content), "an edit under About is committed to index.md");
ok(errors.length === 0, "no page errors " + errors.join("; "));
page.on("dialog", (d) => d.accept());
await browser.close(); server.stop();
