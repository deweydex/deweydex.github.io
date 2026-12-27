import { S, full, rel } from "./ctx.ts";
import { base, blobSha, dedupe, el, ext, fmtSize } from "./util.ts";

export function button(label: string, onclick: () => void, kind = "") { return el("button", { class: "btn " + kind, type: "button", onclick }, label); }
export function note(text: string, kind = "") { return el("p", { class: "note " + kind }, text); }

export function modal(title: string, body: HTMLElement, buttons: HTMLElement[]): () => void {
  const back = el("div", { class: "modal" }, el("div", { class: "sheet", role: "dialog", "aria-label": title }, el("h2", {}, title), body, el("div", { class: "row" }, ...buttons)));
  document.body.append(back);
  return () => back.remove();
}

export function askText(title: string, initial: string): Promise<string | null> {
  return new Promise((resolve) => {
    const input = el("input", { type: "text", class: "search", value: initial }); input.value = initial;
    let close = () => {};
    const ok = button("Save", () => { close(); resolve(input.value.trim()); }, "primary");
    const no = button("Cancel", () => { close(); resolve(null); });
    close = modal(title, el("div", {}, input), [ok, no]);
    input.focus(); input.select();
    input.onkeydown = (e) => { if (e.key === "Enter") ok.click(); };
  });
}

export type Picked = { title: string; path: string; note: string };
type Use = { size?: number; pages: [string, string][] };
let uses: Promise<Record<string, Use>> | null = null;
/** Which pages link each file in downloads/, as of the site's last build (it writes files.json). */
export function fileUses(): Promise<Record<string, Use>> {
  return (uses ??= fetch(new URL(S.cfg.siteBase + "files.json", location.href), { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : {})).then((j: any) => (j && j.files) || {}).catch(() => ({})));
}
const nice = (p: string) => base(p).replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
const shaOfFile = new WeakMap<File, Promise<string>>();
const fileSha = (f: File) => { let p = shaOfFile.get(f); if (!p) shaOfFile.set(f, (p = f.arrayBuffer().then((b) => blobSha(new Uint8Array(b))))); return p; };

type Choice = { kind: "upload"; file: File } | { kind: "link"; path: string };

/**
 * Asks which file to add to a page: a new one from this device, or one already on the site.
 * Before a new file is uploaded it is compared with every file on the site. If the same file is
 * already there, the dialog offers to link that one instead; if a different file has the same
 * name, it asks whether this is a new version of it (replace it, so every page that links it
 * shows the new one) or a separate file (keep both).
 * folder: the page's address, under which uploads go (downloads/<folder>/).
 * page: the page's address as files.json names it ("" for the front page), to tell "this page" from others.
 * text: the page's current text, to see which files it links already.
 */
export function fileDialog(folder: string, page: string | null = null, text = ""): Promise<Picked | null> {
  return new Promise((resolve) => {
    let close = () => {};
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") finish(null); };
    const finish = (v: Picked | null) => { document.removeEventListener("keydown", onKey); close(); resolve(v); };
    document.addEventListener("keydown", onKey);
    let use: Record<string, Use> = {};
    const info = S.store.info;
    const body = el("div", { class: "fd" });
    const onPage = (p: string) => !!text && text.includes(rel(p));
    const elsewhere = (p: string) => (use[rel(p)]?.pages ?? []).filter(([, u]) => u !== page);
    const sizeOf = (p: string) => fmtSize(info?.get(p)?.size ?? use[rel(p)]?.size ?? (S.pending.get(p)?.file.size));
    const pool = () => [...new Set([...S.files.filter((f) => rel(f).startsWith("downloads/")), ...S.pending.keys()])].sort();
    const titles = () => { const m = new Map<string, string>(); for (const u of Object.values(use)) for (const [t, url] of u.pages) m.set(url, t); return m; };
    const metaOf = (p: string) => {
      const bits = [sizeOf(p)], o = elsewhere(p);
      if (S.pending.has(p)) bits.push("uploads when you save");
      else if (onPage(p)) bits.push("on this page");
      if (o.length) bits.push((onPage(p) ? "also on " : "on ") + o.map(([t]) => t).join(", "));
      else if (use[rel(p)] && !onPage(p) && !S.pending.has(p)) bits.push("not on any page yet");
      return bits.filter(Boolean).join(" · ");
    };
    const badge = (p: string) => el("span", { class: "ext" }, ext(p) || "file");

    const pick = el("input", { type: "file", class: "fd-input", tabindex: "-1", "aria-hidden": "true" }) as HTMLInputElement;
    pick.onchange = () => { const f = pick.files?.[0]; pick.value = ""; if (f) confirmStep({ kind: "upload", file: f }); };

    // Step one: upload something new, or choose a file the site already has.
    const chooseStep = () => {
      const drop = el("div", { class: "fd-drop" },
        el("strong", {}, "Upload a new file"),
        el("span", {}, "Drag it here, or"),
        button("Choose a file on this device", () => pick.click(), "primary"));
      drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
      drop.ondragleave = () => drop.classList.remove("over");
      drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); const f = e.dataTransfer?.files?.[0]; if (f) confirmStep({ kind: "upload", file: f }); };
      const q = el("input", { type: "search", class: "search", placeholder: "Search by file name or page", "aria-label": "Search the files on the site" }) as HTMLInputElement;
      const list = el("div", { class: "fd-list" });
      const draw = () => {
        const s = q.value.trim().toLowerCase(), T = titles();
        // A folder is named after the page it belongs to: teaching/l5-computer-science/sql-practice is "L5 Computer Science / sql-practice".
        const named = (dir: string) => { const parts = dir.split("/"); for (let i = parts.length; i > 0; i--) { const t = T.get(parts.slice(0, i).join("/") + "/"); if (t) return [t, ...parts.slice(i)].join(" / "); } return parts.join(" / "); };
        const label = (p: string) => named(rel(p).replace(/^downloads\//, "").replace(/\/[^/]*$/, ""));
        const mine = named(folder);
        const groups = new Map<string, string[]>([["On this page", []], [mine, []]]);
        for (const p of pool()) {
          if (s && !(rel(p) + " " + (use[rel(p)]?.pages ?? []).map(([t]) => t).join(" ")).toLowerCase().includes(s)) continue;
          const g = onPage(p) || S.pending.has(p) ? "On this page" : label(p);
          if (!groups.has(g)) groups.set(g, []);
          groups.get(g)!.push(p);
        }
        const first = ["On this page", mine];
        const ordered = [...first.map((g) => [g, groups.get(g)!] as const).filter(([, ps]) => ps.length),
          ...[...groups].filter(([g, ps]) => ps.length && !first.includes(g)).sort(([a], [b]) => a.localeCompare(b))];
        list.replaceChildren(...(ordered.length ? ordered.map(([g, ps]) => el("div", { class: "fd-group" }, el("h4", {}, g, el("span", {}, String(ps.length))),
          ...ps.map((p) => el("button", { class: "frow", type: "button", onclick: () => confirmStep({ kind: "link", path: p }) }, badge(p),
            el("span", { class: "fd-name" }, el("span", { class: "fname" }, base(p)), el("span", { class: "fd-meta" }, metaOf(p)))))))
          : [note(s ? `No file on the site matches “${q.value.trim()}”.` : "There are no files on the site yet.")]));
      };
      q.oninput = draw; draw();
      void fileUses().then((u) => { use = u; if (list.isConnected) draw(); });
      body.replaceChildren(drop, pick, el("h3", { class: "fd-h" }, "Or link a file already on the site"),
        el("p", { class: "fd-help" }, "Linking uses the file where it is. Nothing is copied, so every page that links it shows the same version."), q, list);
    };

    // Step two: check the choice, give it a title, and add it.
    const confirmStep = (c: Choice) => {
      let mode = c.kind, linkPath = c.kind === "link" ? c.path : "";
      let dup = "", dupDecided = false, clashPath = "", clash: "" | "replace" | "both" = "";
      const title = el("input", { type: "text", class: "search", placeholder: "Title shown on the page" }) as HTMLInputElement;
      const noteIn = el("input", { type: "text", class: "search", placeholder: "For example: Week 3 slides" }) as HTMLInputElement;
      const dir = el("input", { type: "text", class: "search", value: `downloads/${folder}/` }) as HTMLInputElement;
      const where = el("details", { class: "fd-where" }, el("summary", {}, "Where it is kept"), el("label", {}, "Folder, relative to the site", dir));
      const card = el("div", { class: "fd-card" }), warn = el("div", { class: "fd-warn", "aria-live": "polite" });
      const pub = el("p", { class: "fd-help" }, "Uploaded files are public once the site updates.");
      title.value = nice(c.kind === "link" ? c.path : c.file.name);
      const drawCard = () => {
        if (mode === "link") {
          card.replaceChildren(badge(linkPath), el("div", { class: "fd-name" }, el("strong", {}, base(linkPath)), el("span", { class: "fd-meta" }, metaOf(linkPath)),
            el("span", { class: "fd-meta" }, `Links to ${rel(linkPath)}, which is already on the site. Nothing is uploaded or copied.`)));
          where.hidden = true; pub.hidden = true;
          if (onPage(linkPath) && !dup) warn.replaceChildren(note("This file is already linked on this page. Adding it again gives it a second link.", "warn"));
        } else {
          const f = (c as { file: File }).file;
          card.replaceChildren(badge(f.name), el("div", { class: "fd-name" }, el("strong", {}, f.name), el("span", { class: "fd-meta" }, `${fmtSize(f.size)} · new, uploads when you save the page`)));
        }
      };
      const choice = (value: "replace" | "both", head: string, detail: string) => {
        const r = el("input", { type: "radio", name: "fd-clash", value, onchange: () => { clash = value; } });
        return el("label", { class: "fd-opt" }, r, el("span", {}, el("strong", {}, head), el("span", { class: "fd-meta" }, detail)));
      };
      const check = async (f: File) => {
        warn.replaceChildren(el("p", { class: "fd-help" }, "Checking whether this file is already on the site…"));
        try {
          const sha = await fileSha(f);
          for (const p of pool()) {
            const known = S.pending.has(p) ? await fileSha(S.pending.get(p)!.file) : info?.get(p)?.sha;
            if (known === sha) { dup = p; break; }
          }
        } catch { /* no way to compare: carry on by name */ }
        if (dup) {
          const on = (use[rel(dup)]?.pages ?? []).map(([t]) => t);
          warn.replaceChildren(el("div", { class: "note warn fd-dup" }, el("strong", {}, "This exact file is already on the site."),
            ` It is ${rel(dup)}${on.length ? `, on ${on.join(", ")}` : ""}. Linking that one keeps a single copy, so a later change shows up everywhere it is used.`,
            el("div", { class: "row" },
              button("Link to the one on the site", () => { if (title.value === nice(f.name)) title.value = nice(dup); mode = "link"; linkPath = dup; dupDecided = true; warn.replaceChildren(); drawCard(); }, "primary"),
              button("Upload a second copy", () => { dupDecided = true; warn.replaceChildren(el("p", { class: "fd-help" }, "A second copy will be uploaded. Changing one later will not change the other.")); }))));
          return;
        }
        const named = pool().filter((p) => base(p).toLowerCase() === f.name.toLowerCase());
        if (!named.length) { warn.replaceChildren(); return; }
        clashPath = named.find((p) => S.files.includes(p) && p.startsWith(full(dir.value.replace(/\/?$/, "/")))) ?? named[0]!;
        const on = (use[rel(clashPath)]?.pages ?? []).map(([t]) => t);
        warn.replaceChildren(el("div", { class: "note warn" }, el("strong", {}, `A different file called ${base(clashPath)} is already on the site.`),
          ` It is ${rel(clashPath)}${on.length ? `, on ${on.join(", ")}` : ""}. Is this a new version of it?`),
          el("div", { class: "fd-opts", role: "radiogroup", "aria-label": "What to do with the file already there" },
            choice("replace", "Yes: replace it", on.length > 1 || (on.length === 1 && on[0] !== titles().get(page ?? "\0")) ? `Every page that links it (${on.join(", ")}) will show this version.` : "Pages that link it will show this version."),
            choice("both", "No: keep both", "This one is saved as a separate file, and the one already there stays as it is.")));
      };
      const checking = mode === "upload" ? check((c as { file: File }).file) : Promise.resolve();
      const add = button("Add to the page", async () => {
        await checking;
        if (mode === "link") return finish({ title: title.value.trim(), path: rel(linkPath), note: noteIn.value.trim() });
        if (dup && !dupDecided) { warn.querySelector(".fd-dup")?.classList.add("ask"); return; }
        if (clashPath && !clash) { warn.querySelector(".fd-opts")?.classList.add("ask"); return; }
        const f = (c as { file: File }).file;
        let p = clash === "replace" ? clashPath : full(dir.value.replace(/\/?$/, "/") + f.name);
        if (clash !== "replace" && (S.files.includes(p) || S.pending.has(p))) p = dedupe(p, new Set([...S.files, ...S.pending.keys()]));
        S.pending.set(p, { file: f });
        finish({ title: title.value.trim(), path: rel(p), note: noteIn.value.trim() });
      }, "primary");
      drawCard();
      body.replaceChildren(card, warn, el("label", {}, "Title shown on the page", title), el("label", {}, "Note (optional)", noteIn), where, pub,
        el("div", { class: "row" }, add, button("Back", chooseStep)));
      title.focus(); title.select();
      title.onkeydown = noteIn.onkeydown = (e) => { if (e.key === "Enter") (add as HTMLButtonElement).click(); };
    };

    close = modal("Add a file", body, [button("Cancel", () => finish(null))]);
    chooseStep();
  });
}
