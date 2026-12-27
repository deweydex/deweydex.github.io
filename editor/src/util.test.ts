import { expect, test } from "bun:test";
import { deflateRawSync } from "node:zlib";
import { blobSha, dedupe, fmtSize, lineDiff, hashDistance, isPicture, joinSize, splitSize, nameLikeness, nameStem, relink, shingles, unlinkCards, slugOf, textLikeness, textOf } from "./util.ts";
test("slugOf", () => { expect(slugOf("content/pages/maths-worksheets.md")).toBe("maths-worksheets"); expect(slugOf("content/index.md")).toBe("home"); });
test("dedupe", () => { expect(dedupe("a/b.pdf", new Set(["a/b.pdf"]))).toBe("a/b-2.pdf"); expect(dedupe("a/b.pdf", new Set())).toBe("a/b.pdf"); });
test("diff", () => { const d = lineDiff("a\nb\nc", "a\nB\nc"); expect(d.filter((l) => l.kind !== " ").map((l) => l.kind + l.text)).toEqual(["-b", "+B"]); });
test("blobSha matches git", async () => { expect(await blobSha(new TextEncoder().encode("hello"))).toBe("b6fc4c620b67d95f953a5c1c1230aaab5db5a1b0"); });
test("fmtSize", () => { expect(fmtSize(500)).toBe("under 1 KB"); expect(fmtSize(31328)).toBe("31 KB"); expect(fmtSize(3 * 1048576)).toBe("3.0 MB"); expect(fmtSize(undefined)).toBe(""); });
test("nameStem drops copy, version and date marks", () => {
  expect(nameStem("downloads/x/Week_3_Slides (1).pdf")).toBe("week 3 slides");
  expect(nameStem("brief-v2-FINAL.docx")).toBe("brief");
  expect(nameStem("plan 2026-01-05.docx")).toBe("plan");
});
test("nameLikeness", () => {
  expect(nameLikeness("brief.docx", "brief_v3.docx")).toBe(1);
  expect(nameLikeness("news_media_brief_1.docx", "news_media_brief_2.docx")).toBeGreaterThan(0.9);
  expect(nameLikeness("fractions.pdf", "sql-practice.pdf")).toBeLessThan(0.4);
});
// A Word file is a zip; this builds one by hand with one deflated entry.
function zipOf(name: string, text: string): Uint8Array {
  const enc = new TextEncoder(), n = enc.encode(name), data = new Uint8Array(deflateRawSync(enc.encode(text)));
  const local = new Uint8Array(30 + n.length + data.length), lv = new DataView(local.buffer);
  lv.setUint32(0, 0x04034b50, true); lv.setUint16(8, 8, true); lv.setUint32(18, data.length, true); lv.setUint16(26, n.length, true); local.set(n, 30); local.set(data, 30 + n.length);
  const central = new Uint8Array(46 + n.length), cv = new DataView(central.buffer);
  cv.setUint32(0, 0x02014b50, true); cv.setUint16(10, 8, true); cv.setUint32(20, data.length, true); cv.setUint16(28, n.length, true); cv.setUint32(42, 0, true); central.set(n, 46);
  const end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, 1, true); ev.setUint16(10, 1, true); ev.setUint32(12, central.length, true); ev.setUint32(16, local.length, true);
  const all = new Uint8Array(local.length + central.length + end.length); all.set(local); all.set(central, local.length); all.set(end, local.length + central.length);
  return all;
}
test("textOf reads a Word file's words", async () => {
  const doc = zipOf("word/document.xml", "<w:document><w:p><w:r><w:t>Plan your week &amp; rest</w:t></w:r></w:p></w:document>");
  expect((await textOf(doc, "a.docx"))!.replace(/\s+/g, " ").trim()).toBe("Plan your week & rest");
  expect(await textOf(new Uint8Array([1, 2, 3]), "a.pdf")).toBe(null);
});
test("textLikeness", () => {
  const a = "the quick brown fox jumps over the lazy dog and then the dog sleeps all afternoon in the sun";
  expect(textLikeness(shingles(a), shingles(a))).toBe(1);
  expect(textLikeness(shingles(a), shingles(a + " while the fox runs off into the woods"))).toBeGreaterThan(0.6);
  expect(textLikeness(shingles(a), shingles("completely different words about databases and tables and queries and joins"))).toBe(0);
});
test("relink changes whole mentions only", () => {
  const md = '::file{title="A" path="downloads/a/x.pdf"}\n| t | downloads/a/x.pdf | downloads/a/x.pdf.tex |\n[see](downloads/a/x.pdf#p2) and downloads/a/x.pdfs';
  const r = relink(md, "downloads/a/x.pdf", "downloads/b/y.pdf");
  expect(r.n).toBe(3);
  expect(r.text).toBe('::file{title="A" path="downloads/b/y.pdf"}\n| t | downloads/b/y.pdf | downloads/a/x.pdf.tex |\n[see](downloads/b/y.pdf#p2) and downloads/a/x.pdfs');
});
test("unlinkCards removes file cards and counts other mentions", () => {
  const md = 'Intro\n\n::file{title="A" path="downloads/a/x.pdf"}\n\nMore\n';
  expect(unlinkCards(md, "downloads/a/x.pdf")).toEqual({ text: "Intro\n\nMore\n", cards: 1, left: 0 });
  expect(unlinkCards("Sheet | downloads/a/x.pdf | b.tex\n", "downloads/a/x.pdf").left).toBe(1);
});
test("relink takes links from the site root, not longer paths", () => {
  const r = relink("[a](/downloads/a/x.pdf) [b](old/downloads/a/x.pdf) [c](../downloads/a/x.pdf)", "downloads/a/x.pdf", "downloads/b/y.pdf");
  expect(r).toEqual({ text: "[a](/downloads/b/y.pdf) [b](old/downloads/a/x.pdf) [c](../downloads/a/x.pdf)", n: 1 });
});
test("unlinkCards takes pictures of the file off too, but not inline ones", () => {
  const md = 'Intro\n\n![A map](downloads/a/map.png "Where we meet")\n\nSee ![tiny](downloads/a/map.png) here.\n';
  const r = unlinkCards(md, "downloads/a/map.png");
  expect(r.cards).toBe(1);
  expect(r.left).toBe(1);
  expect(r.text).toBe("Intro\n\nSee ![tiny](downloads/a/map.png) here.\n");
});
test("isPicture and hashDistance", () => {
  expect(["a.PNG", "b.jpeg", "c.svg", "d.webp"].every(isPicture)).toBe(true);
  expect(isPicture("e.pdf")).toBe(false);
  expect(hashDistance(0b1011n, 0b0010n)).toBe(2);
});
test("splitSize reads a width written after the description, and nothing else", () => {
  expect(splitSize("A map of the campus|400")).toEqual({ alt: "A map of the campus", size: "400" });
  expect(splitSize("A map|400x300")).toEqual({ alt: "A map", size: "400x300" });
  expect(splitSize("|250")).toEqual({ alt: "", size: "250" });
  expect(splitSize("Results for 2024|2025 and after")).toEqual({ alt: "Results for 2024|2025 and after", size: "" });
  expect(splitSize("A map|0")).toEqual({ alt: "A map|0", size: "" });
  expect(splitSize("A map")).toEqual({ alt: "A map", size: "" });
  expect(joinSize("A map", "400")).toBe("A map|400");
  expect(joinSize("A map", "")).toBe("A map");
});
