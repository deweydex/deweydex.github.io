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
const ctx = await browser.newContext({ viewport: process.env.WIDE ? { width: 1440, height: 900 } : { width: 390, height: 800 } });
await ctx.addInitScript(() => { if (!localStorage.getItem("skip")) localStorage.setItem("github_token", "good-token"); });
const page = await ctx.newPage();
const errors: string[] = [];
page.on("pageerror", (e) => { errors.push(e.message); if (process.env.SHOW_ERRORS) console.log("PAGE ERROR", e.message); });
if (process.env.SHOW_ERRORS) page.on("console", (m) => m.type() === "error" && console.log("CONSOLE", m.text()));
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
    for (const e of tree) { if (e.sha === null) files.delete(e.path); else files.set(e.path, blobs.get(e.sha) ?? [...files.values()].find((b) => sha(b) === e.sha)!); paths.push(e.path); }
    commits.push({ message: "", paths }); return json({ sha: "t2" }, 201);
  }
  if (p === "/git/commits" && req.method() === "POST") { commits.at(-1)!.message = JSON.parse(req.postData()!).message; return json({ sha: "c2abcdef", html_url: "https://github.com/x" }, 201); }
  if (p === "/git/refs/heads/main") { head = "c2"; return json({}); }
  return json({}, 404);
});
// the dialog reads which pages use each file from the built site
await page.route("https://deweydex.github.io/**", (route) => { const f = join(REPO, "public", decodeURIComponent(new URL(route.request().url()).pathname)); return existsSync(f) && statSync(f).isFile() ? route.fulfill({ path: f, headers: { "access-control-allow-origin": "*" } }) : route.fulfill({ status: 404, body: "" }); });
const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const base = `http://localhost:${server.port}/`;

await page.goto(base + "ai-literacy/?edit");
await page.locator(".inplace-editor .ProseMirror").waitFor();
ok(page.url().includes("/ai-literacy/"), "stays on the page's own address");
ok((await page.locator(".inplace-editor .ProseMirror").innerText()).includes("Workshops Without Code"), "the editor holds the page's source from GitHub");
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
  ok((await page.locator(".fd-dup").innerText()).includes("AI Literacy"), "an identical upload is caught, and the page using it named");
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

  // the same words in different bytes: not a copy, but listed as similar, and replacing keeps the old address
  const brief = Buffer.concat([files.get("content/downloads/teaching/research-and-study-skills/breaking-down-a-brief.docx")!, Buffer.from("different bytes")]);
  await page.getByRole("button", { name: "Add a file" }).click();
  await page.setInputFiles(".modal input[type=file]", { name: "brief-for-week-2.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: brief });
  await page.locator(".fd-sim").first().waitFor({ timeout: 15000 });
  ok((await page.locator(".fd-dup").count()) === 0, "a file with the same words but other bytes is not called a copy");
  const simText = await page.locator(".fd-sim").first().innerText();
  ok(/breaking.down.a.brief/.test(simText) && simText.includes("the same text"), "it is listed as similar, with the reason: " + simText.split("\n").slice(0, 2).join(" "));
  await page.screenshot({ path: "/tmp/rt/fd-similar.png" });
  const similarPath = "content/downloads/teaching/research-and-study-skills/" + (simText.match(/breaking[-_]down[-_]a[-_]brief[^\s]*\.docx/)![0]);
  await page.locator(".fd-sim").first().getByRole("button", { name: "Replace it" }).click();
  await page.getByText("This will replace", { exact: false }).waitFor();
  await page.getByRole("button", { name: "Add to the page" }).click();
  await page.locator(".modal").waitFor({ state: "detached" });

  // a file dropped on the page goes in where it lands, after the dialog and its checks
  const firstP = page.locator(".inplace-editor .ProseMirror > p").first();
  const firstText = (await firstP.innerText()).slice(0, 25);
  const pb = (await firstP.boundingBox())!;
  const dt = await page.evaluateHandle(() => { const d = new DataTransfer(); d.items.add(new File(["notes dropped on the page"], "dropped-notes.txt", { type: "text/plain" })); return d; });
  await firstP.dispatchEvent("dragover", { dataTransfer: dt, clientX: pb.x + 20, clientY: pb.y + pb.height - 3 });
  ok(await page.locator(".site-drop-line").isVisible(), "a line shows where a dragged file will go");
  await firstP.dispatchEvent("drop", { dataTransfer: dt, clientX: pb.x + 20, clientY: pb.y + pb.height - 3 });
  await page.locator(".modal .fd-card", { hasText: "dropped-notes.txt" }).waitFor();
  ok(true, "dropping a file opens the dialog with that file");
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
  ok(fc.paths.slice().sort().join() === ["content/downloads/maths-worksheets/dropped-notes.txt", "content/downloads/maths/01_fractions_standard.tex", similarPath, "content/pages/maths-worksheets.md"].sort().join(), "the commit holds the page, the new versions and the dropped file, nothing else: " + fc.paths.join(", "));
  ok(files.get(similarPath)!.equals(brief) && md.includes(`path="${similarPath.replace("content/", "")}"`), "replacing a similar file writes over it and the page links it at its old address");
  const dropAt = md.indexOf('path="downloads/maths-worksheets/dropped-notes.txt"'), before = md.slice(0, dropAt).trimEnd().split("\n").filter((l) => l.trim()).slice(-2).join("\n");
  ok(dropAt > 0 && before.includes(firstText), "the dropped file sits right after the paragraph it was dropped on");
  ok(md.includes('path="downloads/ai-literacy/the-grownups-must-be-crazy.html"'), "the page links the file already there, not a copy");
  ok(![...files.keys()].some((k) => k.includes("grownups-copy")), "no copy was uploaded");
  ok(files.get("content/downloads/maths/01_fractions_standard.tex")!.toString().includes("a new version"), "the new version is written over the old one");
  ok(/path="downloads\/projects\/break-and-make[^"]*"/.test(md), "the file chosen from the list is linked where it is");
}

// The Files panel: rename, move by dragging, delete, and drag a file into the page. Each saves at
// once and rewrites the links on every page, including the one open in the editor.
if (existsSync(join(REPO, "public/files.json"))) {
  await page.goto(base + "ai-literacy/?edit");
  await page.locator(".inplace-editor .ProseMirror").waitFor();
  await page.getByRole("button", { name: "Files", exact: true }).click();
  await page.locator(".fp:not([hidden]) .fp-file").first().waitFor();
  ok(true, "the Files button opens the panel, with this page's folder open");
  await page.screenshot({ path: "/tmp/rt/fp-panel.png" });

  await page.getByRole("button", { name: "Actions for the-grownups-must-be-crazy.html" }).click();
  await page.locator(".fp-acts:not([hidden])").getByRole("button", { name: "Rename" }).click();
  await page.locator(".fp-acts input").fill("grownups-talk");
  await page.locator(".fp-acts input").press("Enter");
  await page.locator(".modal", { hasText: "Rename the-grownups-must-be-crazy.html to grownups-talk.html?" }).waitFor();
  ok((await page.locator(".modal").innerText()).includes("2 pages link it"), "renaming says how many pages link the file");
  await page.screenshot({ path: "/tmp/rt/fp-rename.png" });
  await page.getByRole("button", { name: "Rename and save" }).click();
  await page.locator(".fp-msg", { hasText: "Renamed" }).waitFor();
  const rc = commits.at(-1)!;
  ok(files.has("content/downloads/ai-literacy/grownups-talk.html") && !files.has("content/downloads/ai-literacy/the-grownups-must-be-crazy.html"), "the file is renamed in the repository");
  ok(["content/pages/ai-literacy.md", "content/pages/maths-worksheets.md"].every((p) => rc.paths.includes(p) && files.get(p)!.toString().includes("downloads/ai-literacy/grownups-talk.html") && !files.get(p)!.toString().includes("the-grownups-must-be-crazy")), "both pages that linked it now link the new name, in the same commit");
  ok((await page.locator(".inplace-bar .status").innerText()) === "No changes yet", "the page open in the editor took the new link without unsaved changes");

  // drag a file onto another folder to move it
  const mv = await page.evaluateHandle(() => { const d = new DataTransfer(); d.setData("application/x-site-file", "downloads/ai-literacy/literacy-starts-with-me.html"); return d; });
  await page.locator('.fp-folder[data-dir="downloads/maths/"] .fp-fhead').dispatchEvent("drop", { dataTransfer: mv });
  await page.locator(".modal", { hasText: "Move literacy-starts-with-me.html" }).waitFor();
  await page.getByRole("button", { name: "Move and save" }).click();
  await page.locator(".fp-msg", { hasText: "Moved" }).waitFor();
  ok(files.has("content/downloads/maths/literacy-starts-with-me.html") && files.get("content/pages/ai-literacy.md")!.toString().includes("downloads/maths/literacy-starts-with-me.html"), "dragging a file onto a folder moves it and fixes the page's link");

  // a file in a worksheet list cannot be deleted by itself; a file card can
  await page.fill(".fp input[type=search]", "01_fractions_standard");
  await page.getByRole("button", { name: "Actions for 01_fractions_standard.pdf" }).click();
  await page.locator(".fp-acts:not([hidden])").getByRole("button", { name: "Delete" }).click();
  await page.locator(".fp-msg", { hasText: "is still used on" }).waitFor();
  ok(files.has("content/downloads/maths/01_fractions_standard.pdf"), "a file still used in a worksheet list is not deleted");
  await page.fill(".fp input[type=search]", "dropped-notes");
  await page.getByRole("button", { name: "Actions for dropped-notes.txt" }).click();
  await page.locator(".fp-acts:not([hidden])").getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete and save" }).click();
  await page.locator(".fp-msg", { hasText: "Deleted" }).waitFor();
  ok(!files.has("content/downloads/maths-worksheets/dropped-notes.txt") && !files.get("content/pages/maths-worksheets.md")!.toString().includes("dropped-notes"), "deleting a file takes its card off the page that showed it");

  // drag a file from the panel into the page: it is linked where it lands, without a dialog
  const cards = await page.locator(".inplace-editor .site-file").count();
  const lk = await page.evaluateHandle(() => { const d = new DataTransfer(); d.setData("application/x-site-file", "downloads/maths/01b_fractions_wild.pdf"); return d; });
  const tp = page.locator(".inplace-editor .ProseMirror > p").first(), tb = (await tp.boundingBox())!;
  await tp.dispatchEvent("drop", { dataTransfer: lk, clientX: tb.x + 20, clientY: tb.y + tb.height - 3 });
  ok((await page.locator(".inplace-editor .site-file").count()) === cards + 1 && (await page.locator(".modal").count()) === 0, "a file dragged from the panel into the page is linked there");
  await page.locator(".fp-x").click();
  const before = commits.length;
  await page.locator(".inplace-bar").getByRole("button", { name: "Save", exact: true }).click();
  await page.locator(".modal input").fill("after renaming");
  await page.locator(".modal").getByRole("button", { name: "Save" }).click();
  await page.locator(".inplace-bar").getByText("Saved as commit").waitFor();
  ok(commits.length === before + 1 && files.get("content/pages/ai-literacy.md")!.toString().includes("01b_fractions_wild.pdf") && files.get("content/pages/ai-literacy.md")!.toString().includes("downloads/ai-literacy/grownups-talk.html"), "the page saves after a rename without a conflict, and keeps the new link");
}

// Pictures: one already in a page shows; a dropped picture is shown with its description and
// caption, and can be made narrower; a resized copy of a picture already there is recognised by
// how it looks.
{
  await page.goto(base + "teaching/compsci-and-ml-l5/?edit");
  await page.locator(".inplace-editor .site-picture img").first().waitFor({ state: "attached" });
  await page.waitForFunction(() => { const i = document.querySelector(".inplace-editor .site-picture img") as HTMLImageElement | null; return !!i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 });
  ok(true, "a picture already in the page shows in the editor");
  ok((await page.locator(".inplace-editor .site-picture img").first().getAttribute("alt")) === "DCU year 1 and 2", "with its description as its alt text");

  const target = page.locator(".inplace-editor .ProseMirror > p").first(), tb = (await target.boundingBox())!;
  const firstWords = (await target.innerText()).slice(0, 25);
  const png = await page.evaluateHandle(async () => {
    const c = document.createElement("canvas"); c.width = 320; c.height = 200; const g = c.getContext("2d")!;
    g.fillStyle = "#2a6"; g.fillRect(0, 0, 320, 200); g.fillStyle = "#fff"; g.fillRect(40, 40, 120, 80);
    const b: Blob = await new Promise((r) => c.toBlob((x) => r(x!), "image/png"));
    const d = new DataTransfer(); d.items.add(new File([b], "whiteboard-timeline.png", { type: "image/png" })); return d;
  });
  await target.dispatchEvent("drop", { dataTransfer: png, clientX: tb.x + 20, clientY: tb.y + tb.height - 3 });
  await page.locator(".modal .fd-card", { hasText: "whiteboard-timeline.png" }).waitFor();
  ok(await page.locator(".modal input[name=fd-as][value=picture]").isChecked(), "a dropped picture goes in as a picture unless a download card is chosen");
  ok((await page.locator(".modal").innerText()).includes("Description, for people who cannot see it"), "the dialog asks for a description");
  await page.screenshot({ path: "/tmp/rt/pic-dialog.png" });
  await page.locator(".modal input[type=text]").nth(0).fill("A timeline of the web drawn on the whiteboard");
  await page.locator(".modal input[type=text]").nth(1).fill("Week 3, halfway through");
  await page.getByRole("button", { name: "Add the picture" }).click();
  await page.locator(".modal").waitFor({ state: "detached" });
  const added = page.locator(".inplace-editor .site-picture", { has: page.locator('img[alt="A timeline of the web drawn on the whiteboard"]') });
  ok((await added.count()) === 1, "the picture appears in the page");
  ok((await added.locator(".site-picture-caption").inputValue()) === "Week 3, halfway through", "with its caption under it");
  await added.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/tmp/rt/pic-block.png" });

  // the handle on its right edge sets the width; a double click goes back to the picture's own size
  const shot = added.locator(".site-picture-frame img"), handle = added.locator(".site-picture-handle");
  const w0 = (await shot.boundingBox())!.width;
  await added.hover();
  const hb = (await handle.boundingBox())!;
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + hb.width / 2 - 30, hb.y + hb.height / 2, { steps: 4 });
  await page.mouse.move(hb.x + hb.width / 2 - 60, hb.y + hb.height / 2, { steps: 4 });
  const during = await added.locator(".site-picture-size").innerText();
  await page.screenshot({ path: "/tmp/rt/pic-resize.png" });
  await page.mouse.up();
  const w1 = (await shot.boundingBox())!.width;
  ok(Math.round(w0) === 320 && Math.round(w1) === 200 && during === "200 px", `dragging the handle makes the picture narrower, and says how wide it is: ${Math.round(w0)} to ${Math.round(w1)}, "${during}"`);
  await added.getByRole("button", { name: "Description" }).click();
  ok((await added.locator(".site-fields input").nth(1).inputValue()) === "200", "the width shows in the Width field");
  await added.locator(".site-fields input").nth(1).fill("2OO");
  ok((await added.locator(".site-fields input.bad").count()) === 1 && Math.round((await shot.boundingBox())!.width) === 200, "a width that is not a number is marked and changes nothing");
  await added.locator(".site-fields input").nth(1).fill("");
  ok(Math.round((await shot.boundingBox())!.width) === 320, "an empty width puts the picture back at its own size");
  await added.locator(".site-fields input").nth(1).fill("240 px");
  ok(Math.round((await shot.boundingBox())!.width) === 240, "a width can be typed, with or without px");
  await added.getByRole("button", { name: "Done" }).click();
  await added.hover();
  await handle.dblclick();
  ok(Math.round((await shot.boundingBox())!.width) === 320, "a double click on the handle goes back to the picture's own size");
  const hb2 = (await handle.boundingBox())!;
  await page.mouse.move(hb2.x + hb2.width / 2, hb2.y + hb2.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb2.x + hb2.width / 2 - 60, hb2.y + hb2.height / 2, { steps: 6 });
  await page.mouse.up();

  // a smaller JPEG of the DCU picture, under another name: neither its bytes nor its name match
  const copy = await page.evaluateHandle(async () => {
    const img = new Image(); img.crossOrigin = "anonymous"; img.src = "https://deweydex.github.io/downloads/teaching/compsci-and-ml-l5/dcu-year-1-and-2.png"; await img.decode();
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth / 2); c.height = Math.round(img.naturalHeight / 2);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const b: Blob = await new Promise((r) => c.toBlob((x) => r(x!), "image/jpeg", 0.8));
    const d = new DataTransfer(); d.items.add(new File([b], "college-pathways.jpg", { type: "image/jpeg" })); return d;
  });
  await target.dispatchEvent("drop", { dataTransfer: copy, clientX: tb.x + 20, clientY: tb.y + tb.height - 3 });
  const sim = page.locator(".modal .fd-sim", { hasText: "dcu-year-1-and-2.png" });
  await sim.waitFor({ timeout: 15000 });
  ok((await sim.innerText()).includes("looks like the same picture"), "a resized copy is recognised by how it looks: " + (await sim.innerText()).split("\n").slice(0, 2).join(" "));
  await page.screenshot({ path: "/tmp/rt/pic-similar.png" });
  await sim.getByRole("button", { name: "Link this instead" }).click();
  await page.getByRole("button", { name: "Add the picture" }).click();
  await page.locator(".modal").waitFor({ state: "detached" });

  await page.getByRole("button", { name: "Files", exact: true }).click();
  await page.locator(".fp:not([hidden]) .fp-file", { hasText: "dcu-year-1-and-2.png" }).locator(".thumb img").waitFor();
  ok(true, "the Files panel shows pictures as small pictures");
  await page.locator(".fp-x").click();

  const before = commits.length;
  await page.locator(".inplace-bar").getByRole("button", { name: "Save", exact: true }).click();
  await page.locator(".modal input").fill("pictures");
  await page.locator(".modal").getByRole("button", { name: "Save" }).click();
  await page.locator(".inplace-bar").getByText("Saved as commit").waitFor();
  const pc = commits.at(-1)!, md2 = files.get("content/pages/teaching/compsci-and-ml-l5.md")!.toString();
  ok(commits.length === before + 1 && pc.paths.slice().sort().join() === "content/downloads/teaching/compsci-and-ml-l5/whiteboard-timeline.png,content/pages/teaching/compsci-and-ml-l5.md", "the commit holds the page and the new picture, not the copy: " + pc.paths.join(", "));
  ok(md2.includes('![A timeline of the web drawn on the whiteboard|200](downloads/teaching/compsci-and-ml-l5/whiteboard-timeline.png "Week 3, halfway through")'), "the page keeps the picture as plain Markdown, with its description, width and caption");
  ok(md2.includes("![DCU year 1 and 2](downloads/teaching/compsci-and-ml-l5/dcu-year-1-and-2.png)"), "a picture that was not resized is saved as it was");
  const at = md2.indexOf("whiteboard-timeline.png"), from = md2.indexOf(firstWords);
  ok(from >= 0 && from < at && !md2.slice(from, at).includes("\n#"), "the picture sits after the paragraph it was dropped on");
  ok((md2.match(/dcu-year-1-and-2\.png/g) ?? []).length === 2, "the copy was linked to the picture already on the site");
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
