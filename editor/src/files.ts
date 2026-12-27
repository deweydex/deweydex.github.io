// The Files panel: every file in downloads/, by the page that keeps it. A file can be dragged into
// the page to link it, or onto a folder to move it, and renamed, moved or deleted from its menu.
// A rename, move or delete is saved at once as its own commit, and that commit also rewrites every
// page that links the file, so no link is left pointing at nothing (the site's build would stop).
import { S, full, rel } from "./ctx.ts";
import { button, fileUses, modal, note } from "./dialogs.ts";
import type { Action } from "./gitlab.ts";
import type { Session } from "./session.ts";
import { base, blobSha, breakable, el, ext, fmtSize, isPicture, relink, unlinkCards } from "./util.ts";

const SITE_FILE = "application/x-site-file";
type Use = { size?: number; pages: [string, string][] };
type Op = { kind: "move"; from: string; to: string } | { kind: "delete"; path: string };

const dirOf = (p: string) => p.slice(0, p.lastIndexOf("/") + 1);
const pageAddress = (p: string) => { const m = /^content\/pages\/(.+)\.md$/.exec(p); return m ? m[1] + "/" : p === "content/index.md" ? "" : null; };

/** Reads many files a few at a time. */
async function readAll(paths: string[]): Promise<Map<string, { text: string; id: string }>> {
  const out = new Map<string, { text: string; id: string }>(), queue = [...paths];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let p = queue.shift(); p; p = queue.shift()) { const r = await S.store.read(p); out.set(p, { text: new TextDecoder().decode(r.bytes), id: r.lastCommitId }); }
  }));
  return out;
}

export interface FilesPanel { root: HTMLElement; toggle(open?: boolean): void; refresh(): void }

export function filesPanel(sess: () => Session | null, folder: string): FilesPanel {
  let use: Record<string, Use> = {};
  const open = new Set<string>([`${S.cfg.contentRoot}/downloads/${folder}/`]);
  const q = el("input", { type: "search", class: "search", placeholder: "Search by file name or page", "aria-label": "Search the files on the site" }) as HTMLInputElement;
  const msg = el("div", { class: "fp-msg", "aria-live": "polite" });
  const tree = el("div", { class: "fp-tree" });
  const close = el("button", { class: "fp-x", type: "button", "aria-label": "Close the files panel" }, "×");
  const root = el("aside", { class: "fp", "aria-label": "Files on the site", hidden: "" },
    el("div", { class: "fp-head" }, el("h2", {}, "Files on the site"), close),
    el("p", { class: "fp-help" }, "Drag a file into the page to link it, or onto a folder to move it. Renaming, moving or deleting saves at once and updates every page that links the file."),
    q, msg, tree);

  const titles = () => { const m = new Map<string, string>(); for (const u of Object.values(use)) for (const [t, url] of u.pages) m.set(url, t); return m; };
  const named = (dir: string) => {
    const T = titles(), parts = rel(dir).replace(/^downloads\//, "").replace(/\/$/, "").split("/");
    for (let i = parts.length; i > 0; i--) { const t = T.get(parts.slice(0, i).join("/") + "/"); if (t) return [t, ...parts.slice(i)].join(" / "); }
    return parts.join(" / ") || "downloads";
  };
  /** For a folder no page is named after: the pages that use its files. */
  const usedBy = (dir: string) => {
    const T = titles(), r = rel(dir), parts = r.replace(/^downloads\//, "").replace(/\/$/, "").split("/");
    for (let i = parts.length; i > 0; i--) if (T.has(parts.slice(0, i).join("/") + "/")) return "";
    const on = new Set<string>();
    for (const [k, u] of Object.entries(use)) if (k.startsWith(r)) for (const [t] of u.pages) on.add(t);
    return on.size ? `for ${[...on].slice(0, 2).join(", ")}${on.size > 2 ? ` and ${on.size - 2} more` : ""}` : "";
  };
  const pageTitle = (p: string) => { const a = pageAddress(p); return (a !== null && titles().get(a)) || (a === "" ? "Front page" : rel(p)); };
  const pool = () => S.files.filter((f) => rel(f).startsWith("downloads/")).sort();
  const folders = () => [...new Set(pool().map(dirOf))].sort();
  const say = (...kids: (Node | string)[]) => msg.replaceChildren(...kids);

  // ---------- drawing ----------
  const draw = () => {
    const s = q.value.trim().toLowerCase();
    const byDir = new Map<string, string[]>();
    for (const p of pool()) {
      if (s && !(rel(p) + " " + (use[rel(p)]?.pages ?? []).map(([t]) => t).join(" ")).toLowerCase().includes(s)) continue;
      const d = dirOf(p); if (!byDir.has(d)) byDir.set(d, []); byDir.get(d)!.push(p);
    }
    tree.replaceChildren(...(byDir.size ? [...byDir].map(([d, ps]) => folderEl(d, ps, !!s)) : [note(s ? `No file matches “${q.value.trim()}”.` : "There are no files on the site yet.")]));
  };
  const folderEl = (d: string, ps: string[], searching: boolean) => {
    const shown = searching || open.has(d);
    const depth = rel(d).split("/").length - 3;
    const head = el("button", { class: "fp-fhead", type: "button", "aria-expanded": String(shown), style: `padding-left:${0.6 + Math.max(0, depth) * 0.9}rem`,
      onclick: () => { open.has(d) ? open.delete(d) : open.add(d); draw(); } },
      el("span", { class: "fp-caret", "aria-hidden": "true" }, shown ? "▾" : "▸"), el("span", { class: "fp-ftitle" }, named(d), usedBy(d) ? el("span", { class: "fp-fsub" }, usedBy(d)) : ""), el("span", { class: "fp-fcount" }, String(ps.length)));
    // A file dragged onto a folder moves there.
    head.ondragover = (e) => { if (e.dataTransfer?.types.includes(SITE_FILE)) { e.preventDefault(); head.classList.add("over"); } };
    head.ondragleave = () => head.classList.remove("over");
    head.ondrop = (e) => {
      head.classList.remove("over");
      const r = e.dataTransfer?.getData(SITE_FILE); if (!r) return;
      e.preventDefault(); e.stopPropagation();
      const from = full(r); if (dirOf(from) !== d) void run({ kind: "move", from, to: d + base(from) });
    };
    return el("div", { class: "fp-folder", "data-dir": rel(d) }, head, shown ? el("div", { class: "fp-files" }, ...ps.map(fileEl)) : "");
  };
  const fileEl = (p: string) => {
    const u = use[rel(p)], size = fmtSize(S.store.info?.get(p)?.size ?? u?.size);
    const on = (u?.pages ?? []).map(([t]) => t);
    const acts = el("div", { class: "fp-acts", hidden: "" });
    const more = el("button", { class: "fp-more", type: "button", "aria-label": `Actions for ${base(p)}`, "aria-expanded": "false",
      onclick: () => { const h = !acts.hidden; acts.hidden = h; more.setAttribute("aria-expanded", String(!h)); if (!h) showActions(p, acts); } }, "⋯");
    const badge = el("span", { class: "ext" }, ext(p) || "file");
    let mark: HTMLElement = badge;
    if (isPicture(p)) {
      mark = el("span", { class: "thumb" }, el("img", { alt: "", loading: "lazy", decoding: "async", draggable: "false", src: new URL(S.cfg.siteBase + rel(p), location.href).href, onerror: () => mark.replaceWith(badge) }));
    }
    const row = el("div", { class: "fp-file", draggable: "true", "data-path": rel(p) }, mark,
      el("span", { class: "fd-name" }, el("span", { class: "fname" }, ...breakable(base(p))), el("span", { class: "fd-meta" }, [size, on.length ? `on ${on.join(", ")}` : u ? "not on any page yet" : ""].filter(Boolean).join(" · "))), more);
    row.ondragstart = (e) => { e.dataTransfer!.setData(SITE_FILE, rel(p)); e.dataTransfer!.setData("text/plain", rel(p)); e.dataTransfer!.effectAllowed = "copyMove"; row.classList.add("dragging"); };
    row.ondragend = () => row.classList.remove("dragging");
    return el("div", {}, row, acts);
  };
  const showActions = (p: string, acts: HTMLElement) => {
    const url = new URL(S.cfg.siteBase + rel(p), location.href).href;
    acts.replaceChildren(
      button("Add to the page", () => { sess()?.linkFile(rel(p), base(p).replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ")); say(note(`Added ${base(p)} to the page where the cursor was. Save the page to keep it.`, "good")); }, "primary"),
      el("a", { class: "btn quiet", href: url, target: "_blank", rel: "noopener" }, "Open"),
      button("Rename", () => renameForm(p, acts), "quiet"),
      button("Move", () => moveForm(p, acts), "quiet"),
      button("Delete", () => void run({ kind: "delete", path: p }), "quiet danger-text"));
  };
  const renameForm = (p: string, acts: HTMLElement) => {
    const dot = base(p).lastIndexOf("."), input = el("input", { type: "text", class: "search", value: base(p), "aria-label": `New name for ${base(p)}` }) as HTMLInputElement;
    const go = () => {
      let name = input.value.trim().replace(/[\\/]+/g, "-");
      if (!name || name === base(p)) return void showActions(p, acts);
      if (dot > 0 && !name.includes(".")) name += base(p).slice(dot);   // keep the type if it was left off
      void run({ kind: "move", from: p, to: dirOf(p) + name });
    };
    acts.replaceChildren(input, button("Rename", go, "primary"), button("Cancel", () => showActions(p, acts), "quiet"));
    input.onkeydown = (e) => { if (e.key === "Enter") go(); if (e.key === "Escape") showActions(p, acts); };
    input.focus(); input.setSelectionRange(0, dot > 0 ? dot : base(p).length);
  };
  const moveForm = (p: string, acts: HTMLElement) => {
    const list = el("datalist", { id: "fp-folders" }, ...folders().map((d) => el("option", { value: rel(d) }, named(d))));
    const input = el("input", { type: "text", class: "search", value: rel(dirOf(p)), list: "fp-folders", "aria-label": `Folder to move ${base(p)} to` }) as HTMLInputElement;
    const go = () => {
      let d = input.value.trim().replace(/^\/+/, "").replace(/\/?$/, "/");
      if (!d.startsWith("downloads/")) d = "downloads/" + d;
      if (full(d) === dirOf(p)) return void showActions(p, acts);
      void run({ kind: "move", from: p, to: full(d) + base(p) });
    };
    acts.replaceChildren(el("label", { class: "fp-label" }, "Move to the folder (a new name makes a new folder)", input), list, button("Move", go, "primary"), button("Cancel", () => showActions(p, acts), "quiet"));
    input.onkeydown = (e) => { if (e.key === "Enter") go(); if (e.key === "Escape") showActions(p, acts); };
    input.focus(); input.select();
  };

  // ---------- doing it ----------
  async function run(op: Op) {
    const path = op.kind === "move" ? op.from : op.path, s = sess();
    if (S.pending.has(path)) return say(note(`${base(path)} has not been saved yet. Save the page first, then ${op.kind === "move" ? "move or rename" : "delete"} it.`, "bad"));
    if (op.kind === "move" && (S.files.includes(op.to) || S.pending.has(op.to))) return say(note(`There is already a file called ${base(op.to)} in ${rel(dirOf(op.to))}.`, "bad"));
    say(note("Looking for the pages that link it…"));
    let texts: Map<string, { text: string; id: string }>;
    try { texts = await readAll(S.files.filter((f) => f.endsWith(".md"))); }
    catch (e) { return say(note(String((e as Error).message), "bad")); }
    const from = rel(path), to = op.kind === "move" ? rel(op.to) : "";
    const actions: Action[] = [], changed: string[] = [], blocked: string[] = [];
    const rewrite = (t: string) => (op.kind === "move" ? relink(t, from, to) : (() => { const r = unlinkCards(t, from); return { text: r.text, n: r.cards, left: r.left }; })());
    for (const [p, { text, id }] of texts) {
      const r = rewrite(text) as { text: string; n: number; left?: number };
      if (r.left) blocked.push(pageTitle(p));
      if (r.n) { actions.push({ action: "update", path: p, text: r.text, lastCommitId: id }); changed.push(p); }
    }
    // The page open here may link the file in edits not saved yet.
    const st = s?.state(), here = st ? (rewrite(st.current) as { text: string; n: number; left?: number }) : null;
    if (here?.left && !blocked.includes(pageTitle(st!.path))) blocked.push(pageTitle(st!.path) + " (in changes not saved yet)");
    if (blocked.length) return say(note(`${base(path)} is still used on ${blocked.join(", ")}, in a worksheet list, a link or the middle of a sentence, which the editor cannot take out by itself. Remove it there, save, and then delete the file.`, "bad"));

    const pagesText = changed.length ? changed.map(pageTitle).join(", ") : "";
    const moving = op.kind === "move" && dirOf(op.from) !== dirOf(op.to);
    const verb = op.kind === "delete" ? "Delete" : moving ? "Move" : "Rename";
    const what = op.kind === "delete" ? `Delete ${base(path)}?` : moving ? `Move ${base(path)} to ${named(dirOf(op.to))}?` : `Rename ${base(path)} to ${base(op.to)}?`;
    const detail = op.kind === "delete"
      ? (changed.length ? `${isPicture(path) ? "It will be taken off" : "Its file cards will be taken off"} ${pagesText}.` : "No page links it.") + " Git keeps the old version in the history if it is ever needed."
      : (changed.length ? `${changed.length === 1 ? "One page links it" : `${changed.length} pages link it`} (${pagesText}). Their links will point to the new ${moving ? "place" : "name"}.` : "No page links it yet.");
    const ok = await new Promise<boolean>((resolve) => {
      let shut = () => {};
      const done = (v: boolean) => { shut(); resolve(v); };
      shut = modal(what, el("div", {}, el("p", {}, detail), el("p", { class: "fd-help" }, "This is saved straight away, as its own change. The site updates in about a minute.")),
        [button(`${verb} and save`, () => done(true), op.kind === "delete" ? "danger" : "primary"), button("Cancel", () => done(false))]);
    });
    if (!ok) return say();
    actions.unshift(op.kind === "move" ? { action: "move", path: op.to, previousPath: op.from } : { action: "delete", path: op.path });
    say(note("Saving…"));
    try {
      const done = await S.store.commit(op.kind === "delete" ? `Delete ${from}` : moving ? `Move ${base(from)} to ${rel(dirOf(op.to))}` : `Rename ${from} to ${base(to)}`, actions);
      // Bring what the editor knows up to date.
      S.files = S.files.filter((f) => f !== path); if (op.kind === "move") S.files.push(op.to);
      const info = S.store.info?.get(path); S.store.info?.delete(path); if (op.kind === "move" && info) S.store.info?.set(op.to, info);
      if (use[from]) { if (op.kind === "move") use[to] = use[from]!; delete use[from]; }
      if (st && here && here.n) {
        const mine = actions.find((a) => a.path === st.path && a.action === "update");
        // On GitHub a file's version is its blob SHA, worked out here rather than read back, since a
        // read straight after a commit can return the old copy.
        const id = !mine ? st.lastCommitId : S.store.kind === "github" ? await blobSha(new TextEncoder().encode(mine.text!)) : (await S.store.read(st.path).catch(() => null))?.lastCommitId;
        s!.rebase(mine?.text ?? st.saved, id, here.text);
      }
      if (op.kind === "move") open.add(dirOf(op.to));
      draw();
      say(note(`${op.kind === "delete" ? "Deleted" : moving ? "Moved" : "Renamed"} ${base(path)}${changed.length ? `, and updated ${pagesText}` : ""}. Saved as commit ${done.id}. The site updates in about a minute.`, "good"),
        el("p", { class: "fp-link" }, el("a", { href: done.url, target: "_blank", rel: "noopener" }, "See the change")));
    } catch (e) { say(note(String((e as Error).message), "bad")); }
  }

  q.oninput = draw;
  close.onclick = () => toggle(false);
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector(".modal")) toggle(false); });
  void fileUses().then((u) => { use = u; draw(); });
  draw();
  function toggle(want?: boolean) {
    const show = want ?? root.hasAttribute("hidden");
    root.hidden = !show; document.documentElement.classList.toggle("fp-open", show);
    if (show) { draw(); q.focus(); }
  }
  return { root, toggle, refresh: draw };
}
