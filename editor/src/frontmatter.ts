// Front matter, held as the one string it is, and shown as the page's own
// title and opening line. Only the line that changes is rewritten, so key
// order and quoting survive a save.

import { $nodeSchema, $remark, $view } from "@milkdown/kit/utils";
import remarkFrontmatter from "remark-frontmatter";

export const frontMatterSchema = $nodeSchema("front_matter", () => ({
  content: "text*",
  group: "block",
  marks: "",
  defining: true,
  code: true,
  parseDOM: [{ tag: "div[data-front-matter]", preserveWhitespace: "full" as const }],
  toDOM: () => ["div", { "data-front-matter": "true", class: "jb-front" }, 0] as const,
  parseMarkdown: {
    match: ({ type }: { type: string }) => type === "yaml",
    runner: (state: any, node: any, type: any) => {
      state.openNode(type);
      if (node.value) state.addText(node.value);
      state.closeNode();
    },
  },
  toMarkdown: {
    match: (node: any) => node.type.name === "front_matter",
    runner: (state: any, node: any) => state.addNode("yaml", undefined, node.content.firstChild?.text || ""),
  },
}));
export const frontMatterRemark = $remark("frontMatter", () => remarkFrontmatter, ["yaml"]);

/** The value of a one-line `key: value`, without its quotes. Null when the key is missing or its value spans lines. */
export function yamlField(yaml: string, key: string): string | null {
  const lines = yaml.split("\n");
  const i = lines.findIndex((l) => l.startsWith(key + ":"));
  if (i < 0) return null;
  const next = lines[i + 1];
  if (next !== undefined && /^\s+\S/.test(next)) return null;   // continues on the next line
  let v = lines[i]!.slice(key.length + 1).trim();
  if (/^".*"$/.test(v)) { try { v = JSON.parse(v); } catch { v = v.slice(1, -1); } }
  else if (/^'.*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
  return v;
}

/** Sets one line, quoting only when plain YAML could not hold the text. */
export function setYamlField(yaml: string, key: string, value: string): string {
  const plain = value !== "" && !/^[\s\-?:,\[\]{}#&*!|>'"%@`]/.test(value) && !/(: |\s#)/.test(value) && !/[:\s]$/.test(value) && !/^(true|false|null|yes|no|~|[\d.]+)$/i.test(value);
  const text = value === "" ? "" : plain ? value : JSON.stringify(value);
  const line = `${key}: ${text}`.trimEnd();
  const lines = yaml.split("\n");
  const i = lines.findIndex((l) => l.startsWith(key + ":"));
  if (i >= 0) lines[i] = line; else lines.push(line);
  return lines.join("\n");
}

export const frontMatterView = $view(frontMatterSchema.node, () => (initial: any, view: any, getPos: any) => {
  let node = initial;
  let rawShown = false;
  const dom = document.createElement("div");
  dom.className = "fm";
  dom.dataset["frontMatter"] = "true";

  const fields = document.createElement("div");
  fields.className = "fm-fields";
  fields.contentEditable = "false";
  const title = document.createElement("textarea");
  title.rows = 1; title.className = "fm-title"; title.placeholder = "Title"; title.setAttribute("aria-label", "Page title");
  const summary = document.createElement("textarea");
  summary.rows = 1; summary.className = "fm-summary"; summary.placeholder = "One sentence under the title"; summary.setAttribute("aria-label", "Opening line");
  const toggle = document.createElement("button");
  toggle.type = "button"; toggle.className = "fm-toggle";
  fields.append(title, summary, toggle);

  const raw = document.createElement("pre");
  raw.className = "fm-raw";
  dom.append(fields, raw);

  const yaml = () => node.textContent as string;
  const grow = (t: HTMLTextAreaElement) => { t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; };
  function write(next: string) {
    const pos = typeof getPos === "function" ? getPos() : undefined;
    if (pos === undefined || next === yaml()) return;
    const from = pos + 1, to = from + node.content.size;
    view.dispatch(view.state.tr.replaceWith(from, to, next ? view.state.schema.text(next) : []));
  }
  function draw() {
    const y = yaml();
    const t = yamlField(y, "title"), s = yamlField(y, "summary");
    title.hidden = t === null; summary.hidden = s === null;
    if (document.activeElement !== title) title.value = t ?? "";
    if (document.activeElement !== summary) summary.value = s ?? "";
    title.classList.toggle("section", /^id:/m.test(y));
    raw.hidden = !rawShown;
    toggle.textContent = rawShown ? "Hide page settings" : "Page settings";
    grow(title); grow(summary);
  }
  title.addEventListener("input", () => { grow(title); write(setYamlField(yaml(), "title", title.value.replace(/\n/g, " "))); });
  summary.addEventListener("input", () => { grow(summary); write(setYamlField(yaml(), "summary", summary.value.replace(/\n/g, " "))); });
  for (const t of [title, summary]) t.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
  const flip = (e: Event) => { e.preventDefault(); rawShown = !rawShown; draw(); };
  toggle.addEventListener("mousedown", flip);
  toggle.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") flip(e); });
  draw();
  requestAnimationFrame(() => { grow(title); grow(summary); });

  return {
    dom, contentDOM: raw,
    update(next: any) { if (next.type !== node.type) return false; node = next; draw(); return true; },
    stopEvent: (e: Event) => fields.contains(e.target as Node),
    ignoreMutation: (m: any) => fields.contains(m.target),
  };
});
