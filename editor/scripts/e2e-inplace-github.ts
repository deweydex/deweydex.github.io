// ?edit on a published page, against a pretend GitHub: the path the GitHub copy of the site uses.
// Runs against the built site in public/ at phone width. Build the site first: python3 tools/build.py
import { chromium } from "playwright";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const REPO = new URL("../../", import.meta.url).pathname;
const files = new Map<string, Buffer>();
(function walk(d: string) { for (const n of readdirSync(join(REPO, d))) { const p = d + "/" + n; statSync(join(REPO, p)).isDirectory() ? walk(p) : files.set(p, readFileSync(join(REPO, p))); } })("content");
// Git names a file by the SHA-1 of "blob <length>\0" and its bytes; the editor compares uploads with these.
const sha = (b: Buffer) => createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex");
const blobs = new Map<string, Buffer>();
const commits: { message: string; paths: string[] }[] = [];
let head = "c1";

const CFG = { host: "github", repo: "deweydex/deweydex.github.io", branch: "main", gitlab: "", projectId: 0, clientId: "", roots: ["content"], contentRoot: "content", siteBase: "https://deweydex.github.io/" };
const server = Bun.serve({ port: 0, fetch: (r) => { let u = decodeURIComponent(new URL(r.url).pathname); if (u.endsWith("edit.json")) return Response.json(CFG); if (u.endsWith("/")) u += "index.html"; const f = join(REPO, "public", u); return existsSync(f) && statSync(f).isFile() ? new Response(Bun.file(f)) : new Response("", { status: 404 }); } });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome" });
const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
await ctx.addInitScript(() => { if (!localStorage.getItem("skip")) localStorage.setItem("github_token", "good-token"); });
const page = await ctx.newPage();
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route("https://api.github.com/**", async (route) => {
  const req = route.request(); const url = new URL(req.url()); const p = url.pathname.replace("/repos/deweydex/deweydex.github.io", "");
  const json = (b: any, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(b) });
  if (req.headers()["authorization"] !== "Bearer good-token") return json({ message: "Bad credentials" }, 401);
  if (url.pathname === "/user") return json({ login: "deweydex" });
  if (p === "/git/ref/heads/main") return json({ object: { sha: head } });
  if (p.startsWith("/git/commits/") && req.method() === "GET") return json({ tree: { sha: "t-" + head } });
  if (p.startsWith("/git/trees/")) return json({ tree: [...files].map(([path, b]) => ({ path, type: "blob", sha: sha(b), size: b.length })) });
  if (p.startsWith("/contents/")) { const b = files.get(decodeURIComponent(p.replace("/contents/", "").split("?")[0])); return b ? json({ content: b.toString("base64"), encoding: "base64", sha: sha(b) }) : json({}, 404); }
  if (p === "/git/blobs") { const b = Buffer.from(JSON.parse(req.postData()!).content, "base64"); blobs.set(sha(b), b); return json({ sha: sha(b) }, 201); }
  if (p === "/git/trees" && req.method() === "POST") {
    const { tree } = JSON.parse(req.postData()!); const paths: string[] = [];
    for (const e of tree) { if (e.sha === null) files.delete(e.path); else files.set(e.path, blobs.get(e.sha)!); paths.push(e.path); }
    commits.push({ message: "", paths }); return json({ sha: "t2" }, 201);
  }
  if (p === "/git/commits" && req.method() === "POST") { commits.at(-1)!.message = JSON.parse(req.postData()!).message; return json({ sha: "c2abcdef", html_url: "https://github.com/x" }, 201); }
  if (p === "/git/refs/heads/main") { head = "c2"; return json({}); }
  return json({}, 404);
});
// the dialog reads which pages use each file from the built site
await page.route("https://deweydex.github.io/files.json", (route) => route.fulfill({ path: join(REPO, "public/files.json"), headers: { "access-control-allow-origin": "*" } }));
const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const base = `http://localhost:${server.port}/`;

await page.goto(base + "ai-literacy/?edit");
await page.locator(".inplace-editor .ProseMirror").waitFor();
ok(page.url().includes("/ai-literacy/"), "stays on the page's own address");
ok((await page.locator(".inplace-editor .ProseMirror").innerText()).includes("Workshops without code"), "the editor holds the page's source from GitHub");
await page.locator(".inplace-editor .ProseMirror h3").first().click();
await page.keyboard.type("X");
await page.getByRole("button", { name: "Save", exact: true }).first().click();
await page.locator(".modal input").fill("in place on GitHub");
await page.locator(".modal").getByRole("button", { name: "Save" }).click();
await page.getByText("Saved as commit").waitFor();
const last = commits.at(-1)!;
ok(last.paths.length === 1 && last.paths[0] === "content/pages/ai-literacy.md", "one commit with the page's file: " + last.paths.join(", "));
ok(files.get("content/pages/ai-literacy.md")!.toString().includes("X"), "the change is in the repository");
ok(last.message === "in place on GitHub", "the commit carries the message");

// a class page sits inside teaching/, and saving it must write that file and no other
if (existsSync(join(REPO, "public/teaching/web-development-l6/index.html"))) {
  await page.goto(base + "teaching/web-development-l6/?edit");
  await page.locator(".inplace-editor .ProseMirror").waitFor();
  ok((await page.locator(".inplace-bar strong").innerText()).includes("web-development-l6.md"), "a page inside teaching/ opens its own file");
  await page.locator(".inplace-editor .ProseMirror h2").first().click();
  await page.keyboard.type(" (updated)");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await page.locator(".modal input").fill("this week");
  await page.locator(".modal").getByRole("button", { name: "Save" }).click();
  await page.getByText("Saved as commit").waitFor();
  ok(commits.at(-1)!.paths.join() === "content/pages/teaching/web-development-l6.md", "saving a class page commits its file: " + commits.at(-1)!.paths.join());
  ok(files.get("content/pages/teaching/web-development-l6.md")!.toString().includes("(updated)"), "the class page change is in the repository");
}

// Adding files: the dialog shows what the site has, links a file it already has rather than
// uploading a copy, and asks whether a file with a name it knows is a new version.
if (existsSync(join(REPO, "public/files.json"))) {
  await page.goto(base + "maths-worksheets/?edit");
  await page.locator(".inplace-editor .ProseMirror").waitFor();
  await page.locator(".inplace-editor .ProseMirror p").first().click();
  await page.getByRole("button", { name: "Add a file" }).click();
  await page.locator(".fd-drop").waitFor();
  ok(((await page.locator(".fd-group h4").first().textContent()) ?? "").startsWith("On this page"), "the files this page links come first");
  ok((await page.locator(".fd-group").first().locator(".fd-meta").first().innerText()).includes("on this page"), "each says where it is used");
  await page.locator(".fd-group h4", { hasText: "AI literacy" }).waitFor();
  ok(true, "files are grouped under the pages that keep them");
  await page.screenshot({ path: "/tmp/rt/fd-choose.png" });

  const same = files.get("content/downloads/ai-literacy/the-grownups-must-be-crazy.html")!;
  await page.setInputFiles(".modal input[type=file]", { name: "grownups-copy.html", mimeType: "text/html", buffer: same });
  await page.getByText("This exact file is already on the site").waitFor();
  ok((await page.locator(".fd-dup").innerText()).includes("AI literacy"), "an identical upload is caught, and the page using it named");
  await page.screenshot({ path: "/tmp/rt/fd-duplicate.png" });
  await page.getByRole("button", { name: "Link to the one on the site" }).click();
  await page.getByRole("button", { name: "Add to the page" }).click();
  await page.locator(".modal").waitFor({ state: "detached" });

  await page.getByRole("button", { name: "Add a file" }).click();
  await page.setInputFiles(".modal input[type=file]", { name: "01_fractions_standard.tex", mimeType: "text/plain", buffer: Buffer.from("\\documentclass{article} a new version") });
  await page.getByText("is already on the site.", { exact: false }).waitFor();
  await page.getByRole("button", { name: "Add to the page" }).click();
  ok((await page.locator(".modal").count()) === 1 && (await page.locator(".fd-opts.ask").count()) === 1, "a known name is not uploaded until you say whether it is a new version");
  await page.screenshot({ path: "/tmp/rt/fd-version.png" });
  await page.getByText("Yes: replace it").click();
  await page.getByRole("button", { name: "Add to the page" }).click();
  await page.locator(".modal").waitFor({ state: "detached" });

  await page.getByRole("button", { name: "Add a file" }).click();
  await page.fill(".modal input[type=search]", "break-and-make");
  await page.locator(".modal .frow").first().click();
  ok((await page.locator(".fd-card").innerText()).includes("Nothing is uploaded or copied"), "choosing a file from the list links it where it is");
  await page.getByRole("button", { name: "Add to the page" }).click();
  await page.locator(".modal").waitFor({ state: "detached" });

  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await page.locator(".modal input").fill("files");
  await page.locator(".modal").getByRole("button", { name: "Save" }).click();
  await page.getByText("Saved as commit").waitFor();
  const fc = commits.at(-1)!, md = files.get("content/pages/maths-worksheets.md")!.toString();
  ok(fc.paths.slice().sort().join() === "content/downloads/maths/01_fractions_standard.tex,content/pages/maths-worksheets.md", "the commit holds the page and the new version, nothing else: " + fc.paths.join(", "));
  ok(md.includes('path="downloads/ai-literacy/the-grownups-must-be-crazy.html"'), "the page links the file already there, not a copy");
  ok(![...files.keys()].some((k) => k.includes("grownups-copy")), "no copy was uploaded");
  ok(files.get("content/downloads/maths/01_fractions_standard.tex")!.toString().includes("a new version"), "the new version is written over the old one");
  ok(/path="downloads\/projects\/break-and-make[^"]*"/.test(md), "the file chosen from the list is linked where it is");
}

await page.goto(base + "?edit#about");
await page.locator(".inplace-editor .ProseMirror").waitFor();
ok((await page.locator(".inplace-bar strong").innerText()).includes("index.md"), "the front page opens as one file");

await page.evaluate(() => { localStorage.setItem("skip", "1"); localStorage.removeItem("github_token"); });
await page.goto(base + "maths-worksheets/?edit");
await page.waitForURL(/\/edit\/\?src=content%2Fpages%2Fmaths-worksheets.md&return=/);
await page.getByText("fine-grained token", { exact: false }).first().waitFor();
ok(true, "without a token, ?edit goes to the token screen with a way back");
ok(errors.length === 0, "no page errors " + errors.join("; "));
await browser.close(); server.stop();
