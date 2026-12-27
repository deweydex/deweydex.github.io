// Pictures in a page.
//
// On disk a picture is plain Markdown, a paragraph holding only an image:
//
//   ![What the picture shows, for someone who cannot see it](downloads/page/photo.jpg "Caption")
//
// The text in brackets is the description (alt text) and the quoted title is the caption shown
// under the picture. A width in pixels can follow the description after a bar, as Obsidian
// writes it: ![A map of the campus|400](map.png). The site's build turns such a paragraph into a
// figure; GitHub shows it as a picture too. In the editor it is a block of its own, showing the
// picture with its caption, a handle to drag it wider or narrower, and fields for the
// description and width. A picture inside a sentence stays inline, as Markdown has it.
//
// Crepe's own image block is not used: it replaces the description with the picture's height
// ratio (alt "0.75"), so a screen reader would read out a number instead of what the picture shows.

import { $nodeSchema, $remark, $view } from "@milkdown/kit/utils";
import { imageSchema } from "@milkdown/kit/preset/commonmark";
import { visit } from "unist-util-visit";
import { joinSize, splitSize } from "./util";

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
    const { alt, size } = splitSize(img.alt ?? "");
    parent.children[index] = { type: "sitePicture", url: img.url ?? "", alt, size, title: img.title ?? "", position: node.position };
    return ["skip", index];
  });
});

export const pictureNode = $nodeSchema("site_picture", () => ({
  group: "block",
  atom: true,
  isolating: true,
  selectable: true,
  draggable: true,
  attrs: { src: { default: "" }, alt: { default: "" }, caption: { default: "" }, size: { default: "" } },
  parseDOM: [{ tag: "figure[data-site-picture]", getAttrs: (dom: any) => ({ src: dom.getAttribute("data-src") ?? "", alt: dom.getAttribute("data-alt") ?? "", caption: dom.getAttribute("data-caption") ?? "", size: dom.getAttribute("data-size") ?? "" }) }],
  toDOM: (node: any) => ["figure", { "data-site-picture": "", "data-src": node.attrs.src, "data-alt": node.attrs.alt, "data-caption": node.attrs.caption, "data-size": node.attrs.size }] as const,
  parseMarkdown: {
    match: (n: any) => n.type === "sitePicture",
    runner: (state: any, node: any, type: any) => { state.addNode(type, { src: node.url, alt: node.alt, caption: node.title, size: node.size ?? "" }); },
  },
  toMarkdown: {
    match: (n: any) => n.type.name === "site_picture",
    runner: (state: any, node: any) => {
      state.openNode("paragraph");
      state.addNode("image", undefined, undefined, { url: node.attrs.src, alt: joinSize(node.attrs.alt, node.attrs.size), title: node.attrs.caption || null });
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
  const img = document.createElement("img"); img.alt = ""; img.draggable = false;
  const missing = el("p", "site-picture-missing");
  // The handle on the right edge: dragging it sets the width; a double click goes back to the
  // picture's own size. The Width field below does the same from the keyboard.
  const handle = el("span", "site-picture-handle");
  handle.title = "Drag to make the picture wider or narrower. Double-click to go back to its own size.";
  const readout = el("span", "site-picture-size"); readout.hidden = true;
  const box = el("span", "site-picture-box"); box.append(img, handle, readout);
  const frame = el("div", "site-picture-frame"); frame.append(box, missing);
  const caption = document.createElement("input");
  caption.type = "text"; caption.className = "site-picture-caption"; caption.placeholder = "Add a caption (optional)"; caption.setAttribute("aria-label", "Caption under the picture");
  const toggle = el("button", "site-edit", "Description"); (toggle as HTMLButtonElement).type = "button";
  const grid = el("div", "site-fields");
  const field = (key: string, label: string, help: string, accept: (v: string) => string | null = (v) => v) => {
    const l = el("label", "wide"); l.append(el("span", "", label));
    const input = document.createElement("input"); input.type = "text";
    input.addEventListener("input", () => { const v = accept(input.value); input.classList.toggle("bad", v === null); if (v !== null) setAttr(view, getPos, node, key, v); });
    l.append(input); if (help) l.append(el("small", "", help)); grid.append(l); return input;
  };
  const alt = field("alt", "Description, for people who cannot see the picture", "Say what it shows that matters here. Leave it empty only if the picture is decoration.");
  const width = field("size", "Width on the page, in pixels", "Such as 400. Leave it empty to show the picture at its own size, never wider than the text.",
    (v) => { const t = v.trim().replace(/\s*px$/i, ""); return t === "" ? "" : /^[1-9]\d{0,3}$/.test(t) ? t : null; });
  width.inputMode = "numeric";
  const path = field("src", "File", "");
  caption.addEventListener("input", () => setAttr(view, getPos, node, "caption", caption.value));
  let open = false;
  const setOpen = (v: boolean) => { open = v; grid.hidden = !v; toggle.textContent = v ? "Done" : node.attrs.alt ? "Description" : "Add a description"; toggle.classList.toggle("wants", !node.attrs.alt && !v); };
  toggle.addEventListener("mousedown", (e) => { e.preventDefault(); setOpen(!open); });
  toggle.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!open); } });
  dom.append(el("div", "site-block-bar", "Picture"), toggle, frame, caption, grid);

  const px = (size: string) => parseInt(size, 10) || 0;
  const fit = () => { const w = px(node.attrs.size); img.style.width = w ? `${w}px` : ""; img.style.maxHeight = w ? "none" : ""; };
  let drag: { x: number; w: number; max: number; now: number } | null = null;
  handle.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    handle.setPointerCapture(e.pointerId);
    const cs = getComputedStyle(frame), w = img.getBoundingClientRect().width;
    drag = { x: e.clientX, w, now: Math.round(w), max: Math.floor(frame.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) };
    dom.classList.add("resizing"); readout.hidden = false; readout.textContent = `${drag.now} px`;
  });
  handle.addEventListener("pointermove", (e) => {
    if (!drag) return;
    // the picture is centred, so its right edge moves half as far as its width changes
    drag.now = Math.round(Math.min(drag.max, Math.max(48, drag.w + 2 * (e.clientX - drag.x))));
    img.style.width = `${drag.now}px`; img.style.maxHeight = "none"; readout.textContent = `${drag.now} px`;
  });
  const drop = () => {
    if (!drag) return;
    const own = Math.min(img.naturalWidth || drag.max, drag.max), w = drag.now;
    drag = null; dom.classList.remove("resizing"); readout.hidden = true;
    const size = Math.abs(w - own) <= 3 ? "" : String(w);
    if (size !== node.attrs.size) setAttr(view, getPos, node, "size", size); else fit();
  };
  handle.addEventListener("pointerup", drop);
  handle.addEventListener("pointercancel", drop);
  handle.addEventListener("dblclick", (e) => { e.preventDefault(); if (node.attrs.size) setAttr(view, getPos, node, "size", ""); });
  // the figure can be dragged to move it; not while its handle is being dragged
  dom.addEventListener("dragstart", (e) => { if (drag) e.preventDefault(); });
  const draw = (first = false) => {
    if (first || img.dataset.src !== node.attrs.src) {
      missing.hidden = true; img.hidden = false; box.hidden = false;
      show(img, node.attrs.src, () => { img.hidden = true; box.hidden = true; missing.hidden = false; missing.textContent = node.attrs.src ? `The picture ${node.attrs.src} could not be loaded.` : "No picture chosen yet."; });
    }
    img.alt = node.attrs.alt;
    box.hidden = img.hidden;
    if (!drag) fit();
    for (const [input, key] of [[caption, "caption"], [alt, "alt"], [width, "size"], [path, "src"]] as const) if (document.activeElement !== input) { input.value = node.attrs[key] ?? ""; input.classList.remove("bad"); }
    if (!open) setOpen(false);
  };
  setOpen(false);
  draw(true);
  return {
    dom,
    update(next: any) { if (next.type !== node.type) return false; node = next; draw(); return true; },
    stopEvent: (e: Event) => drag !== null || (e.target as HTMLElement).closest?.("input,button,.site-picture-handle") !== null,
    ignoreMutation: () => true,
  };
});

// A picture inside a sentence: the same addresses, drawn inline.
export const inlinePictureView = $view(imageSchema.node, () => (initial: any) => {
  let node = initial;
  const img = document.createElement("img");
  img.className = "site-inline-picture";
  const draw = () => {
    const { alt, size } = splitSize(node.attrs.alt ?? "");
    img.alt = alt; img.title = node.attrs.title ?? ""; img.style.width = size ? `${parseInt(size, 10)}px` : "";
    if (img.dataset.src !== node.attrs.src) show(img, node.attrs.src);
  };
  draw();
  return { dom: img, update(next: any) { if (next.type !== node.type) return false; node = next; draw(); return true; } };
});

export const pictureBlocks = [pictureParagraphs, pictureNode, pictureView, inlinePictureView].flat();
