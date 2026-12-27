import { S, full, rel } from "./ctx.ts";
import { base, blobSha, breakable, dedupe, el, ext, fmtSize, hashDistance, isPicture, nameLikeness, pictureHash, readable, shingles, textLikeness, textOf } from "./util.ts";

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

/** What to add: for a picture, title is its description and note its caption. */
export type Picked = { title: string; path: string; note: string; as?: "picture" | "file" };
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

/** The bytes of a file on the site, from the published site or else the repository. */
async function bytesOf(p: string): Promise<Uint8Array | null> {
  const queued = S.pending.get(p);
  if (queued) return new Uint8Array(await queued.file.arrayBuffer());
  try { const r = await fetch(new URL(S.cfg.siteBase + rel(p), location.href)); if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch { /* not published yet */ }
  return (await S.store.read(p).catch(() => null))?.bytes ?? null;
}
const sigs = new Map<string, Promise<unknown>>();
/** Works something out about a file once per version, and keeps it for the session. */
function once<T>(kind: string, p: string, make: () => Promise<T>): Promise<T | null> {
  const key = kind + ":" + p + "@" + (S.store.info?.get(p)?.sha ?? (S.pending.has(p) ? "pending" : ""));
  if (!sigs.has(key)) sigs.set(key, make().catch(() => null));
  return sigs.get(key) as Promise<T | null>;
}
/** The text of a file on the site, as shingles. */
const signature = (p: string) => once("text", p, async () => { const b = await bytesOf(p); const t = b && (await textOf(b, p)); return t ? shingles(t) : null; });
/** How a picture on the site looks, as a fingerprint. */
const lookOf = (p: string) => once("look", p, async () => { const b = await bytesOf(p); return b ? pictureHash(new Blob([b as BlobPart], { type: p.toLowerCase().endsWith(".svg") ? "image/svg+xml" : "" })) : null; });

/** Files on the site that look like the same document as f, best first, each with the reasons. */
export async function similarTo(f: File, skip: Set<string>, sizeOf: (p: string) => number | undefined, max = 4): Promise<{ path: string; why: string[] }[]> {
  const pool = [...new Set([...S.files.filter((x) => rel(x).startsWith("downloads/")), ...S.pending.keys()])].filter((p) => !skip.has(p));
  const found = new Map<string, { score: number; why: string[] }>();
  const add = (p: string, score: number, why: string) => { const o = found.get(p) ?? { score: 0, why: [] }; o.score = Math.max(o.score, score); o.why.push(why); found.set(p, o); };
  for (const p of pool) {
    const n = nameLikeness(f.name, p), size = sizeOf(p), sameType = ext(p) === ext(f.name);
    if (n >= 0.75) add(p, n * 0.8, n === 1 ? "the same name apart from copy or version marks" : "a similar name");
    if (sameType && size != null && f.size > 10240 && Math.abs(size - f.size) / Math.max(size, f.size) < 0.02 && (n >= 0.4 || (!readable(f.name) && !isPicture(f.name)))) add(p, 0.45, "almost the same size");
  }
  // Pictures are compared by how they look, so a copy that was resized or saved again is found.
  if (isPicture(f.name)) {
    const mine = await pictureHash(f);
    const others = pool.filter((p) => isPicture(p) && (sizeOf(p) ?? 0) < 15e6).slice(0, 60);
    const looks = mine === null ? [] : await Promise.all(others.map(lookOf));
    others.forEach((p, i) => {
      const h = looks[i]; if (mine === null || h == null) return;
      const d = hashDistance(mine, h);
      if (d <= 5) add(p, 0.96 - d / 100, "looks like the same picture");
      else if (d <= 10) add(p, 0.6, "looks much like this picture");
    });
  }
  if (readable(f.name)) {
    const mine = shingles((await textOf(new Uint8Array(await f.arrayBuffer()), f.name)) ?? "");
    const same = pool.filter((p) => ext(p) === ext(f.name) && (sizeOf(p) ?? 0) < 8e6).slice(0, 40);
    const theirs = await Promise.all(same.map(signature));
    same.forEach((p, i) => {
      const l = theirs[i] ? textLikeness(mine, theirs[i]!) : 0;
      if (l >= 0.4) add(p, l, l > 0.97 ? "the same text" : `about ${Math.round(l * 100)}% of the text is the same`);
    });
  }
  return [...found].sort(([, a], [, b]) => b.score - a.score).slice(0, max).map(([path, o]) => ({ path, why: o.why.sort((a, b) => (/text/.test(b) ? 1 : 0) - (/text/.test(a) ? 1 : 0)) }));
}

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
 * first: a file dropped on the page, which skips the first step.
 * opts.picture: asked for a picture, so only pictures are listed.
 * A picture can go in as a picture shown in the page (the default) or as a download card.
 */
export function fileDialog(folder: string, page: string | null = null, text = "", first?: File, opts: { picture?: boolean } = {}): Promise<Picked | null> {
  return new Promise((resolve) => {
    let close = () => {};
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") finish(null); };
    const finish = (v: Picked | null) => { document.removeEventListener("keydown", onKey); close(); resolve(v); };
    document.addEventListener("keydown", onKey);
    let use: Record<string, Use> = {};
    void fileUses().then((u) => { use = u; });   // also when a dropped file skips the list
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
    // A picture is shown small in place of its badge, from the site or, if uploading, from this device.
    const thumb = (p: string, big = false) => {
      const box = el("span", { class: "thumb" + (big ? " big" : "") });
      const img = el("img", { alt: "", loading: "lazy", decoding: "async" }) as HTMLImageElement;
      const q = S.pending.get(p);
      img.src = q ? URL.createObjectURL(q.file) : new URL(S.cfg.siteBase + rel(p), location.href).href;
      img.onerror = () => box.replaceWith(badge(p));
      box.append(img); return box;
    };
    const mark = (p: string) => (isPicture(p) ? thumb(p) : badge(p));

    const pick = el("input", { type: "file", class: "fd-input", tabindex: "-1", "aria-hidden": "true", ...(opts.picture ? { accept: "image/*" } : {}) }) as HTMLInputElement;
    pick.onchange = () => { const f = pick.files?.[0]; pick.value = ""; if (f) confirmStep({ kind: "upload", file: f }); };

    // Step one: upload something new, or choose a file the site already has.
    const chooseStep = () => {
      const drop = el("div", { class: "fd-drop" },
        el("strong", {}, opts.picture ? "Upload a new picture" : "Upload a new file"),
        el("span", {}, "Drag it here, or"),
        button(opts.picture ? "Choose a picture on this device" : "Choose a file on this device", () => pick.click(), "primary"));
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
          if (opts.picture && !isPicture(p)) continue;
          if (s && !(rel(p) + " " + (use[rel(p)]?.pages ?? []).map(([t]) => t).join(" ")).toLowerCase().includes(s)) continue;
          const g = onPage(p) || S.pending.has(p) ? "On this page" : label(p);
          if (!groups.has(g)) groups.set(g, []);
          groups.get(g)!.push(p);
        }
        const first = ["On this page", mine];
        const ordered = [...first.map((g) => [g, groups.get(g)!] as const).filter(([, ps]) => ps.length),
          ...[...groups].filter(([g, ps]) => ps.length && !first.includes(g)).sort(([a], [b]) => a.localeCompare(b))];
        list.replaceChildren(...(ordered.length ? ordered.map(([g, ps]) => el("div", { class: "fd-group" }, el("h4", {}, g, el("span", {}, String(ps.length))),
          ...ps.map((p) => el("button", { class: "frow", type: "button", onclick: () => confirmStep({ kind: "link", path: p }) }, mark(p),
            el("span", { class: "fd-name" }, el("span", { class: "fname" }, ...breakable(base(p))), el("span", { class: "fd-meta" }, metaOf(p)))))))
          : [note(s ? `No ${opts.picture ? "picture" : "file"} on the site matches “${q.value.trim()}”.` : `There are no ${opts.picture ? "pictures" : "files"} on the site yet.`)]));
      };
      if (opts.picture) q.placeholder = "Search by picture name or page";
      q.oninput = draw; draw();
      void fileUses().then((u) => { use = u; if (list.isConnected) draw(); });
      body.replaceChildren(drop, pick, el("h3", { class: "fd-h" }, opts.picture ? "Or use a picture already on the site" : "Or link a file already on the site"),
        el("p", { class: "fd-help" }, "Linking uses the file where it is. Nothing is copied, so every page that links it shows the same version."), q, list);
    };

    // Step two: check the choice, give it a title, and add it.
    const confirmStep = (c: Choice) => {
      let mode = c.kind, linkPath = c.kind === "link" ? c.path : "";
      let dup = "", dupDecided = false, named = "", namedDecided = false, target: string | null = null;
      const title = el("input", { type: "text", class: "search", placeholder: "Title shown on the page" }) as HTMLInputElement;
      const noteIn = el("input", { type: "text", class: "search", placeholder: "For example: Week 3 slides" }) as HTMLInputElement;
      const dir = el("input", { type: "text", class: "search", value: `downloads/${folder}/` }) as HTMLInputElement;
      const where = el("details", { class: "fd-where" }, el("summary", {}, "Where it is kept"), el("label", {}, "Folder, relative to the site", dir));
      const card = el("div", { class: "fd-card" });
      const dupBox = el("div", { class: "fd-warn", "aria-live": "polite" }), namedBox = el("div", { class: "fd-warn" }), simBox = el("div", { class: "fd-warn" }), targetBox = el("div", { class: "fd-warn", "aria-live": "polite" });
      const pub = el("p", { class: "fd-help" }, "Uploaded files are public once the site updates.");
      const file = c.kind === "upload" ? c.file : null;
      const chosenName = c.kind === "link" ? c.path : c.file.name;
      // A camera's or the clipboard's name says nothing about the picture, so it is not offered as a description.
      const camera = (n: string) => /^(img|dsc|pxl|screenshot|screen shot|image|photo|pasted)[\s_-]?\d/i.test(base(n));
      let asPicture = isPicture(chosenName);
      title.value = asPicture && camera(chosenName) ? "" : nice(chosenName);
      const titleText = el("span", {}), noteText = el("span", {});
      const altHelp = el("p", { class: "fd-help" }, "Say what the picture shows that matters on this page, for someone who cannot see it. Leave it empty only if the picture is decoration.");
      const asBox = el("div", { class: "fd-opts fd-as", role: "radiogroup", "aria-label": "How it appears on the page" });
      const relabel = () => {
        titleText.textContent = asPicture ? "Description, for people who cannot see it" : "Title shown on the page";
        title.placeholder = asPicture ? "For example: The class timeline of the web, drawn on the whiteboard" : "Title shown on the page";
        noteText.textContent = asPicture ? "Caption under the picture (optional)" : "Note (optional)";
        noteIn.placeholder = asPicture ? "For example: Week 3, halfway through" : "For example: Week 3 slides";
        altHelp.hidden = !asPicture;
        add.textContent = asPicture ? "Add the picture" : "Add to the page";
        const h = body.closest(".sheet")?.querySelector("h2"); if (h) h.textContent = asPicture ? "Add a picture" : "Add a file";
      };
      const asChoice = (value: "picture" | "file", head: string, detail: string) =>
        el("label", { class: "fd-opt" }, el("input", { type: "radio", name: "fd-as", value, ...(asPicture === (value === "picture") ? { checked: "" } : {}), onchange: () => { asPicture = value === "picture"; relabel(); drawCard(); } }),
          el("span", {}, el("strong", {}, head), el("span", { class: "fd-meta" }, detail)));
      const drawAs = (p: string) => {
        if (!isPicture(p)) { asPicture = false; asBox.replaceChildren(); return; }
        asBox.replaceChildren(asChoice("picture", "Show it in the page", "The picture appears here, with its caption."), asChoice("file", "Offer it as a download", "A card with its name and a download button."));
      };
      const pagesOf = (p: string) => (use[rel(p)]?.pages ?? []).map(([t]) => t);
      const onText = (p: string) => { const on = pagesOf(p); return on.length ? `, on ${on.join(", ")}` : ""; };
      const linkTo = (p: string) => { if (file && title.value === nice(file.name)) title.value = nice(p); mode = "link"; linkPath = p; for (const b of [dupBox, namedBox, simBox, targetBox]) b.replaceChildren(); drawAs(p); relabel(); drawCard(); };
      const drawCard = () => {
        if (mode === "link") {
          card.replaceChildren(asPicture ? thumb(linkPath, true) : badge(linkPath), el("div", { class: "fd-name" }, el("strong", {}, base(linkPath)), el("span", { class: "fd-meta" }, metaOf(linkPath)),
            el("span", { class: "fd-meta" }, `Links to ${rel(linkPath)}, which is already on the site. Nothing is uploaded or copied.`)));
          where.hidden = true; pub.hidden = true;
          if (onPage(linkPath)) dupBox.replaceChildren(note("This file is already linked on this page. Adding it again gives it a second link.", "warn"));
        } else {
          const preview = asPicture ? el("span", { class: "thumb big" }, el("img", { alt: "", src: URL.createObjectURL(file!) })) : badge(file!.name);
          card.replaceChildren(preview, el("div", { class: "fd-name" }, el("strong", {}, file!.name), el("span", { class: "fd-meta" }, `${fmtSize(file!.size)} · new, uploads when you save the page`)));
        }
      };
      // Replacing keeps the old file's name and address, so every link to it keeps working and shows the new version.
      const replace = (p: string | null) => {
        target = p;
        for (const r of namedBox.querySelectorAll<HTMLInputElement>("input[type=radio]")) r.checked = p !== null && p === named && r.value === "replace";
        if (p && p !== named) namedDecided = true;
        targetBox.replaceChildren(...(p && p !== named ? [el("div", { class: "note good" }, el("strong", {}, `This will replace ${base(p)}.`),
          ` It keeps that name and address (${rel(p)}), so every page that links it${onText(p)} shows the new version.`,
          el("div", { class: "row" }, button("Undo", () => { namedDecided = false; replace(null); })))] : []));
      };
      const choice = (value: "replace" | "both", head: string, detail: string) =>
        el("label", { class: "fd-opt" }, el("input", { type: "radio", name: "fd-clash", value, onchange: () => { namedDecided = true; replace(value === "replace" ? named : null); } }),
          el("span", {}, el("strong", {}, head), el("span", { class: "fd-meta" }, detail)));

      // 1. The same bytes already on the site (Git's name for the contents is the same).
      const checkCopy = async (f: File) => {
        dupBox.replaceChildren(el("p", { class: "fd-help" }, "Checking whether this file is already on the site…"));
        try {
          const sha = await fileSha(f);
          for (const p of pool()) if ((S.pending.has(p) ? await fileSha(S.pending.get(p)!.file) : info?.get(p)?.sha) === sha) { dup = p; break; }
        } catch { /* no way to compare bytes: the name and likeness checks still run */ }
        dupBox.replaceChildren();
        if (!dup) return;
        dupBox.append(el("div", { class: "note warn fd-dup" }, el("strong", {}, "This exact file is already on the site."),
          ` It is ${rel(dup)}${onText(dup)}. Linking that one keeps a single copy, so a later change shows up everywhere it is used.`,
          el("div", { class: "row" },
            button("Link to the one on the site", () => { dupDecided = true; linkTo(dup); }, "primary"),
            button("Upload a second copy", () => { dupDecided = true; dupBox.replaceChildren(el("p", { class: "fd-help" }, "A second copy will be uploaded. Changing one later will not change the other.")); }))));
      };
      // 2. A different file with the same name.
      const checkName = (f: File) => {
        const same = pool().filter((p) => p !== dup && base(p).toLowerCase() === f.name.toLowerCase());
        if (!same.length) return;
        named = same.find((p) => S.files.includes(p) && p.startsWith(full(dir.value.replace(/\/?$/, "/")))) ?? same[0]!;
        const on = pagesOf(named);
        namedBox.replaceChildren(el("div", { class: "note warn" }, el("strong", {}, `A different file called ${base(named)} is already on the site.`),
          ` It is ${rel(named)}${onText(named)}. Is this a new version of it?`),
          el("div", { class: "fd-opts", role: "radiogroup", "aria-label": "What to do with the file already there" },
            choice("replace", "Yes: replace it", on.length ? `It keeps its name, so every page that links it (${on.join(", ")}) shows this version.` : "It keeps its name, so any page that links it shows this version."),
            choice("both", "No: keep both", "This one is saved as a separate file, and the one already there stays as it is.")));
      };
      // 3. Files that look like the same document: a similar name, almost the same size, or much of the same text.
      const checkLikeness = async (f: File) => {
        simBox.replaceChildren(el("p", { class: "fd-help" }, "Looking for similar files on the site…"));
        const found = await similarTo(f, new Set([dup, named].filter(Boolean)), (p) => info?.get(p)?.size ?? use[rel(p)]?.size ?? S.pending.get(p)?.file.size).catch(() => []);
        if (mode === "link") return;
        if (!found.length) { simBox.replaceChildren(); return; }
        simBox.replaceChildren(el("h4", { class: "fd-subh" }, "Similar files already on the site"),
          el("p", { class: "fd-help" }, "If one of these is the same document, link it or replace it, and the site keeps one copy."),
          ...found.map(({ path: p, why }) => el("div", { class: "fd-sim" }, mark(p),
            el("div", { class: "fd-name" }, el("span", { class: "fname" }, ...breakable(base(p))), el("span", { class: "fd-meta" }, [why.join(", "), sizeOf(p), ...(pagesOf(p).length ? [`on ${pagesOf(p).join(", ")}`] : [])].filter(Boolean).join(" · "))),
            el("div", { class: "fd-sim-acts" }, button("Link this instead", () => linkTo(p), "quiet"), button("Replace it", () => replace(p), "quiet")))));
      };
      const checking = file ? (async () => { await checkCopy(file); if (mode === "upload") checkName(file); })() : Promise.resolve();
      if (file) void checking.then(() => { if (mode === "upload" && !dup) void checkLikeness(file); });

      const add = button("Add to the page", async () => {
        await checking;
        const as = asPicture ? "picture" as const : "file" as const;
        if (mode === "link") return finish({ title: title.value.trim(), path: rel(linkPath), note: noteIn.value.trim(), as });
        if (dup && !dupDecided) { dupBox.querySelector(".fd-dup")?.classList.add("ask"); return; }
        if (named && !namedDecided) { namedBox.querySelector(".fd-opts")?.classList.add("ask"); return; }
        let p = target ?? full(dir.value.replace(/\/?$/, "/") + file!.name);
        if (!target && (S.files.includes(p) || S.pending.has(p))) p = dedupe(p, new Set([...S.files, ...S.pending.keys()]));
        S.pending.set(p, { file: file! });
        finish({ title: title.value.trim(), path: rel(p), note: noteIn.value.trim(), as });
      }, "primary");
      drawAs(chosenName); relabel(); drawCard();
      body.replaceChildren(card, dupBox, namedBox, targetBox, simBox, asBox, el("label", {}, titleText, title), altHelp, el("label", {}, noteText, noteIn), where, pub,
        el("div", { class: "row" }, add, button("Back", chooseStep)));
      title.focus(); title.select();
      title.onkeydown = noteIn.onkeydown = (e) => { if (e.key === "Enter") (add as HTMLButtonElement).click(); };
    };

    close = modal(opts.picture ? "Add a picture" : "Add a file", body, [button("Cancel", () => finish(null))]);
    if (first) confirmStep({ kind: "upload", file: first }); else chooseStep();
  });
}
