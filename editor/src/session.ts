// One editing session on one file, used by the editor screen and by in-place editing.
import { mountCore, type Core } from "./core.ts";
import { S, full, rel } from "./ctx.ts";
import { askText, fileDialog, note } from "./dialogs.ts";
import { bytesToBase64 } from "./gitlab.ts";
import { dedupe, el, ext, slugOf } from "./util.ts";

export interface Session {
  save(): Promise<void>;
  /** Adds a file block where the cursor was, after asking which file (or about each file given). */
  addFile(files?: File[]): Promise<void>;
  /** Puts a block for a file already on the site where the cursor is. */
  linkFile(path: string, title: string): void;
  /** The page's file, its text in the editor, its text as last saved, and the version that was. */
  state(): { path: string; current: string; saved: string; lastCommitId?: string };
  /** After a change to files committed a new version of this page: the saved text and its version, and the editor's new text. */
  rebase(saved: string, lastCommitId: string | undefined, current: string): void;
  dirty(): boolean;
  destroy(): void;
}

export interface SessionOptions {
  path: string;
  holder: HTMLElement;
  text: string;
  lastCommitId?: string;
  isNew: boolean;
  /** Short state shown beside the Save button. */
  onStatus(text: string): void;
  /** Where messages about a save go. */
  messages: HTMLElement;
  onSaving(busy: boolean): void;
}

export function pageUrl(path: string): string | null {
  const m = /^content\/pages\/(.+)\.md$/.exec(path);
  if (m) return S.cfg.siteBase + m[1] + "/";
  if (path === "content/index.md") return S.cfg.siteBase;
  return null;
}

export async function startSession(o: SessionOptions): Promise<Session> {
  let text = o.text, current = o.text, lastCommitId = o.lastCommitId, fresh = o.isNew;
  let core: Core | null = null;
  // Uploads go under the page's own address (downloads/teaching/web-development-l6/), as the site keeps them.
  const addr = /^content\/pages\/(.+)\.md$/.exec(o.path)?.[1];
  const slug = addr ?? slugOf(o.path);
  const page = addr ? addr + "/" : o.path === "content/index.md" ? "" : null;
  const markDirty = () => o.onStatus(current === text && S.pending.size === 0 ? "No changes yet" : "Unsaved changes");

  if (ext(o.path) === "md") {
    core = await mountCore(o.holder, {
      markdown: text,
      onChange: (m) => { current = m; markDirty(); },
      pickFile: (dropped, opts) => fileDialog(slug, page, core ? core.markdown() : current, dropped, opts),
      // A picture is drawn from the published site, which is quick; one uploaded with this page is
      // drawn from this device; one saved but not yet published is read from the repository.
      resolveImage: async (src, via = "site") => {
        if (/^(https?:|data:|blob:)/.test(src)) return src;
        const p = full(src.replace(/^\//, ""));
        const queued = S.pending.get(p); if (queued) return URL.createObjectURL(queued.file);
        if (via === "site") return new URL(S.cfg.siteBase + rel(p), location.href).href;
        if (!S.files.includes(p)) return null;
        try { const r = await S.store.read(p); return URL.createObjectURL(new Blob([r.bytes as BlobPart], { type: p.endsWith(".svg") ? "image/svg+xml" : "" })); } catch { return null; }
      },
    });
  } else {
    const ta = el("textarea", { class: "plain", spellcheck: "false" }); ta.value = text;
    ta.oninput = () => { current = ta.value; markDirty(); };
    o.holder.append(ta);
  }

  async function save() {
    const body = core ? core.markdown() : current;
    const changed = body !== text;
    if (!changed && S.pending.size === 0) { o.messages.replaceChildren(note("Nothing to save.")); return; }
    const message = await askText("Describe this change", `Edit ${rel(o.path)}`);
    if (message === null) return;
    o.onSaving(true); o.messages.replaceChildren(note("Saving…"));
    try {
      const actions: import("./gitlab.ts").Action[] = [];
      if (changed) actions.push({ action: fresh && !S.files.includes(o.path) ? "create" : "update", path: o.path, text: body, lastCommitId });
      for (const [p, u] of S.pending) actions.push({ action: S.files.includes(p) ? "update" : "create", path: p, base64: bytesToBase64(new Uint8Array(await u.file.arrayBuffer())) });
      const done = await S.store.commit(message || `Edit ${rel(o.path)}`, actions);
      for (const a of actions) if (!S.files.includes(a.path)) S.files.push(a.path);
      S.pending.clear(); text = body; current = body; fresh = false;
      lastCommitId = (await S.store.read(o.path).catch(() => null))?.lastCommitId;
      o.onStatus("Saved");
      const page = pageUrl(o.path);
      o.messages.replaceChildren(note(`Saved as commit ${done.id}. The site updates in about a minute.`, "good"),
        el("p", {}, el("a", { href: done.url, target: "_blank", rel: "noopener" }, "See the change"), page ? " · " : "", page ? el("a", { href: page, target: "_blank", rel: "noopener" }, "View the page") : ""));
    } catch (e) { o.messages.replaceChildren(note(String((e as Error).message), "bad")); }
    o.onSaving(false);
  }

  const addFile = async (files?: File[]) => { if (core && (await core.insertFile(files))) markDirty(); };
  // A file dropped on the page but outside the text still goes in, at the cursor, rather than the
  // browser leaving the page to show the file.
  const over = (e: DragEvent) => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) e.preventDefault(); };
  const drop = (e: DragEvent) => { if (e.defaultPrevented || !e.dataTransfer?.files.length) return; e.preventDefault(); if (!document.querySelector(".modal")) void addFile([...e.dataTransfer.files]); };
  window.addEventListener("dragover", over); window.addEventListener("drop", drop);
  return {
    save, addFile,
    linkFile: (path, title) => { core?.linkFile(path, title); },
    state: () => ({ path: o.path, current: core ? core.markdown() : current, saved: text, lastCommitId }),
    rebase: (saved, id, now) => {
      text = saved; lastCommitId = id; fresh = false;
      if (core && now !== core.markdown()) core.setMarkdown(now);
      current = now; markDirty();
    },
    dirty: () => current !== text || S.pending.size > 0,
    destroy: () => { window.removeEventListener("dragover", over); window.removeEventListener("drop", drop); core?.destroy(); },
  };
}
