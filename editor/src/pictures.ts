// Pictures in a page.
//
// On disk a picture is plain Markdown, a paragraph holding only an image:
//
//   ![What the picture shows, for someone who cannot see it](downloads/page/photo.jpg "Caption")
//
// The text in brackets is the description (alt text) and the quoted title is the caption shown
// under the picture. The site's build turns such a paragraph into a figure; GitHub shows it as a
// picture too. In the editor it is a block of its own, showing the picture with its caption and a
// field for the description. A picture inside a sentence stays inline, as Markdown has it.
//
// Crepe's own image block is not used: it writes the picture's size into the description.

import { $nodeSchema, $remark, $view } from "@milkdown/kit/utils";
import { imageSchema } from "@milkdown/kit/preset/commonmark";
import { visit } from "unist-util-visit";

/** Turns a path in the page (downloads/…) into an address the browser can load. via: "site" first,
 * "store" when the site has not published the file yet. Set by the editor when it starts. */
type Source = (src: string, via?: "site" | "store") => Promise<string | null>;
let source: Source = async (src) => src;
export function setPictureSource(fn: Source | undefined) { source = fn ?? (async (src) => src); }

const el = (tag: string, cls = "", text = "") => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

/** Draws src into img, from the published site or, failing that, from the repository. */
function show(img: HTMLImageElement, src: string, onMissing?: () => void) {
  img.dataset.src = src;
  img.onerror = null;
  if (!src) { onMissing?.(); return; }
  void source(src, "site").then((u) => {
    if (img.dataset.src !== src) return;
    img.onerror = () => {
      img.onerror = () => onMissing?.();
      void source(src, "store").then((v) => { if (img.dataset.src === src) { if (v && v !== img.src) img.src = v; else onMissing?.(); } });
    };
    if (u) img.src = u; else img.onerror?.(new Event("error"));
  });
}

// A paragraph whose only content is an image becomes a picture before Milkdown reads it.
const pictureParagraphs = $remark("sitePictures", () => () => (tree: any) => {
  visit(tree, "paragraph", (node: any, index: number | undefined, parent: any) => {
    if (!parent || index === undefined) return;
    const kids = (node.children ?? []).filter((c: any) => !(c.type === "text" && !c.value.trim()));
    if (kids.length !== 1 || kids[0].type !== "image") return;
    const img = kids[0];
    parent.children[index] = { type: "sitePicture", url: img.url ?? "", alt: img.alt ?? "", title: img.title ?? "", position: node.position };
    return ["skip", index];
  });
});

export const pictureNode = $nodeSchema("site_picture", () => ({
  group: "block",
  atom: true,
  isolating: true,
  selectable: true,
  draggable: true,
  attrs: { src: { default: "" }, alt: { default: "" }, caption: { default: "" } },
  parseDOM: [{ tag: "figure[data-site-picture]", getAttrs: (dom: any) => ({ src: dom.getAttribute("data-src") ?? "", alt: dom.getAttribute("data-alt") ?? "", caption: dom.getAttribute("data-caption") ?? "" }) }],
  toDOM: (node: any) => ["figure", { "data-site-picture": "", "data-src": node.attrs.src, "data-alt": node.attrs.alt, "data-caption": node.attrs.caption }] as const,
  parseMarkdown: {
    match: (n: any) => n.type === "sitePicture",
    runner: (state: any, node: any, type: any) => { state.addNode(type, { src: node.url, alt: node.alt, caption: node.title }); },
  },
  toMarkdown: {
    match: (n: any) => n.type.name === "site_picture",
    runner: (state: any, node: any) => {
      state.openNode("paragraph");
      state.addNode("image", undefined, undefined, { url: node.attrs.src, alt: node.attrs.alt, title: node.attrs.caption || null });
      state.closeNode();
    },
  },
}));

function setAttr(view: any, getPos: () => number | undefined, node: any, key: string, value: string) {
  const pos = getPos(); if (pos === undefined) return;
  view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, [key]: value }));
}

export const pictureView = $view(pictureNode.node, () => (initial: any, view: any, getPos: any) => {
  let node = initial;
  const dom = el("figure", "site-block site-picture");
  dom.contentEditable = "false";
  const img = document.createElement("img"); img.alt = "";
  const missing = el("p", "site-picture-missing");
  const frame = el("div", "site-picture-frame"); frame.append(img, missing);
  const caption = document.createElement("input");
  caption.type = "text"; caption.className = "site-picture-caption"; caption.placeholder = "Add a caption (optional)"; caption.setAttribute("aria-label", "Caption under the picture");
  const toggle = el("button", "site-edit", "Description"); (toggle as HTMLButtonElement).type = "button";
  const grid = el("div", "site-fields");
  const field = (key: string, label: string, help: string) => {
    const l = el("label", "wide"); l.append(el("span", "", label));
    const input = document.createElement("input"); input.type = "text";
    input.addEventListener("input", () => setAttr(view, getPos, node, key, input.value));
    l.append(input); if (help) l.append(el("small", "", help)); grid.append(l); return input;
  };
  const alt = field("alt", "Description, for people who cannot see the picture", "Say what it shows that matters here. Leave it empty only if the picture is decoration.");
  const path = field("src", "File", "");
  caption.addEventListener("input", () => setAttr(view, getPos, node, "caption", caption.value));
  let open = false;
  const setOpen = (v: boolean) => { open = v; grid.hidden = !v; toggle.textContent = v ? "Done" : node.attrs.alt ? "Description" : "Add a description"; toggle.classList.toggle("wants", !node.attrs.alt && !v); };
  toggle.addEventListener("mousedown", (e) => { e.preventDefault(); setOpen(!open); });
  toggle.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!open); } });
  dom.append(el("div", "site-block-bar", "Picture"), toggle, frame, caption, grid);
  const draw = (first = false) => {
    if (first || img.dataset.src !== node.attrs.src) {
      missing.hidden = true; img.hidden = false;
      show(img, node.attrs.src, () => { img.hidden = true; missing.hidden = false; missing.textContent = node.attrs.src ? `The picture ${node.attrs.src} could not be loaded.` : "No picture chosen yet."; });
    }
    img.alt = node.attrs.alt;
    for (const [input, key] of [[caption, "caption"], [alt, "alt"], [path, "src"]] as const) if (document.activeElement !== input) input.value = node.attrs[key] ?? "";
    if (!open) setOpen(false);
  };
  setOpen(false);
  draw(true);
  return {
    dom,
    update(next: any) { if (next.type !== node.type) return false; node = next; draw(); return true; },
    stopEvent: (e: Event) => (e.target as HTMLElement).closest?.("input,button") !== null,
    ignoreMutation: () => true,
  };
});

// A picture inside a sentence: the same addresses, drawn inline.
export const inlinePictureView = $view(imageSchema.node, () => (initial: any) => {
  let node = initial;
  const img = document.createElement("img");
  img.className = "site-inline-picture";
  const draw = () => { img.alt = node.attrs.alt ?? ""; img.title = node.attrs.title ?? ""; if (img.dataset.src !== node.attrs.src) show(img, node.attrs.src); };
  draw();
  return { dom: img, update(next: any) { if (next.type !== node.type) return false; node = next; draw(); return true; } };
});

export const pictureBlocks = [pictureParagraphs, pictureNode, pictureView, inlinePictureView].flat();
