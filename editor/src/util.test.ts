import { expect, test } from "bun:test";
import { blobSha, dedupe, fmtSize, lineDiff, slugOf } from "./util.ts";
test("slugOf", () => { expect(slugOf("content/pages/maths-worksheets.md")).toBe("maths-worksheets"); expect(slugOf("content/index.md")).toBe("home"); });
test("dedupe", () => { expect(dedupe("a/b.pdf", new Set(["a/b.pdf"]))).toBe("a/b-2.pdf"); expect(dedupe("a/b.pdf", new Set())).toBe("a/b.pdf"); });
test("diff", () => { const d = lineDiff("a\nb\nc", "a\nB\nc"); expect(d.filter((l) => l.kind !== " ").map((l) => l.kind + l.text)).toEqual(["-b", "+B"]); });
test("blobSha matches git", async () => { expect(await blobSha(new TextEncoder().encode("hello"))).toBe("b6fc4c620b67d95f953a5c1c1230aaab5db5a1b0"); });
test("fmtSize", () => { expect(fmtSize(500)).toBe("under 1 KB"); expect(fmtSize(31328)).toBe("31 KB"); expect(fmtSize(3 * 1048576)).toBe("3.0 MB"); expect(fmtSize(undefined)).toBe(""); });
