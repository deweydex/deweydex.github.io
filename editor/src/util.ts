export const TEXT_EXT = new Set(["md", "tex", "py", "html", "css", "js", "txt", "csv", "json", "yaml", "yml", "svg", "ipynb"]);
export const ext = (p: string) => (p.includes(".") ? p.split(".").pop()!.toLowerCase() : "");
export const isText = (p: string) => TEXT_EXT.has(ext(p));
export const base = (p: string) => p.split("/").pop()!;

/** The slug used for an uploads folder: content/pages/x.md -> x, 10-projects.md -> projects, index.md -> home. */
export function slugOf(path: string): string {
  const stem = base(path).replace(/\.[^.]+$/, "");
  if (stem === "index") return "home";
  return stem.replace(/^\d+-/, "");
}

/** Git's name for some bytes (the SHA-1 of its blob). Equal names mean the files are byte for byte the same. */
export async function blobSha(bytes: Uint8Array): Promise<string> {
  const head = new TextEncoder().encode(`blob ${bytes.length}\0`);
  const all = new Uint8Array(head.length + bytes.length); all.set(head); all.set(bytes, head.length);
  return [...new Uint8Array(await crypto.subtle.digest("SHA-1", all))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** A file size as the site shows it. */
export const fmtSize = (n?: number) => (n == null ? "" : n < 1024 ? "under 1 KB" : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);

/** A file name boiled down for comparing: no folder, extension or case, and no copy marks, dates or version marks. */
export function nameStem(name: string): string {
  return base(name).toLowerCase().replace(/\.[^.]+$/, "")
    .replace(/\(\d+\)/g, " ")
    .replace(/(19|20)\d{2}[-_.]?[01]\d[-_.]?[0-3]\d/g, " ")
    .replace(/[-_.\s]+/g, " ")
    .replace(/\b(v|ver|version|rev|revision)\s?\d+\b/g, " ")
    .replace(/\b(final|draft|copy|new|old|updated|latest|edited|revised|fixed)\b/g, " ")
    .replace(/\s+/g, " ").trim();
}

/** How alike two file names are, from 0 to 1, after nameStem. */
export function nameLikeness(a: string, b: string): number {
  const x = nameStem(a), y = nameStem(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const m = x.length, n = y.length, row = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = row[0]!; row[0] = i;
    for (let j = 1; j <= n; j++) { const keep = row[j]!; row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (x[i - 1] === y[j - 1] ? 0 : 1)); prev = keep; }
  }
  return 1 - row[n]! / Math.max(m, n);
}

const OFFICE: Record<string, RegExp> = { docx: /^word\/document\.xml$/, pptx: /^ppt\/slides\/slide\d+\.xml$/, xlsx: /^xl\/sharedStrings\.xml$/, odt: /^content\.xml$/, odp: /^content\.xml$/ };
/** Whether textOf can read a file of this type. */
export const readable = (p: string) => TEXT_EXT.has(ext(p)) || ext(p) in OFFICE;

async function inflateRaw(d: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([d as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** The texts of the entries of a zip file whose names pass want. Handles stored and deflated entries. */
export async function unzipTexts(bytes: Uint8Array, want: (name: string) => boolean): Promise<string[]> {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), dec = new TextDecoder();
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) return [];
  const out: string[] = [];
  let p = dv.getUint32(end + 16, true);
  for (let k = dv.getUint16(end + 10, true); k > 0 && p + 46 <= bytes.length && dv.getUint32(p, true) === 0x02014b50; k--) {
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true);
    const skip = nlen + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true), at = dv.getUint32(p + 42, true);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nlen));
    p += 46 + skip;
    if (!want(name) || at + 30 > bytes.length) continue;
    const start = at + 30 + dv.getUint16(at + 26, true) + dv.getUint16(at + 28, true), data = bytes.subarray(start, start + size);
    if (method === 0) out.push(dec.decode(data)); else if (method === 8) out.push(dec.decode(await inflateRaw(data)));
  }
  return out;
}

/** The words of a text file, or of a Word, PowerPoint, Excel or OpenDocument file. Null for anything else. */
export async function textOf(bytes: Uint8Array, path: string): Promise<string | null> {
  const e = ext(path);
  if (TEXT_EXT.has(e)) return new TextDecoder().decode(bytes);
  const want = OFFICE[e];
  if (!want) return null;
  const xml = (await unzipTexts(bytes, (n) => want.test(n))).join("\n");
  if (!xml) return null;
  return xml.replace(/<\/(w:p|a:p|text:p|si)>/g, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

/** Runs of five words, the unit two texts are compared in. A short text gives its single words. */
export function shingles(text: string, n = 5): Set<string> {
  const w = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (w.length < n * 2) return new Set(w);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
}

/** How much of two texts is the same, from 0 to 1 (the Dice coefficient of their shingles). */
export function textLikeness(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let both = 0;
  for (const s of a.size < b.size ? a : b) if ((a.size < b.size ? b : a).has(s)) both++;
  return (2 * both) / (a.size + b.size);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// A whole mention: bare (downloads/x.pdf) or from the site root (/downloads/x.pdf), but not the end of
// a longer path (old/downloads/x.pdf) or the start of a longer name (x.pdf.tex).
const mention = (path: string) => new RegExp(`(?<![\\w.-]|[\\w.-]/)${escapeRe(path)}(?![\\w.-])`, "g");

/** Rewrites every link to a file that moved or was renamed: each whole mention of from becomes to. */
export function relink(text: string, from: string, to: string): { text: string; n: number } {
  let n = 0;
  const out = text.replace(mention(from), () => { n++; return to; });
  return { text: out, n };
}

/** Takes out the file cards (::file lines) and pictures (a line holding only ![…](path)) that show path. left counts the mentions that remain elsewhere, as in a worksheet list or a link. */
export function unlinkCards(text: string, path: string): { text: string; cards: number; left: number } {
  let cards = 0;
  const card = new RegExp(`^::file\\{[^\\n]*\\bpath="${escapeRe(path)}"[^\\n]*\\}[ \\t]*\\n(?:[ \\t]*\\n)?`, "gm");
  const picture = new RegExp(`^!\\[[^\\]\\n]*\\]\\(/?${escapeRe(path)}(?:[ \\t]+"[^"\\n]*")?\\)[ \\t]*\\n(?:[ \\t]*\\n)?`, "gm");
  const out = text.replace(card, () => { cards++; return ""; }).replace(picture, () => { cards++; return ""; });
  return { text: out, cards, left: (out.match(mention(path)) ?? []).length };
}

/** A picture a browser can show in a page. */
export const isPicture = (p: string) => /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(p);

/** A fingerprint of how a picture looks (a difference hash): the picture is shrunk to 9 by 8 grey
 * squares and each bit says whether a square is brighter than its right-hand neighbour. Copies that
 * were resized, re-saved or converted keep nearly the same 64 bits; different pictures do not. */
export async function pictureHash(blob: Blob): Promise<bigint | null> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas"); c.width = 9; c.height = 8;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g || !img.naturalWidth) return null;
    g.fillStyle = "#fff"; g.fillRect(0, 0, 9, 8);   // transparent parts count as white
    g.drawImage(img, 0, 0, 9, 8);
    const d = g.getImageData(0, 0, 9, 8).data, grey = (x: number, y: number) => { const i = (y * 9 + x) * 4; return d[i]! * 0.299 + d[i + 1]! * 0.587 + d[i + 2]! * 0.114; };
    let h = 0n;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) h = (h << 1n) | (grey(x, y) > grey(x + 1, y) ? 1n : 0n);
    return h;
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}
/** How many of the 64 bits differ between two picture fingerprints. */
export function hashDistance(a: bigint, b: bigint): number { let x = a ^ b, n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; }

/** A picture's width rides at the end of its description, the way Obsidian writes it:
 * ![A map of the campus|400](map.png) is 400 pixels wide, ![…|400x300](map.png) 400 by 300.
 * The description itself is kept exactly as written. */
export function splitSize(alt: string): { alt: string; size: string } {
  const m = /^([\s\S]*?)\|([1-9]\d{0,3}(?:x[1-9]\d{0,3})?)$/.exec(alt);
  return m ? { alt: m[1], size: m[2] } : { alt, size: "" };
}
export const joinSize = (alt: string, size: string) => (size ? `${alt}|${size}` : alt);

/** A file name that may wrap after its hyphens, underscores and dots rather than in the middle of a word. */
export function breakable(name: string): (Node | string)[] {
  const out: (Node | string)[] = [];
  for (const part of name.split(/(?<=[-_.])/)) { if (out.length) out.push(document.createElement("wbr")); out.push(part); }
  return out;
}

export function dedupe(path: string, taken: Set<string>): string {
  if (!taken.has(path)) return path;
  const dot = path.lastIndexOf(".");
  const stem = dot > path.lastIndexOf("/") ? path.slice(0, dot) : path;
  const tail = dot > path.lastIndexOf("/") ? path.slice(dot) : "";
  for (let n = 2; ; n++) if (!taken.has(`${stem}-${n}${tail}`)) return `${stem}-${n}${tail}`;
}

export interface DiffLine { kind: " " | "+" | "-"; text: string }
/** A line diff, with long unchanged runs folded. Good enough to check an edit before it is saved. */
export function lineDiff(a: string, b: string, context = 2): DiffLine[] {
  const x = a.split("\n"), y = b.split("\n");
  let s = 0;
  while (s < x.length && s < y.length && x[s] === y[s]) s++;
  let ea = x.length, eb = y.length;
  while (ea > s && eb > s && x[ea - 1] === y[eb - 1]) { ea--; eb--; }
  const mid: DiffLine[] = [];
  const A = x.slice(s, ea), B = y.slice(s, eb);
  if (A.length * B.length > 4_000_000) {
    A.forEach((t) => mid.push({ kind: "-", text: t })); B.forEach((t) => mid.push({ kind: "+", text: t }));
  } else {
    const L: number[][] = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
    for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i]![j] = A[i] === B[j] ? L[i + 1]![j + 1]! + 1 : Math.max(L[i + 1]![j]!, L[i]![j + 1]!);
    let i = 0, j = 0;
    while (i < A.length && j < B.length) {
      if (A[i] === B[j]) { mid.push({ kind: " ", text: A[i]! }); i++; j++; }
      else if (L[i + 1]![j]! >= L[i]![j + 1]!) mid.push({ kind: "-", text: A[i++]! });
      else mid.push({ kind: "+", text: B[j++]! });
    }
    while (i < A.length) mid.push({ kind: "-", text: A[i++]! });
    while (j < B.length) mid.push({ kind: "+", text: B[j++]! });
  }
  return [...x.slice(Math.max(0, s - context), s).map((t) => ({ kind: " " as const, text: t })), ...mid,
          ...x.slice(ea, ea + context).map((t) => ({ kind: " " as const, text: t }))];
}

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, any> = {}, ...kids: (Node | string | null | false)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v; else if (k.startsWith("on")) (e as any)[k] = v; else if (v !== false && v != null) e.setAttribute(k, String(v));
  }
  for (const kid of kids) if (kid) e.append(kid);
  return e;
};
