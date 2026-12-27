// The block editor core. It knows Markdown, maths and the blocks in
// docs/blocks.md. It knows nothing about GitLab or files on a server, so
// dewnote can use it too.
//
// Settings carried over from dewnote's editor so that a save changes as
// little as possible: bullet and rule markers, tight lists, front matter
// held as one string, display maths in one canonical form, no extra
// blank line at the end.

import { Crepe } from "@milkdown/crepe";
import { bulletListSchema, codeBlockSchema, remarkPreserveEmptyLinePlugin } from "@milkdown/kit/preset/commonmark";
import { extendListItemSchemaForTask } from "@milkdown/kit/preset/gfm";
import { $nodeSchema, $prose, $remark, insert, replaceAll } from "@milkdown/kit/utils";
import { Plugin, PluginKey } from "@milkdown/kit/prose/state";
import { pictureBlocks, setPictureSource } from "./pictures.ts";
import { isPicture } from "./util.ts";
import { uploadPlugin } from "@milkdown/kit/plugin/upload";
import type { EditorView } from "@milkdown/kit/prose/view";
import { commandsCtx, editorViewCtx, remarkStringifyOptionsCtx } from "@milkdown/kit/core";
import { clearTextInCurrentBlockCommand } from "@milkdown/kit/preset/commonmark";
import { canonicaliseDisplayMath, unmathPlainDollars } from "./maths.ts";
import { frontMatterRemark, frontMatterSchema, frontMatterView } from "./frontmatter.ts";
import { CALLOUT_TYPES, insertBlock, siteBlocks } from "./directives.ts";

const codeBlockWithMeta = codeBlockSchema.extendSchema((prev) => (ctx) => {
  const base = prev(ctx);
  return {
    ...base,
    attrs: { ...base.attrs, meta: { default: "" } },
    parseMarkdown: {
      match: base.parseMarkdown.match,
      runner: (state, node, type) => {
        state.openNode(type, { language: node.lang ?? "", meta: node.meta ?? "" });
        if (node.value) state.addText(node.value as string);
        state.closeNode();
      },
    },
    toMarkdown: {
      match: base.toMarkdown.match,
      runner: (state, node) => {
        if (String(node.attrs.language ?? "").toLowerCase() === "latex") {
          state.addNode("math", undefined, node.content.firstChild?.text || "");
          return;
        }
        state.addNode("code", undefined, node.content.firstChild?.text || "", {
          lang: node.attrs.language,
          meta: node.attrs.meta || null,
        });
      },
    },
  };
});

const tightBulletLists = bulletListSchema.extendSchema((prev) => (ctx) => {
  const base = prev(ctx);
  return {
    ...base,
    toMarkdown: {
      match: base.toMarkdown.match,
      runner: (state, node) => {
        state.openNode("list", undefined, { ordered: false, spread: String(node.attrs.spread) === "true" }).next(node.content).closeNode();
      },
    },
  };
});

const tightListItems = extendListItemSchemaForTask.extendSchema((prev) => (ctx) => {
  const base = prev(ctx);
  return {
    ...base,
    toMarkdown: {
      match: base.toMarkdown.match,
      runner: (state, node) => {
        if (node.attrs.checked != null) { base.toMarkdown.runner(state, node); return; }
        state.openNode("listItem", undefined, { spread: String(node.attrs.spread) === "true" });
        state.next(node.content);
        state.closeNode();
      },
    },
  };
});

function keepMarkers(ctx: { update: Function }): void {
  ctx.update(remarkStringifyOptionsCtx, (o: any) => ({ ...o, bullet: "-", rule: "-" }));
}

const plainDollars = $remark("plainDollars", () => unmathPlainDollars);

/** The text a file has when the editor writes it. Opening a page and
 * saving it without a change must give the same text as this. */
export function asSaved(markdown: string): string {
  return hardBreaksAsSpaces(markdown)
    .replace(/^(---\n[\s\S]*?\n---)\n\n/, "$1\n")   // no blank line after front matter, as the files are written
    .replace(/\n{2,}$/, "\n");
}

/** The serialiser writes a hard line break as a backslash at the end of the
 * line. Python-Markdown, which builds the site, wants two spaces instead and
 * would print the backslash. Fences and display maths are left alone. */
export function hardBreaksAsSpaces(markdown: string): string {
  let fence: string | null = null;
  let maths = false;
  return markdown
    .split("\n")
    .map((line) => {
      const f = /^(`{3,}|~{3,})/.exec(line);
      if (fence) { if (f && f[1]!.startsWith(fence[0]!) && f[1]!.length >= fence.length) fence = null; return line; }
      if (f) { fence = f[1]!; return line; }
      if (line.trim() === "$$") { maths = !maths; return line; }
      if (maths) return line;
      if (/^\|(\s*:?-+:?\s*\|)+\s*$/.test(line)) {
        return line.replace(/:?-+:?/g, (c) => (c.startsWith(":") ? ":" : "") + "---" + (c.endsWith(":") && c.length > 1 ? ":" : ""));
      }
      const unescaped = line
        .replace(/\\:/g, ":")    // the directive plugin escapes a colon before a letter or digit; Python-Markdown would print the backslash
        .replace(/\\&/g, "&");   // the serialiser escapes & where it could start a character reference, as in a mailto link's ?subject=…&body=…; Python-Markdown would print the backslash and break the link
      return /(?<!\\)\\$/.test(unescaped) ? unescaped.slice(0, -1) + "  " : unescaped;
    })
    .join("\n");
}

export interface CoreOptions {
  markdown: string;
  onChange?(markdown: string): void;
  /** Called by `/file` and `/picture`, and for each file dropped on the page. Resolves to the block's
   * fields (for a picture: title is the description, note the caption), or null if cancelled. */
  pickFile?(dropped?: File, opts?: { picture?: boolean }): Promise<Picked | null>;
  /** Turns a picture's path into an address a browser can load: from the site first, or from the repository. */
  resolveImage?(src: string, via?: "site" | "store"): Promise<string | null>;
}

export interface Core {
  markdown(): string;
  /** Asks for a file, as `/file` does, and puts its block where the cursor was. Given files, asks about each in turn. */
  insertFile(files?: File[]): Promise<boolean>;
  /** Puts a block for a file already on the site where the cursor is. */
  linkFile(path: string, title: string): void;
  /** Replaces the whole text, as when a renamed file's links are rewritten. */
  setMarkdown(markdown: string): void;
  destroy(): void;
}

// Files dropped on the page go in as file blocks where they land: between blocks, before or after
// the block under the pointer, whichever half of it the pointer is in. A line shows the place while
// dragging. A file from the computer goes through pickFile (the upload, the checks, the title);
// a file dragged from the Files panel (type application/x-site-file) is linked at once.
const SITE_FILE = "application/x-site-file";
const carriesFiles = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].some((t) => t === "Files" || t === SITE_FILE);
function dropPoint(view: EditorView, e: DragEvent): { pos: number; y: number } {
  const doc = view.state.doc, box = view.dom.getBoundingClientRect();
  const hit = view.posAtCoords({ left: Math.min(Math.max(e.clientX, box.left + 2), box.right - 2), top: e.clientY });
  if (!hit) return e.clientY < box.top ? { pos: 0, y: box.top } : { pos: doc.content.size, y: box.bottom };
  const $p = doc.resolve(hit.pos);
  let start: number, node;
  if ($p.depth > 0) { start = $p.before(1); node = doc.nodeAt(start)!; }
  else if (hit.inside >= 0) { start = $p.depth === 0 ? hit.inside : $p.before(1); node = doc.nodeAt(start)!; }
  else return { pos: hit.pos, y: e.clientY };
  // A drop inside a callout or a list stays at the top level of the page, next to that block.
  const dom = view.nodeDOM(start) as HTMLElement | null, r = dom?.getBoundingClientRect?.();
  const after = !r || e.clientY > r.top + r.height / 2;
  let pos = after ? start + node.nodeSize : start;
  if (pos === 0 && /front/i.test(doc.firstChild?.type.name ?? "")) pos = doc.firstChild!.nodeSize;
  return { pos, y: r ? (after ? r.bottom : r.top) : e.clientY };
}
export type Picked = { title: string; path: string; note: string; as?: "picture" | "file" };
/** The block for what was picked: a picture, or a file card. */
const blockFor = (p: Picked): [string, Record<string, string>] =>
  p.as === "picture" ? ["picture", { src: p.path, alt: p.title, caption: p.note }] : ["file", { title: p.title, path: p.path, note: p.note }];
function placeFile(view: EditorView, pos: number, picked: Picked): number {
  const [name, attrs] = blockFor(picked);
  const node = view.state.schema.nodes[`site_${name}`]?.createAndFill(attrs);
  if (!node) return pos;
  const at = Math.min(pos, view.state.doc.content.size);
  try { view.dispatch(view.state.tr.insert(at, node).scrollIntoView()); return at + node.nodeSize; }
  catch { view.dispatch(view.state.tr.replaceSelectionWith(node).scrollIntoView()); return view.state.selection.to; }
}
const niceTitle = (p: string) => p.split("/").pop()!.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");

export async function mountCore(root: HTMLElement, options: CoreOptions): Promise<Core> {
  setPictureSource(options.resolveImage);
  const line = document.createElement("div"); line.className = "site-drop-line"; line.hidden = true; document.body.append(line);
  const hideLine = () => { line.hidden = true; document.body.classList.remove("site-dragging"); };
  const dropFiles = $prose(() => new Plugin({
    key: new PluginKey("site-drop-files"),
    props: {
      handleDOMEvents: {
        dragover: (view, e) => {
          if (!carriesFiles(e)) return false;
          e.preventDefault();
          const { y } = dropPoint(view, e), box = view.dom.getBoundingClientRect();
          Object.assign(line.style, { top: `${y - 1.5}px`, left: `${box.left}px`, width: `${box.width}px` });
          line.hidden = false; document.body.classList.add("site-dragging");
          return true;
        },
        dragleave: (view, e) => { if (!view.dom.contains(e.relatedTarget as Node | null)) hideLine(); return false; },
        dragend: () => { hideLine(); return false; },
        // Taken here, before the plugins' handleDrop: Crepe's drop indicator claims every drop it
        // can place, and would put an empty slice where a file was dropped.
        drop: (view, e) => {
          hideLine();
          const dt = e.dataTransfer, files = [...(dt?.files ?? [])], linked = dt?.getData(SITE_FILE);
          if (!files.length && !linked) return false;
          e.preventDefault();
          let { pos } = dropPoint(view, e);
          if (linked) { placeFile(view, pos, isPicture(linked) ? { title: "", path: linked, note: "", as: "picture" } : { title: niceTitle(linked), path: linked, note: "" }); return true; }
          if (!options.pickFile) return true;
          void (async () => { for (const f of files) { const picked = await options.pickFile!(f); if (picked) pos = placeFile(view, pos, picked); } })();
          return true;
        },
      },
      handlePaste: (_view, e) => {
        // A screenshot pasted from the clipboard is called image.png: give it a name of its own.
        const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
        const files = [...((e as ClipboardEvent).clipboardData?.files ?? [])].map((f) => (/^image\.\w+$/i.test(f.name) ? new File([f], `pasted-${stamp()}.${f.name.split(".").pop()}`, { type: f.type }) : f));
        if (!files.length || !options.pickFile) return false;
        e.preventDefault();
        void (async () => { for (const f of files) { const picked = await options.pickFile!(f); if (picked) crepe.editor.action((c) => insertBlock(c, ...blockFor(picked))); } })();
        return true;
      },
    },
  }));

  const crepe = new Crepe({
    root,
    defaultValue: canonicaliseDisplayMath(options.markdown),
    features: {
      [Crepe.Feature.ImageBlock]: false,
      [Crepe.Feature.TopBar]: false,
      [Crepe.Feature.AI]: false,
    },
    featureConfigs: {
      [Crepe.Feature.Placeholder]: { text: "Type / for blocks, files and maths", mode: "block" },
      [Crepe.Feature.BlockEdit]: {
        buildMenu: (builder: any) => {
          const group = builder.addGroup("site", "Site blocks");
          const ICON = '<svg viewBox="0 0 24 24" width="24" height="24"><rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
          const add = (key: string, label: string, run: (ctx: any) => void) =>
            group.addItem(key, { label, icon: ICON, onRun: (ctx: any) => { ctx.get(commandsCtx).call(clearTextInCurrentBlockCommand.key); run(ctx); } });
          add("file", "File", (ctx) => {
            if (!options.pickFile) { insertBlock(ctx, "file"); return; }
            void options.pickFile().then((f) => { if (f) crepe.editor.action((c) => insertBlock(c, ...blockFor(f))); });
          });
          add("picture", "Picture", (ctx) => {
            if (!options.pickFile) { insertBlock(ctx, "picture"); return; }
            void options.pickFile(undefined, { picture: true }).then((f) => { if (f) crepe.editor.action((c) => insertBlock(c, ...blockFor(f))); });
          });
          for (const t of CALLOUT_TYPES) add(`callout-${t}`, t === "info" ? "Information" : t[0]!.toUpperCase() + t.slice(1), (ctx) => insertBlock(ctx, "callout", { type: t }));
          add("button", "Button", (ctx) => insertBlock(ctx, "button", { label: "Label", url: "https://" }));
          add("link", "Link card", (ctx) => insertBlock(ctx, "link", { title: "Title", url: "https://" }));
          add("details", "Collapsible section", (ctx) => insertBlock(ctx, "details", { title: "Title shown while closed" }));
        },
      },
    },
  });

  crepe.editor.config(keepMarkers).use(dropFiles).use(codeBlockWithMeta).use(frontMatterRemark).use(frontMatterSchema).use(frontMatterView).use(plainDollars).use(tightBulletLists).use(tightListItems).use(siteBlocks).use(pictureBlocks);
  await crepe.editor.remove(remarkPreserveEmptyLinePlugin);
  // Milkdown's own upload plugin takes every dropped or pasted file and keeps only pictures, as data
  // in the page. Files here go through pickFile instead, so they are uploaded and checked. Its
  // settings stay, because Crepe writes to them as it starts.
  await crepe.editor.remove(uploadPlugin);

  let hydrated = false;
  if (options.onChange) {
    crepe.on((l) => l.markdownUpdated((_c, md) => { if (hydrated) options.onChange!(asSaved(md)); }));
  }
  await crepe.create();
  hydrated = true;

  return {
    markdown: () => asSaved(crepe.getMarkdown()),
    insertFile: async (files?: File[]) => {
      if (!options.pickFile) return false;
      let any = false;
      for (const dropped of files?.length ? files : [undefined]) {
        const f = await options.pickFile(dropped);
        if (f) { crepe.editor.action((c) => insertBlock(c, ...blockFor(f))); any = true; }
      }
      return any;
    },
    linkFile: (path, title) => crepe.editor.action((c) => insertBlock(c, ...blockFor(isPicture(path) ? { title: "", path, note: "", as: "picture" } : { title, path, note: "" }))),
    setMarkdown: (md) => crepe.editor.action(replaceAll(canonicaliseDisplayMath(md))),
    destroy: () => { line.remove(); crepe.destroy(); },
  };
}

export { editorViewCtx };
