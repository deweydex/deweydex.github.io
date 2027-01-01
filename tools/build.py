"""Build the one-page site from content/ into public/index.html. Run: python3 tools/build.py
content/index.md is the whole front page. Each ## heading in it becomes a section and a link target.
Blocks are directives, see docs/blocks.md:  ::file{title="..." path="..."}   :::callout{type="tip"} ... :::"""
import re, html, json, yaml, markdown, shutil, os, pathlib
from urllib.parse import unquote
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT, PUBLIC = ROOT / "content", ROOT / "public"
SITE = yaml.safe_load((CONTENT / "_site.yaml").read_text())
esc = html.escape

def parse(path):
    text = path.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n?", text, re.S)
    return (yaml.safe_load(m.group(1)) or {}, text[m.end():]) if m else ({}, text)

FILES = {}  # published path -> True, for files that need a viewer page
KINDS = {"pdf":"PDF","docx":"Word","zip":"ZIP","tex":"TeX","md":"Markdown","py":"Python","html":"HTML","css":"CSS","js":"JS","txt":"Text","ipynb":"Notebook","csv":"CSV","json":"JSON"}
TEXT = {"tex","md","py","html","css","js","txt","csv","json"}
LIVE = {"html"}  # opens as a page
# the colour of each kind of file's label
EXT_HUE = {"pdf": "rose", "docx": "sky", "doc": "sky", "pptx": "tangerine", "ppt": "tangerine", "xlsx": "sage", "csv": "sage",
           **{x: "lilac" for x in ("ipynb", "py", "js", "html", "css", "json", "tex", "md", "txt", "png", "jpg", "jpeg", "svg", "gif")}}
CURRENT = ["?"]
def fail(msg):
    raise SystemExit(f"Build stopped. {msg}")
def need(href):
    if not href.startswith("http") and not (CONTENT / href).exists():
        fail(f"{CURRENT[0]} points at a file that is not in the project: {href}")
def fsize(href):
    p = CONTENT / href
    need(href)
    n = p.stat().st_size
    return ("under 1 KB" if n < 1024 else f"{n/1024:.0f} KB") if n < 1024*1024 else f"{n/1048576:.1f} MB"
def viewer_path(href): return "view/" + href + ".html"
def file_row(title, href, note="", compact=False):
    need(href)
    ext = href.rsplit(".", 1)[-1].lower() if "." in href else ""
    kind = KINDS.get(ext, ext.upper() or "File")
    size = fsize(href) if not href.startswith("http") else ""
    meta = " &middot; ".join(x for x in [esc(note) if note else "", size] if x)
    acts = []
    if ext == "pdf":
        acts.append(f"<a class='act out' href='{esc(href)}' target='_blank' rel='noopener'>View</a>")
    elif ext in LIVE:
        acts.append(f"<a class='act out' href='{esc(href)}' target='_blank' rel='noopener'>Open</a>")
        acts.append(f"<a class='act' href='{esc(viewer_path(href))}'>View code</a>"); FILES[href] = True
    elif ext in TEXT:
        acts.append(f"<a class='act' href='{esc(viewer_path(href))}'>View</a>"); FILES[href] = True
    acts.append(f"<a class='act dl' href='{esc(href)}' download>Download</a>")
    name = f"<strong>{esc(title)}</strong>" if title else ""
    return (f"<div class='file{' compact' if compact else ''}'><span class='ext' data-hue='{EXT_HUE.get(ext, 'straw')}'>{esc(kind)}</span>"
            f"<div class='meta'>{name}<span class='n'>{meta}</span></div><div class='acts'>{''.join(acts)}</div></div>")

def sheet(m):
    t, pdf, tex, outline = [p.strip() for p in m.group(1).split("|")]
    return (f"<div class='sheet'><h4>{esc(t)}</h4><p>{esc(outline)}</p>"
            f"{file_row('', pdf, '', True)}{file_row('', tex, '', True)}</div>")

ATTR = re.compile(r"""([A-Za-z_][\w.-]*)(?:=(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`}]+)))?""")
def attrs_of(text):
    out = {}
    for m in ATTR.finditer(text or ""):
        v = m.group(2) if m.group(2) is not None else m.group(3) if m.group(3) is not None else m.group(4) or ""
        out[m.group(1)] = html.unescape(v)
    return out

def blocks(body):
    """Directives: ::name{key="value"} for one-line blocks, :::name{...} ... ::: for blocks with a body."""
    def leaf(m):
        name, a = m.group(1), attrs_of(m.group(2))
        g = lambda k: a.get(k, "")
        if name == "file":
            if not g("path").startswith("http"):
                return file_row(g("title"), g("path"), g("note"))
            return (f"<a class='card file' href='{esc(g('path'))}' rel='noopener' target='_blank'><span class='k'>Download</span>"
                    f"<strong>{esc(g('title'))}</strong><span class='n'>{esc(g('note'))}</span></a>")
        if name == "link":
            ext = " rel='noopener' target='_blank'" if g("url").startswith("http") else ""
            return (f"<a class='card link' href='{esc(g('url'))}'{ext}><span class='k'>Open</span>"
                    f"<strong>{esc(g('title'))}</strong><span class='n'>{esc(g('note'))}</span></a>")
        if name == "sheet":
            return (f"<div class='sheet'><h4>{esc(g('title'))}</h4><p>{esc(g('outline'))}</p>"
                    f"{file_row('', g('pdf'), '', True)}{file_row('', g('tex'), '', True)}</div>")
        if name == "pdf":
            need(g("path"))
            return (f"<figure class='pdf'><iframe src='{esc(g('path'))}' title='{esc(g('title'))}' loading='lazy'></iframe>"
                    f"<figcaption><a href='{esc(g('path'))}'>{esc(g('title'))}</a></figcaption></figure>")
        if name == "button":
            return f"<p><a class='act dl-btn' href='{esc(g('url'))}' target='_blank' rel='noopener'>{esc(g('label'))}</a></p>"
        fail(f"{CURRENT[0]} uses a block this site does not know: ::{name}")
    body = re.sub(r"^::([a-z]+)\{(.*)\}[ \t]*$", leaf, body, flags=re.M)
    # blocks with a body, innermost first so that one can hold another
    pat = re.compile(r"^(:{3,})([a-z]+)(?:\{([^\n]*)\})?[ \t]*\n((?:(?!^:{3,}[a-z]).)*?)\n\1[ \t]*$", re.M | re.S)
    def container(m):
        name, a, inner = m.group(2), attrs_of(m.group(3)), m.group(4)
        if name == "callout":
            kind = a.get("type", "note")
            if kind not in ("note", "tip", "info", "warning"): kind = "note"
            hue = {"tip": "sage", "info": "sky", "warning": "straw"}.get(kind, "lilac")
            return f"<aside class='callout {kind}' data-hue='{hue}' markdown='1'>\n\n{inner}\n\n</aside>"
        if name == "details":
            return f"<details markdown='1'><summary>{esc(a.get('title', ''))}</summary>\n\n{inner}\n\n</details>"
        fail(f"{CURRENT[0]} uses a block this site does not know: :::{name}")
    while True:
        new_body = pat.sub(container, body)
        if new_body == body: break
        body = new_body
    return body

# Python-Markdown nests a list only when it is indented four spaces, but the editor writes a list
# inside a list indented by the width of its parent's marker: two spaces under "- ", three under
# "1. ". So each level of a list, and the paragraphs that continue an item, are re-indented to
# four spaces per level before rendering. Files written either way give the same page.
LIST_ITEM = re.compile(r"^( *)([-*+]|\d+[.)])( +|$)")
FENCE = re.compile(r"^ *(```+|~~~+)")
def deepen_lists(md):
    out, items, fence, shift = [], [], None, 0   # items: (source indent, source content column) per open level
    for line in md.split("\n"):
        if fence:   # inside a code fence: move it as far as its opening line moved, nothing else
            out.append(" " * shift + line if shift >= 0 else line[min(-shift, len(line) - len(line.lstrip(" "))):])
            f = FENCE.match(line)
            if f and f.group(1)[0] == fence[0] and len(f.group(1)) >= len(fence): fence = None
            continue
        indent = len(line) - len(line.lstrip(" "))
        m = LIST_ITEM.match(line)
        if m:
            while items and indent < items[-1][0]: items.pop()
            if items and indent < items[-1][1]: items.pop()   # a sibling, not a child, of the last item
            items.append((indent, indent + len(m.group(2)) + max(1, len(m.group(3)))))
            new = " " * (4 * (len(items) - 1)) + line.lstrip(" ")
        elif not line.strip():
            new = line                      # a blank line leaves the list open
        elif indent == 0 or not items:
            items, new = [], line           # anything at the margin ends the list
        else:                               # a paragraph, fence or quote continuing an item
            level = sum(1 for _, col in items if indent >= col)
            new = " " * (4 * level) + line.lstrip(" ") if level else line
        out.append(new)
        f = FENCE.match(line)
        if f:
            fence, shift = f.group(1), (len(new) - len(new.lstrip(" "))) - indent
    return "\n".join(out)

# A paragraph holding only a picture becomes a figure: ![description](downloads/x.jpg "Caption")
# shows the picture with the caption under it. The description stays as the picture's alt text,
# for screen readers and for anyone whose browser cannot show it. A picture in a sentence stays inline.
def sized(body_html):
    """A width after the description, as Obsidian writes it (![A map|400](map.png), or |400x300),
    becomes the picture's width and height; the description is left without it."""
    def one(m):
        tag = m.group(0)
        a = re.search(r'\balt="([^"]*)"', tag)
        s = a and re.fullmatch(r"([\s\S]*?)\|([1-9]\d{0,3})(?:x([1-9]\d{0,3}))?", a.group(1))
        if not s:
            return tag
        wh = f' width="{s.group(2)}"' + (f' height="{s.group(3)}"' if s.group(3) else "")
        return tag[:a.start()] + f'alt="{s.group(1)}"{wh}' + tag[a.end():]
    return re.sub(r"<img\b[^>]*>", one, body_html)

def figures(body_html):
    def fig(m):
        a = dict(re.findall(r'(\w+)="([^"]*)"', m.group(1)))
        cap = f"<figcaption>{a['title']}</figcaption>" if a.get("title") else ""
        wh = "".join(f' {k}="{a[k]}"' for k in ("width", "height") if a.get(k))
        return (f"<figure class='pic'><img src=\"{a.get('src', '')}\" alt=\"{a.get('alt', '')}\"{wh} loading=\"lazy\" decoding=\"async\">{cap}</figure>")
    return re.sub(r"<p>\s*<img\b([^>]*?)\s*/?>\s*</p>", fig, sized(body_html))

def render(body):
    return figures(markdown.markdown(deepen_lists(blocks(body)), extensions=["tables", "fenced_code", "md_in_html", "attr_list", "toc", "pymdownx.arithmatex"],
                             extension_configs={"pymdownx.arithmatex": {"generic": True}}))

CSS = """
:root{--ink:#261D31;--paper:#EEE7ED;--muted:#594D66;--line:#DDD3DE;--rim:#C2B4C6;--card:#F7F2F6;--a:#266186;--accent:var(--a);--disc:68%;color-scheme:light;
--tangerine:#EEAE82;--tangerine-soft:#F5E2D6;--tangerine-deep:#7F4D28;--tangerine-night:#3B2A1E;--sky:#9CC3E0;--sky-soft:#D7E9F6;--sky-deep:#266186;--sky-night:#1F303C;
--lilac:#C6B5DC;--lilac-soft:#EAE2F5;--lilac-deep:#664E81;--lilac-night:#312A3B;--sage:#9ECAB1;--sage-soft:#D8ECE0;--sage-deep:#27694A;--sage-night:#1F3328;
--straw:#EDD670;--straw-soft:#F8EEC0;--straw-deep:#755411;--straw-night:#382C11;--rose:#E0AFB6;--rose-soft:#F7DFE3;--rose-deep:#834552;--rose-night:#3C272B;
--text-size:21px;--leading:1.75;--tracking:normal;--word-gap:normal;--measure:35rem;--font-body:Literata,Georgia,serif;--font-head:"Young Serif",Georgia,serif;--font-ui:"Atkinson Next",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--font-code:"Atkinson Mono",ui-monospace,Menlo,Consolas,monospace}
@media(max-width:40rem){:root{--text-size:19.5px;--leading:1.7}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
html{font-size:var(--text-size)}body{margin:0;background:var(--paper);color:var(--ink);font:1rem/var(--leading) var(--font-body);letter-spacing:var(--tracking);word-spacing:var(--word-gap)}
a{color:var(--accent)}
header.top{position:sticky;top:0;z-index:10;background:var(--paper);border-bottom:1px solid var(--line)}
@media(max-width:34rem){header.top{position:static}section{scroll-margin-top:1rem}}
.wrap{max-width:calc(var(--measure) + 2rem);margin:0 auto;padding:0 1rem}
header.top .wrap{display:flex;flex-wrap:wrap;gap:.2rem 1.2rem;align-items:center;padding:.7rem 1rem;max-width:max(calc(var(--measure) + 2rem),50rem)}
.brand{font-size:1.1rem;color:var(--ink);text-decoration:none;margin-right:auto}
header.top nav{display:flex;flex-wrap:wrap;gap:.1rem 1.1rem}
header.top nav a{color:var(--ink);text-decoration:none;font-size:.95rem;padding:.15rem 0;border-bottom:2px solid transparent}
header.top nav a:hover,header.top nav a.on{color:var(--accent);border-bottom-color:var(--accent)}
main{overflow-wrap:break-word}main a,main :not(pre)>code{overflow-wrap:anywhere}
section{scroll-margin-top:5.5rem;padding-top:1rem}section+section{border-top:1px solid var(--line);margin-top:2.5rem}
h1{font-weight:normal;font-size:2rem;line-height:1.2;margin:2.2rem 0 .4rem}
h2{font-weight:normal;font-size:1.55rem;line-height:1.3;margin:1.2rem 0 .6rem}h3{font-weight:normal;font-size:1.25rem;line-height:1.35;margin:2rem 0 .3rem;color:var(--accent)}
h4{font-size:1.05rem;margin:1.6rem 0 .1rem}h4+p em{color:var(--muted)}
.lede{color:var(--muted);font-size:1.1rem;margin-top:0}
a.card{display:grid;gap:.1rem;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:6px;padding:.7rem 1rem;margin:.8rem 0;color:var(--ink);text-decoration:none}
a.card .k{font:600 .78rem var(--font-ui);letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}a.card .n{color:var(--muted);font-size:.95rem}
.callout{border-left:4px solid var(--accent);background:var(--card);padding:.7rem 1rem;margin:1.2rem 0;border-radius:0 6px 6px 0}
.callout::before{content:"Note";display:block;font:600 .8rem var(--font-ui);letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.callout.tip{border-left-color:#2f7d4f}.callout.tip::before{content:"Tip";color:#2f7d4f}
.callout.info{border-left-color:#2b6cb0}.callout.info::before{content:"Information";color:#2b6cb0}
.callout.warning{border-left-color:#b7791f}.callout.warning::before{content:"Warning";color:#b7791f}
.callout>p:last-child{margin-bottom:0}
a.dl-btn{background:var(--accent);color:var(--paper);min-height:2.75rem;padding:0 1.3rem}a.dl-btn::after{content:" ↗"}
details{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:.1rem 1rem;margin:1rem 0}summary{cursor:pointer;min-height:2.4rem;display:flex;align-items:center;font-weight:600}
.pdf iframe{width:100%;height:32rem;border:1px solid var(--line);border-radius:6px;background:#fff}
table{border-collapse:collapse;width:100%;display:block;overflow-x:auto}td,th{border:1px solid var(--line);padding:.4rem .7rem;text-align:left}
pre{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:.8rem;overflow:auto;font-family:var(--font-code);font-size:.88rem}img{max-width:100%;height:auto}
figure.pic{margin:1.8rem 0;text-align:center}figure.pic img{display:inline-block;vertical-align:top;border-radius:6px}
figure.pic figcaption{margin:.6rem auto 0;max-width:34rem;font:.88rem/1.45 var(--font-ui);color:var(--muted)}
:root[data-theme=dark] main img{background:#fbfaf7;border-radius:4px}:root[data-theme=dark] figure.pic img[src$=".svg"]{padding:.6rem}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) main img{background:#fbfaf7;border-radius:4px}:root:not([data-theme=light]) figure.pic img[src$=".svg"]{padding:.6rem}}
.find{margin:1rem 0 1.6rem;padding:.8rem 1rem;background:var(--card);border:1px solid var(--line);border-radius:8px}.find label{display:block;font:600 .9rem var(--font-ui);color:var(--muted);margin-bottom:.35rem}.find input{width:100%;font:inherit;font-size:1rem;padding:.55rem .7rem;border:1px solid var(--line);border-radius:6px;background:var(--paper);color:var(--ink)}.find-n{margin:.45rem 0 0;color:var(--muted);font-size:.93rem}.find-n:empty{display:none}.find details{background:none;border:0;padding:0;margin:.5rem 0 0}.find summary{min-height:2.2rem;font-weight:normal;color:var(--accent)}.find ol{margin:.3rem 0 .2rem;padding-left:1.4rem;columns:2 13rem;column-gap:1.5rem}.find li{break-inside:avoid;margin:.15rem 0}mark.hit{background:#ffe58a;color:#1B2A4A;border-radius:2px;padding:0 .1em}[hidden]{display:none!important}
.kids{list-style:none;padding:0;margin:1rem 0 1.6rem;display:grid;gap:.5rem}.kids li{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:6px;padding:.55rem .9rem}.kids a{font-weight:600}.kids .n{display:block;color:var(--muted);font-size:.93rem}
.sheet{border-top:1px solid var(--line);padding:.2rem 0 .6rem}.sheet h4{margin:1rem 0 .2rem}.sheet p{margin:.2rem 0}.crumb{margin:1.4rem 0 0;font-size:.95rem}
.file .meta{min-width:0;overflow-wrap:anywhere}
.file{display:grid;grid-template-columns:auto 1fr;gap:.2rem .8rem;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:.7rem .9rem;margin:.6rem 0}
.file.compact{padding:.45rem .7rem;margin:.35rem 0}
.file .ext{grid-row:1;min-width:3.6rem;text-align:center;font:600 .76rem/1 var(--font-ui);letter-spacing:.06em;text-transform:uppercase;color:var(--accent);border:1.5px solid var(--accent);border-radius:6px;padding:.45rem .3rem}
.file .meta{display:grid;min-width:0}.file .meta strong{font-weight:600}.file .n{color:var(--muted);font-size:.9rem}
.file .acts{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.5rem}
.file.compact .acts{grid-column:3;grid-row:1}.file.compact{grid-template-columns:auto 1fr auto}
a.act,button.act{display:inline-flex;align-items:center;min-height:2.4rem;padding:0 .9rem;border:1px solid var(--accent);border-radius:999px;color:var(--accent);text-decoration:none;font:600 .9rem var(--font-ui)}
a.act.dl{background:var(--accent);color:var(--paper)}a.act.dl::before{content:"↓ "}a.act.out::after{content:" ↗"}
a.act:hover,a.act:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
@media(min-width:34rem){.file .acts{grid-column:3;grid-row:1}.file{grid-template-columns:auto 1fr auto}}
.src{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:.9rem;overflow:auto;font:.85rem/1.5 var(--font-code);white-space:pre;tab-size:4}
.bar{display:flex;flex-wrap:wrap;gap:.5rem;margin:1rem 0}button.act{background:none;cursor:pointer;color:var(--accent)}
.katex-display{overflow-x:auto;overflow-y:hidden}
footer{border-top:1px solid var(--line);margin-top:4rem;padding:1.5rem 0;color:var(--muted);font-size:.9rem}
.look-btn{display:inline-flex;align-items:center;gap:.4rem;min-height:2.4rem;padding:0 .8rem;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);font:600 .85rem var(--font-ui);cursor:pointer}
.look-btn [aria-hidden]{font:700 1rem Georgia,serif;color:var(--accent)}.look-btn[aria-expanded=true]{border-color:var(--accent)}
.look{position:fixed;z-index:70;top:4.2rem;right:1rem;width:min(24rem,calc(100vw - 2rem));max-height:calc(100vh - 5.2rem);overflow:auto;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:10px;box-shadow:0 10px 30px rgb(0 0 0/.18);padding:.4rem 1.1rem 1rem;font:.9rem/1.45 var(--font-ui);letter-spacing:normal;word-spacing:normal}
@media(max-width:34rem){.look{top:.5rem;left:.5rem;right:.5rem;width:auto;max-height:calc(100vh - 1rem)}}
.look-head{display:flex;align-items:center;justify-content:space-between;position:sticky;top:-.4rem;background:var(--card);padding:.5rem 0 .3rem;margin:0 0 .2rem}
.look h2{font:600 1.1rem var(--font-ui);margin:0}.look-x{font:1.5rem/1 var(--font-ui);width:2.4rem;height:2.4rem;border:0;border-radius:6px;background:none;color:var(--ink);cursor:pointer}
.look-note{color:var(--muted);margin:0 0 .4rem}
.look fieldset{border:0;border-top:1px solid var(--line);margin:0;padding:.6rem 0 .7rem}.look legend{font-weight:600;padding:0 .4rem 0 0}
.look .seg{display:flex;flex-wrap:wrap;gap:.35rem}.look .seg label,.look .fopt{display:flex;align-items:center;gap:.4rem;min-height:2.4rem;padding:0 .7rem;border:1px solid var(--line);border-radius:8px;cursor:pointer}
.look .fonts{display:grid;gap:.35rem}.look .fopt span{font-size:1.15rem}
.look label:has(:checked){border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.look input[type=radio]{accent-color:var(--accent);margin:0}
.look .dot{width:1.1rem;height:1.1rem;border-radius:50%;flex:none}
.look .rng{display:grid;gap:.3rem;border-top:1px solid var(--line);padding:.6rem 0 .7rem;font-weight:600}.look .rng output{font-weight:normal;color:var(--muted)}.look .rng input{width:100%;accent-color:var(--accent);min-height:2rem}
.look-reset{width:100%;min-height:2.6rem;margin-top:.3rem;border:1px solid var(--accent);border-radius:999px;background:none;color:var(--accent);font:600 .9rem var(--font-ui);cursor:pointer}
.look :focus-visible,.look-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media print{.look,.look-btn{display:none!important}}
main :is(h2,h3,h4)[id]{scroll-margin-top:5rem}@media(max-width:34rem){main :is(h2,h3,h4)[id]{scroll-margin-top:1rem}}
.toc details{margin:1rem 0 1.4rem}.toc summary{font:600 .95rem var(--font-ui);gap:.5rem}.toc summary::after{content:'+';color:var(--accent);font-size:1.15rem;margin-left:auto}.toc details[open] summary::after{content:'−'}html.toc-side .toc summary::after{content:none}
.toc ol,.toc-sheet ol{list-style:none;margin:.1rem 0 .7rem;padding:0;font:.9rem/1.35 var(--font-ui);letter-spacing:normal;word-spacing:normal}
.toc ol ol,.toc-sheet ol ol{margin:0 0 0 .85rem}
.toc ol a,.toc-sheet ol a{display:block;padding:.3rem .6rem;border-left:2px solid var(--line);color:var(--ink);text-decoration:none}
.toc ol ol a,.toc-sheet ol ol a{color:var(--muted);font-size:.86rem}
.toc ol a:hover,.toc-sheet ol a:hover{color:var(--accent)}
.toc ol a.on,.toc-sheet ol a.on{border-left-color:var(--accent);color:var(--accent);font-weight:600}
.toc a:focus-visible,.toc-sheet a:focus-visible,.toc-pill:focus-visible,.toc-x:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.toc .toc-top{display:none}.toc.side-only{display:none}
html.toc-side .toc{display:block;position:fixed;z-index:5;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding-bottom:1rem}
html.toc-side .toc details{background:none;border:0;padding:0;margin:0}
html.toc-side .toc summary{pointer-events:none;list-style:none;min-height:0;padding:0 0 .5rem .6rem;font:600 .74rem var(--font-ui);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
html.toc-side .toc summary::-webkit-details-marker{display:none}
html.toc-side .toc .toc-top{display:block;margin:.2rem 0 0 .6rem;font:.85rem var(--font-ui);color:var(--muted)}
.toc-pill{position:fixed;z-index:55;right:1rem;bottom:1rem;display:inline-flex;align-items:center;gap:.45rem;min-height:2.75rem;padding:0 1.1rem;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);font:600 .9rem var(--font-ui);box-shadow:0 4px 14px rgb(0 0 0/.16);cursor:pointer}
.toc-pill [aria-hidden]{color:var(--accent);font-size:1.05rem}.toc-pill[aria-expanded=true]{border-color:var(--accent)}
.toc-sheet{position:fixed;z-index:60;left:.6rem;right:.6rem;bottom:.6rem;max-height:min(70vh,34rem);overflow:auto;overscroll-behavior:contain;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgb(0 0 0/.22);padding:0 .9rem .6rem}
@media(min-width:34rem){.toc-sheet{left:auto;right:1rem;bottom:4.4rem;width:min(22rem,calc(100vw - 2rem))}}
.toc-sheet-head{display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:var(--card);padding:.45rem 0 .3rem;font:600 1rem var(--font-ui)}
.toc-x{font:1.5rem/1 var(--font-ui);width:2.4rem;height:2.4rem;border:0;border-radius:6px;background:none;color:var(--ink);cursor:pointer}
:root[data-toc=off] .toc{display:none!important}
@media print{.toc,.toc-pill,.toc-sheet{display:none!important}}
"""

# The Appearance panel. Each choice is kept in the browser under one key, and only when it is not
# the usual one. The script in each page's <head> puts the choices on <html> before the page draws,
# as attributes (data-theme, data-font...) and two variables (--text-size, --leading), which the
# rules below read. The font files are dewcode's, under their own licences in assets/fonts.
LOOK_ACCENTS = [("", "Each page's own", "conic-gradient(#EEAE82 0 60deg,#9CC3E0 0 120deg,#C6B5DC 0 180deg,#9ECAB1 0 240deg,#EDD670 0 300deg,#E0AFB6 0)", ""),
                ("orange", "Orange", "#B5531B", "#f08a4b"), ("ink", "Ink blue", "#2747b5", "#93a9ff"), ("sea", "Sea", "#0b6b72", "#6fd3d8"),
                ("moss", "Moss", "#2f6b2f", "#8fd18f"), ("heather", "Heather", "#7a3e9d", "#d1a6f0"), ("slate", "Slate", "#44546f", "#b6c2d9")]
LOOK_FONTS = [("", "Literata, the usual", "Literata,serif"), ("georgia", "Georgia", "Georgia,serif"),
              ("atkinson", "Atkinson Hyperlegible", "'Atkinson Next',sans-serif"), ("lexend", "Lexend", "Lexend,sans-serif"),
              ("dyslexic", "OpenDyslexic", "OpenDyslexic,sans-serif"), ("system", "This device's own", "system-ui,sans-serif"),
              ("mono", "Monospace", "'Atkinson Mono',monospace")]

def look_css(prefix):
    F = prefix + "assets/fonts/"
    face = lambda fam, file, w, st="normal", extra="": f"@font-face{{font-family:'{fam}';src:url('{F}{file}.woff2') format('woff2');font-weight:{w};font-style:{st};font-display:swap{extra}}}"
    faces = "".join([
        face("Young Serif", "young-serif-latin-400-normal", 400),
        face("Literata", "literata-latin-400-normal", 400), face("Literata", "literata-latin-400-italic", 400, "italic"),
        face("Literata", "literata-latin-700-normal", 700), face("Literata", "literata-latin-700-italic", 700, "italic"),
        face("Atkinson Next", "atkinson-hyperlegible-next-latin-400-normal", 400), face("Atkinson Next", "atkinson-hyperlegible-next-latin-400-italic", 400, "italic"),
        face("Atkinson Next", "atkinson-hyperlegible-next-latin-700-normal", 700), face("Atkinson Next", "atkinson-hyperlegible-next-latin-700-italic", 700, "italic"),
        face("Atkinson Mono", "atkinson-hyperlegible-mono-latin-400-normal", 400), face("Atkinson Mono", "atkinson-hyperlegible-mono-latin-700-normal", 700),
        face("Lexend", "lexend-latin-400-normal", 400), face("Lexend", "lexend-latin-700-normal", 700),
        face("OpenDyslexic", "opendyslexic-latin-400-normal", 400, extra=";size-adjust:90%"),
        face("OpenDyslexic", "opendyslexic-latin-400-italic", 400, "italic", ";size-adjust:90%"),
        face("OpenDyslexic", "opendyslexic-latin-700-normal", 700, extra=";size-adjust:90%")])
    dark = "--ink:#F2EBE7;--paper:#1E1726;--muted:#BDB0C8;--line:#3A2F4A;--rim:#5A4C6E;--card:#292133;--a:#9CC3E0;--disc:24%;color-scheme:dark"
    hc_light = "--ink:#000;--paper:#fff;--card:#fff;--muted:#262626;--line:#595959;--accent:color-mix(in srgb,var(--a) 72%,#000)"
    hc_dark = "--ink:#fff;--paper:#000;--card:#0b0b0b;--muted:#e0e0e0;--line:#a0a0a0;--accent:color-mix(in srgb,var(--a) 72%,#fff)"
    auto = ":root:not([data-theme=light])"
    accents = "".join(f":root[data-accent={k}]{{--a:{l}}}" for k, _, l, _ in LOOK_ACCENTS if k)
    accents_dark = "".join(f":root[data-theme=dark][data-accent={k}]{{--a:{d}}}" for k, _, _, d in LOOK_ACCENTS if k)
    accents_auto = "".join(f"{auto}[data-accent={k}]{{--a:{d}}}" for k, _, _, d in LOOK_ACCENTS if k)
    # a reader who chooses a font gets it in the headings too
    fonts = (":root[data-font]{--font-head:var(--font-body)}:root[data-font=georgia]{--font-body:Georgia,'Times New Roman',serif}"
             ":root[data-font=atkinson]{--font-body:'Atkinson Next',system-ui,sans-serif;--font-ui:var(--font-body)}"
             ":root[data-font=lexend]{--font-body:Lexend,system-ui,sans-serif;--font-ui:var(--font-body)}"
             ":root[data-font=dyslexic]{--font-body:OpenDyslexic,system-ui,sans-serif;--font-ui:var(--font-body)}"
             ":root[data-font=system]{--font-body:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}"
             ":root[data-font=mono]{--font-body:'Atkinson Mono',ui-monospace,monospace;--font-code:'Atkinson Mono',ui-monospace,monospace}")
    rest = (":root[data-spacing=wide]{--tracking:.03em;--word-gap:.1em}:root[data-spacing=wider]{--tracking:.06em;--word-gap:.2em}"
            ":root[data-width=narrow]{--measure:31rem}:root[data-width=wide]{--measure:48rem}")
    return (faces + accents + f":root[data-theme=dark]{{{dark}}}@media(prefers-color-scheme:dark){{{auto}{{{dark}}}{accents_auto}}}" + accents_dark
            + f":root[data-contrast=high]{{{hc_light}}}:root[data-contrast=high][data-theme=dark]{{{hc_dark}}}"
            + f"@media(prefers-color-scheme:dark){{:root[data-contrast=high]:not([data-theme=light]){{{hc_dark}}}}}" + fonts + rest)

LOOK_HEAD = """<script>(function(){var r=document.documentElement,K='deweydex:appearance';
window.__look={key:K,apply:function(s){['theme','contrast','font','accent','spacing','width','toc'].forEach(function(k){s[k]?r.setAttribute('data-'+k,s[k]):r.removeAttribute('data-'+k)});
s.size?r.style.setProperty('--text-size',s.size+'px'):r.style.removeProperty('--text-size');s.leading?r.style.setProperty('--leading',s.leading):r.style.removeProperty('--leading')}};
try{window.__look.apply(JSON.parse(localStorage.getItem(K)||'{}'))}catch(e){}})();</script>"""

def look_panel():
    def seg(key, legend, options):
        opts = "".join(f"<label><input type='radio' name='look-{key}' value='{v}'>{esc(t)}</label>" for v, t in options)
        return f"<fieldset><legend>{legend}</legend><div class='seg'>{opts}</div></fieldset>"
    fonts = "".join(f"<label class='fopt'><input type='radio' name='look-font' value='{v}'><span style=\"font-family:{fam}\">{esc(t)}</span></label>" for v, t, fam in LOOK_FONTS)
    swatches = "".join(f"<label><input type='radio' name='look-accent' value='{v}'><span class='dot' style='background:{l}'></span>{esc(t)}</label>" for v, t, l, _ in LOOK_ACCENTS)
    rng = lambda key, label, lo, hi, step, val, unit: (f"<label class='rng'><span>{label} <output id='look-{key}-o'>{val}{unit}</output></span>"
                                                       f"<input type='range' name='look-{key}' min='{lo}' max='{hi}' step='{step}' value='{val}'></label>")
    return ("<div id='look' class='look' role='dialog' aria-labelledby='look-h' hidden>"
            "<div class='look-head'><h2 id='look-h'>Appearance</h2><button type='button' class='look-x' aria-label='Close'>&times;</button></div>"
            "<p class='look-note'>Change how every page of this site looks to you. Your choices stay in this browser.</p>"
            + seg("theme", "Theme", [("", "Auto"), ("light", "Light"), ("dark", "Dark")])
            + seg("contrast", "Contrast", [("", "Normal"), ("high", "High")])
            + f"<fieldset><legend>Font</legend><div class='fonts'>{fonts}</div></fieldset>"
            + rng("size", "Text size", 16, 28, 1, 21, "px")
            + rng("leading", "Line spacing", 1.3, 2.3, 0.05, 1.75, "")
            + seg("spacing", "Space between letters and words", [("", "Normal"), ("wide", "Wide"), ("wider", "Wider")])
            + seg("width", "Line width", [("narrow", "Narrow"), ("", "Medium"), ("wide", "Wide")])
            + seg("toc", "Contents of long pages, on a wide screen", [("", "Right"), ("left", "Left"), ("off", "Hidden")])
            + f"<fieldset><legend>Colour of links and headings</legend><div class='seg'>{swatches}</div></fieldset>"
            + "<button type='button' class='look-reset'>Back to the usual look</button></div>")

LOOK_JS = """(function(){var L=window.__look,b=document.querySelector('.look-btn'),p=document.getElementById('look');if(!L||!b||!p)return;b.hidden=false;
var small=matchMedia('(max-width:40rem)').matches,D={size:small?19.5:21,leading:small?1.7:1.75},U={size:'px',leading:''};
function load(){try{return JSON.parse(localStorage.getItem(L.key)||'{}')}catch(e){return{}}}
function save(s){try{Object.keys(s).length?localStorage.setItem(L.key,JSON.stringify(s)):localStorage.removeItem(L.key)}catch(e){}}
function show(k,v){p.querySelector('#look-'+k+'-o').textContent=v+U[k]}
function sync(){var s=load();p.querySelectorAll('input[type=radio]').forEach(function(i){i.checked=(s[i.name.slice(5)]||'')===i.value});
for(var k in D){var v=s[k]||D[k];p.querySelector('[name=look-'+k+']').value=v;show(k,v)}}
function set(k,v){var s=load();if(v===''||(k in D&&+v===D[k]))delete s[k];else s[k]=k in D?+v:v;save(s);L.apply(s)}
p.addEventListener('change',function(e){var i=e.target;if(i.type==='radio')set(i.name.slice(5),i.value)});
p.addEventListener('input',function(e){var i=e.target;if(i.type==='range'){var k=i.name.slice(5);set(k,i.value);show(k,i.value)}});
function open(){sync();p.hidden=false;b.setAttribute('aria-expanded','true');p.querySelector('.look-x').focus()}
function close(back){p.hidden=true;b.setAttribute('aria-expanded','false');if(back)b.focus()}
b.addEventListener('click',function(){p.hidden?open():close(true)});
p.querySelector('.look-x').addEventListener('click',function(){close(true)});
p.querySelector('.look-reset').addEventListener('click',function(){save({});L.apply({});sync()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!p.hidden)close(true)});
document.addEventListener('click',function(e){if(!p.hidden&&!p.contains(e.target)&&!b.contains(e.target))close(false)});
window.addEventListener('storage',function(e){if(e.key===L.key){L.apply(load());if(!p.hidden)sync()}});})();"""
JS = """
const links=[...document.querySelectorAll('header.top nav a[href^="#"]')];
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){
    links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id));}});},
    {rootMargin:'-20% 0px -70% 0px'});
  links.forEach(a=>{const s=document.querySelector(a.getAttribute('href'));if(s)io.observe(s);});
}
"""

# The octopus. Its drawings are SVGs in content/assets/octopus (tools/octopus/run.sh generates them), every
# part a path with a class that a stylesheet colours, and every key of its keyboard a path of its own.
# settings.json beside them holds the colours the site gives it, in light and dark, and the pattern of
# its keyboard, as the colour builder at assets/octopus/ writes them with "Copy settings".
OCTO_DIR = CONTENT / "assets" / "octopus"
OCTO_SET = json.loads((OCTO_DIR / "settings.json").read_text())
HUES = ["tangerine", "sky", "lilac", "sage", "straw", "rose"]
def octo_vars(v):
    line = v["line"]
    d = {"line": line, "frame": v["frame"], "lens": v["lens"], "glint": v["glint"], "glint-o": ".75" if v.get("glintOn") else "0",
         "eye": v["eye"], "brow": v["brow"], "brow-rim": v["browRim"] if v.get("browRimOn") else "none", "body": v["body"],
         "sucker": {"page": v["page"], "body": v["body"]}.get(v.get("suckerMode"), v["sucker"]),
         "band": v["band"], "cup": v["cup"], "badge": v["badge"], "key": v["key"],
         "key-edge": {"none": "none", "own": v["keyEdge"]}.get(v.get("keyEdgeMode"), line),
         "face": v["face"], "space-bar": v.get("spaceBar", v["k1"]), "k1": v["k1"], "k2": v["k2"], "k3": v["k3"], "k4": v["k4"]}
    return ";".join(f"--o-{k}:{x}" for k, x in d.items())
def key_slot(r, c, long):   # 0 for a plain key, 1 to 4 for an accent, 5 for the space bar
    keys = OCTO_SET.get("keys", {}); p = keys.get("pattern", "space"); n = r * 11 + c
    if p == "shuffle":
        return 5 if long else keys.get("shuffle", {}).get(f"{r}-{c}", 0)
    if p == "gradient":
        return 5 if long else 0
    return {"space": 5 if long else 0, "rows": r % 3, "checker": (r + c) % 2, "scatter": 1 + n % 4 if n in (3, 7, 13, 19, 26) else 0,
            "rainbow": (c + 2 * r) % 5, "paint": int(keys.get("paint", {}).get(f"{r}-{c}", 0))}.get(p, 0)
OCTO_CACHE = {}
def octo(name, label=True):
    """The drawing, ready to put in a page: the keyboard coloured, and hidden from screen readers when it only decorates."""
    if (name, label) not in OCTO_CACHE:
        s = re.sub(r"<style>.*?</style>", "", (OCTO_DIR / f"{name}.svg").read_text(), flags=re.S)
        def key(m):
            r, c = map(int, m.group(1).split("-")); k = key_slot(r, c, bool(m.group(2)))
            return f'<path class="o-key{f" o-k{k}" if k else ""}" data-key="{m.group(1)}"{m.group(2) or ""}'
        s = re.sub(r'<path class="o-key" data-key="(\d+-\d+)"( data-long="1")?', key, s)
        if not label: s = re.sub(r' role="img" aria-label="[^"]*"', ' aria-hidden="true" focusable="false"', s)
        OCTO_CACHE[(name, label)] = s
    return OCTO_CACHE[(name, label)]
OCTO_CSS = re.search(r"<style>(.*?)</style>", (OCTO_DIR / "head.svg").read_text(), re.S).group(1)

def octo_pieces(theme):
    """Match the editor's effective colours, including open contour paths."""
    from octopus.parts import paths
    v = OCTO_SET[theme]
    own = OCTO_SET.get("pieces", {}).get(theme, {})
    mode = v.get("outlineMode", "theme")
    gradient = OCTO_SET.get("keys", {}).get("pattern") == "gradient"
    if not own and mode == "theme" and not gradient:
        return ""
    items = {}
    for pose in ("basis", "surprise", "thinking", "wave", "head"):
        items.update(paths((OCTO_DIR / f"{pose}.svg").read_text()))

    def colour(piece, prop):
        values = own.get(piece)
        value = values.get(prop) if isinstance(values, dict) else None
        if isinstance(value, str) and re.fullmatch(r"#[a-fA-F0-9]{6}", value):
            return value
        if prop == "stroke" and value in ("match", "none"):
            return value

    def fill(piece):
        item = items[piece]
        custom = colour(piece, "fill")
        if custom:
            return custom
        part = item["part"]
        if part == "key":
            row, col = map(int, item["key"].split("-"))
            if gradient and not item["long"]:
                i = col + 2 if row == 0 and col > 4 else col
                def channel(j):
                    a, b = int(v["key"][j:j+2], 16), int(v["k1"][j:j+2], 16)
                    return (a * (10-i) + b * i + 5) // 10
                return "#" + "".join(f"{channel(j):02X}" for j in (1, 3, 5))
            slot = key_slot(row, col, item["long"])
            part = ("key", "k1", "k2", "k3", "k4", "spaceBar")[slot]
        return "var(--o-" + ("space-bar" if part == "spaceBar" else part) + ")"

    rules = []
    for piece, item in items.items():
        props = []
        if "fill" in item["channels"] and (colour(piece, "fill") or (gradient and item["part"] == "key")):
            props.append("fill:" + fill(piece))
        if "stroke" in item["channels"]:
            source = item.get("source", piece)
            stroke = colour(piece, "stroke")
            if source != piece and "stroke" in items[source]["channels"]:
                stroke = stroke or colour(source, "stroke")
            if not stroke and item.get("contour") and mode in ("none", "match"):
                stroke = mode
            if stroke == "match":
                stroke = fill(source) if "fill" in items[source]["channels"] else "none"
            if stroke:
                props.append("stroke:" + stroke)
                if item["part"] == "glint" and stroke != "none":
                    props.append("opacity:.75")
        if props:
            rules.append(f'.octo [data-piece="{piece}"]' + "{" + ";".join(props) + "}")
    # Scope both themes. A light-only edit must not bleed into dark or Auto.
    scoped = "".join(f":root[data-theme={theme}] " + rule for rule in rules)
    if theme == "light" and rules:
        auto = "".join(":root:not([data-theme=dark]) " + rule for rule in rules)
        scoped += "@media(prefers-color-scheme:light){" + auto + "}"
    return scoped

def dark_auto(css):
    # Every rule written for the dark theme also applies when the reader left the theme on Auto and the device is dark.
    rules = re.findall(r"([^{}]*:root\[data-theme=dark\][^{}]*)\{([^{}]*)\}", css)
    return css + "@media(prefers-color-scheme:dark){" + "".join(s.replace(":root[data-theme=dark]", ":root:not([data-theme=light])").strip() + "{" + b + "}" for s, b in rules) + "}"
DESIGN = dark_auto(re.sub(r"\s*\n\s*", "", re.sub(r"/\*.*?\*/", "", (ROOT / "tools" / "design.css").read_text(), flags=re.S))
                   + OCTO_CSS + f":root{{{octo_vars(OCTO_SET['light'])}}}:root[data-theme=dark]{{{octo_vars(OCTO_SET['dark'])}}}"
                   + octo_pieces("light") + octo_pieces("dark"))

# Long pages close into parts that open with a round toggle: a class page into its weeks (the newest
# open), the front page and Projects each project to its name and first sentence. The text stays in
# the page, so searching it, printing it and following a link into it all still work.
FOLD_JS = """(function(){var r=document.documentElement;if(/[?&]edit(=|&|$)/.test(location.search))return;
var page=r.getAttribute('data-page'),folds=[],HUES=['sky','sage','straw','lilac','rose','tangerine'];
function lvl(e){return/^H[1-6]$/.test(e.tagName)?+e.tagName[1]:0}
function teaserOf(b){var p=b.querySelector('p');if(!p)return'';var t=p.textContent.replace(/\\s+/g,' ').trim(),m=t.match(/^.{20,}?[.!?](\\s|$)/);return(m?m[0]:t).trim()}
function fold(sec,tag,openFirst,teaser){var hs=[].filter.call(sec.children,function(e){return e.tagName===tag}),n=lvl(hs[0]),mine=[];
hs.forEach(function(h,i){var d=document.createElement('details'),s=document.createElement('summary'),b=document.createElement('div'),next=h.nextSibling;
d.className='fold';b.className='fold-body';if(teaser)d.setAttribute('data-hue',HUES[i%HUES.length]);h.parentNode.insertBefore(d,h);s.appendChild(h);
while(next){var nn=next.nextSibling;if(next.nodeType===1&&(lvl(next)&&lvl(next)<=n||next.tagName==='SCRIPT'))break;b.appendChild(next);next=nn}
d.appendChild(s);d.appendChild(b);
if(teaser){var t=teaserOf(b);if(t){var sp=document.createElement('span');sp.className='fold-teaser';sp.textContent=t;s.appendChild(sp)}}
var files=b.querySelectorAll('.file').length;if(files){var m=document.createElement('span');m.className='fold-meta';m.textContent=files+(files===1?' file':' files');s.appendChild(m)}
d.open=openFirst&&i===0;var f={d:d,def:d.open};folds.push(f);mine.push(f)});
if(!mine.length)return;var all=document.createElement('button'),word=tag==='H2'&&page==='class'?'every week':'all';all.type='button';all.className='fold-all';
function set(){all.textContent=(mine.every(function(f){return f.d.open||f.d.hidden})?'Close ':'Open ')+word}
all.addEventListener('click',function(){var open=/^Open/.test(all.textContent);mine.forEach(function(f){if(!f.d.hidden)f.d.open=open});set()});
mine.forEach(function(f){f.d.addEventListener('toggle',set)});sec.insertBefore(all,mine[0].d);set()}
if(page!=='cv')[].forEach.call(document.querySelectorAll('main section'),function(sec){
var c=function(t){return[].filter.call(sec.children,function(e){return e.tagName===t}).length};
if(c('H2')>=4)fold(sec,'H2',true,false);else if(c('H3')>=3)fold(sec,'H3',false,true)});
function reveal(id){var t=id&&document.getElementById(id),d=t&&t.closest('details.fold');if(d)d.open=true}
reveal(decodeURIComponent(location.hash.slice(1)));addEventListener('hashchange',function(){reveal(decodeURIComponent(location.hash.slice(1)))});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href*="#"]');if(a&&a.pathname===location.pathname)reveal(decodeURIComponent(a.hash.slice(1)))},true);
var fi=document.querySelector('[data-find] input');if(fi)fi.addEventListener('input',function(){var q=fi.value.trim();[].forEach.call(document.querySelectorAll('.fold-all'),function(b){b.hidden=!!q});
folds.forEach(function(f){if(!q){f.d.hidden=false;f.d.open=f.def}else{var hit=!!f.d.querySelector('mark.hit');f.d.hidden=!hit;f.d.open=hit}})})})();"""

# A round button, bottom right, once the reader has scrolled about a screen down.
TOP_JS = """(function(){var b=document.querySelector('.to-top');if(!b||/[?&]edit(=|&|$)/.test(location.search))return;
function show(){b.hidden=scrollY<innerHeight*.8}addEventListener('scroll',show,{passive:true});show();
b.addEventListener('click',function(e){e.preventDefault();scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});history.replaceState(null,'',location.pathname+location.search)})})();"""

def prefixed(html_text, prefix):
    if not prefix: return html_text
    # &# starts an email address that Python-Markdown wrote as character codes: never a path.
    return re.sub(r"(href|src)=(['\"])(?!https?:|mailto:|#|/|&#)([^'\"]*)\2", lambda m: f"{m.group(1)}={m.group(2)}{prefix}{m.group(3)}{m.group(2)}", html_text)

def shell(title, summary, inner, prefix, src="", page="page", hue="tangerine", here=""):
    # a nav entry is either a section of the front page (id) or a page of the site (href, from the site root);
    # the entry for the part of the site this page is in is marked
    def item(n):
        h = f"data-hue='{n.get('colour', 'tangerine')}'" + (" class='on' aria-current='true'" if here and n.get("href") == here else "")
        return f"<a {h} href='{prefix}{esc(n['href'])}'>{esc(n['title'])}</a>" if "href" in n else f"<a {h} href='{prefix or ''}#{n['id']}'>{esc(n['title'])}</a>"
    nav = "".join(item(n) for n in SITE["nav"])
    nav += "".join(f"<a href='{esc(x['href'])}' rel='noopener'>{esc(x['title'])} &#8599;</a>" for x in SITE.get("external", []))
    robots = "<meta name='robots' content='noindex'>" if SITE.get("noindex") else ""
    js = JS if not prefix else ""
    math = "arithmatex" in inner
    kcss = f"<link rel='stylesheet' href='{prefix}assets/katex/katex.min.css'>" if math else ""
    kjs = (f"<script src='{prefix}assets/katex/katex.min.js'></script><script src='{prefix}assets/katex/auto-render.min.js'></script>"
           "<script>document.addEventListener('DOMContentLoaded',()=>renderMathInElement(document.body,{delimiters:[{left:'\\\\[',right:'\\\\]',display:true},{left:'\\\\(',right:'\\\\)',display:false}]}));</script>") if math else ""
    import json as _json
    P = prefix + "edit/"
    edit = (f"<script>(function(){{if(!/[?&]edit(=|&|$)/.test(location.search))return;"
            f"var P={_json.dumps(P)},u=new URL(P,location.href).href,t=!1;try{{t=!!(localStorage.getItem('access_token')||localStorage.getItem('github_token'))}}catch(e){{}}"
            f"window.__edit={{src:{_json.dumps(src)},shell:u}};"
            "if(!t){location.replace(u+'?src='+encodeURIComponent(window.__edit.src)+'&return='+encodeURIComponent(location.href));return}"
            "var l=document.createElement('link');l.rel='stylesheet';l.href=u+'inplace.css';document.head.appendChild(l);"
            "var s=document.createElement('script');s.type='module';s.src=u+'inplace.js';document.head.appendChild(s)})();</script>") if src else ""
    mark = f"<span class='mark'>{octo('head', False)}</span>"
    # the tab icon, and what a link to the page shows when it is pasted somewhere else
    name = title.split(" | ")[0]
    desc = summary or f"{name}, on {SITE['name']}'s site"
    head_extra = (f"<link rel='icon' type='image/svg+xml' href='{prefix}assets/octopus/head.svg'>"
                  f"<meta property='og:type' content='website'><meta property='og:title' content='{esc(name)}'>"
                  f"<meta property='og:description' content='{esc(desc)}'>"
                  f"<meta property='og:image' content='{esc(SITE['url'])}assets/share.png'><meta name='twitter:card' content='summary_large_image'>")
    return f"""<!doctype html><html lang="en" data-page="{page}" data-hue="{hue}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
{LOOK_HEAD}{edit}{robots}<title>{esc(title)}</title><meta name="description" content="{esc(desc)}">{head_extra}<style>{CSS}{look_css(prefix)}{DESIGN}</style>{kcss}</head>
<body><header class="top"><div class="wrap"><a class="brand" href="{prefix or ''}#top">{mark}{esc(SITE['name'])}</a><nav>{nav}</nav><button type="button" class="look-btn" aria-expanded="false" aria-controls="look" hidden><span aria-hidden="true">Aa</span>Appearance</button></div></header>{look_panel()}
<main class="wrap">{inner}</main>
<footer><div class="wrap">{mark}<div>{SITE['footer']}</div></div></footer><a class="to-top" href="#top" aria-label="Back to top" hidden>&uarr;</a><script>{js}{LOOK_JS}{FOLD_JS}{TOP_JS}</script>{kjs}</body></html>"""

# The front page's cards are drawn as tiles: each ### heading, linked to where it leads, and the text
# under it. They stay ordinary Markdown, so they can be rewritten in the editor.
def heading(title):
    """A page title ending ", CV ..." puts that part smaller, on its own line under the name."""
    name, cv, rest = title.partition(", CV")
    return esc(name) + (f" <span class='sub'>CV{esc(rest)}</span>" if cv else "")

def tiles(text, hues=("tangerine", "sky", "lilac", "straw", "sage", "rose")):
    text, *after = re.split(r"(?m)^---\s*$", text, maxsplit=1)  # what follows a --- goes under the tiles
    intro, *rest = re.split(r"(?m)^### +(.+?) *$", text)
    out = []
    for i, (head, words) in enumerate(zip(rest[::2], rest[1::2])):
        link = re.fullmatch(r"\[(.+)\]\((\S+)\)", head)
        if not link: fail(f"content/index.md: the tile heading '{head}' needs a link, like ### [Teaching](teaching/).")
        title, url = link.groups()
        hue = hues[i % len(hues)]
        out.append(f"<li data-hue='{hue}'><a href='{esc(url)}'>{esc(title)}</a><div class='n'>{render(words)}</div></li>")
    return render(intro) + (f"<ul class='kids'>{''.join(out)}</ul>" if out else "") + render("".join(after))

meta, body = parse(CONTENT / "index.md")
CURRENT[0] = "content/index.md"
def slugify(t): return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")
parts = re.split(r"(?m)^## +(.+?) *$", body)   # [intro, title, text, title, text, ...]
home_intro = ""
secs = [f"<section id='cards'>{tiles(parts[0])}</section>"]  # what comes before the first ## is the row of cards
# a section's colour comes from its menu entry
NAV_HUE = {n["id"]: n["colour"] for n in SITE["nav"] if "id" in n and n.get("colour")}
for title, text in zip(parts[1::2], parts[2::2]):
    sid = slugify(title); hue = f" data-hue='{NAV_HUE[sid]}'" if sid in NAV_HUE else ""
    pose = {"about": "thinking", "contact": "wave"}.get(sid)  # an octopus beside the heading
    pal = f"<figure class='head-octo {pose}-octo octo-pic'>{octo(pose, False)}</figure>" if pose else ""
    secs.append(f"<section id='{sid}'{hue}><h2>{esc(title)}</h2>{pal}{tiles(text, ('rose',)) if sid == 'contact' else render(text)}</section>")
for n in SITE["nav"]:
    if "href" in n: continue
    if n["id"] not in {slugify(t) for t in parts[1::2]}: fail(f"The navigation links to #{n['id']}, but index.md has no ## heading that becomes it.")
# the front page's own sections, listed at its top
on_page = "".join(f"<li data-hue='{NAV_HUE.get(slugify(t), 'tangerine')}'><a href='#{slugify(t)}'>{esc(t)}</a></li>" for t in parts[1::2])
on_page = f"<nav class='on-page' aria-label='On this page'><ul>{on_page}</ul></nav>"
home = f"<div data-src='content/index.md'><section id='top'><figure class='hero-octo octo-pic' data-hue='sky'>{octo('basis')}</figure><h1>{esc(meta['title'])}</h1><p class='lede'>{esc(meta.get('summary',''))}</p>{on_page}{home_intro}</section>{''.join(secs)}</div>"

for child in PUBLIC.iterdir():
    if child.name in {"old", "edit"}: continue
    shutil.rmtree(child) if child.is_dir() else child.unlink()
(PUBLIC / "index.html").write_text(shell(SITE['name'], meta.get('summary',''), home, "", "content/index.md", "home", "tangerine"), encoding="utf-8")

# Pages can sit inside folders: content/pages/teaching/web-development-l6.md is the page at
# teaching/web-development-l6/, and its address (slug) must match where the file is, because the
# editor works out a page's address from its file. A page with `up: teaching` gets a crumb back to
# that page, and the page it points up to lists it under its summary, unless it says `listed: false`.
ALL = {}
for f in sorted((CONTENT / "pages").rglob("*.md")):
    m, b = parse(f)
    rel = f.relative_to(CONTENT / "pages").as_posix()
    CURRENT[0] = f"content/pages/{rel}"
    slug = m.get("slug") or rel[:-3]
    if slug != rel[:-3]:
        fail(f"{CURRENT[0]} has the address {slug}, but its file says {rel[:-3]}. Make them match.")
    if m.get("draft"): continue
    ALL[slug] = (f, rel, m, b)

def local_links_ok(html_text, where):
    # Python-Markdown writes an email address in <angle brackets> as character codes, so decode first.
    for href in (re.split(r"[#?]", html.unescape(h))[0] for h in re.findall(r"(?:href|src)=['\"]([^'\"]+)", html_text)):
        if not href: continue
        if href.startswith(("http:", "https:", "mailto:", "javascript:", "/", "#")): continue
        path = href.replace("../", "").lstrip("./")
        if not path or path.startswith("#"): continue
        if path.startswith("downloads/") and not (CONTENT / path).exists():
            fail(f"{where} links to {path}, which is not in content/.")
        if path.startswith("old/") and not ((PUBLIC / path).exists() or (PUBLIC / path / "index.html").exists()):
            fail(f"{where} links to {path}, which is not in the archive.")
        if path.rstrip("/") in ALL or path.startswith(("downloads/", "old/", "assets/", "view/")) or "." in path.split("/")[-1]:
            continue
        if path.rstrip("/") and path.rstrip("/").split("#")[0] not in ALL:
            fail(f"{where} links to {path}, but no page has that address.")

def hue_of(slug):
    # a page's colour is its own (colour: in its front matter), or the colour of the page it sits under
    m = ALL[slug][2]
    if m.get("colour"):
        if m["colour"] not in HUES: fail(f"{ALL[slug][0].relative_to(ROOT)} has the colour {m['colour']}, but the colours are {', '.join(HUES)}.")
        return m["colour"]
    if m.get("up") in ALL: return hue_of(m["up"])
    return {"projects": "sky", "cv": "lilac"}.get(slug.split("/")[0], "tangerine")

def children_of(slug):
    kids = [(m.get("order", 99), m["title"], s, m) for s, (_, _, m, _) in ALL.items() if m.get("up") == slug and m.get("listed", True)]
    return [k[2:] for k in sorted(kids, key=lambda k: (k[0], k[1]))]

# A class page keeps every week on one page. When it has four weeks or more, a box at the top
# filters the page to the weeks that mention what a student types, and a list jumps to any week.
def find_box(body_html, prefix):
    weeks = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body_html, re.S)
    if len(weeks) < 4: return ""
    items = "".join(f"<li><a href='#{i}'>{esc(re.sub(r'<[^>]+>', '', html.unescape(t)).strip().rstrip(':'))}</a></li>" for i, t in weeks)
    return ("<div class='find' data-find>"
            f"<span class='find-octo is-thinking'>{octo('thinking', False)}</span><span class='find-octo is-surprise' data-octo='{prefix}assets/octopus/surprise-site.svg'></span>"
            "<label for='find-q'>Search this page</label>"
            "<input id='find-q' type='search' placeholder='A word, a date or a file name' autocomplete='off'>"
            "<p class='find-n' aria-live='polite'></p>"
            f"<details class='weeks'><summary>Weeks and sections ({len(weeks)})</summary><ol>{items}</ol></details></div>")

FIND_JS = """(function(){var box=document.querySelector('[data-find]');if(!box)return;
if(/[?&]edit(=|&|$)/.test(location.search)){box.hidden=true;return}
var root=box.parentNode,kids=[].slice.call(root.children),groups=[],cur=null;
kids.slice(kids.indexOf(box)+1).forEach(function(el){if(el.tagName==='SCRIPT')return;
if(el.tagName==='H2'||!cur){cur={els:[]};groups.push(cur)}cur.els.push(el)});
var input=box.querySelector('input'),note=box.querySelector('.find-n');
function clear(){[].slice.call(root.querySelectorAll('mark.hit')).forEach(function(m){m.replaceWith(document.createTextNode(m.textContent))});root.normalize()}
function mark(el,q){var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null),list=[],n;while((n=w.nextNode()))list.push(n);
list.forEach(function(t){var i=t.data.toLowerCase().indexOf(q);if(i<0||!t.parentNode||t.parentNode.closest('script,style,mark'))return;
var r=document.createRange();r.setStart(t,i);r.setEnd(t,i+q.length);var m=document.createElement('mark');m.className='hit';r.surroundContents(m)})}
input.addEventListener('input',function(){var raw=input.value.trim(),q=raw.toLowerCase(),shown=0;clear();
groups.forEach(function(g){var hit=!q||g.els.some(function(e){return e.textContent.toLowerCase().indexOf(q)>=0});
g.els.forEach(function(e){e.hidden=!hit});if(hit&&q){shown++;g.els.forEach(function(e){mark(e,q)})}});
var none=!!q&&!shown,sp=box.querySelector('.is-surprise');box.classList.toggle('none',none);
if(none&&sp&&!sp.firstChild&&!sp.dataset.asked){sp.dataset.asked=1;fetch(sp.dataset.octo).then(function(r){return r.ok?r.text():''}).then(function(t){sp.innerHTML=t}).catch(function(){})}
note.textContent=!q?'':shown?(shown+(shown===1?' part of this page mentions':' parts of this page mention')+' “'+raw+'”.'):'Nothing on this page mentions “'+raw+'”.'})})();"""

# A page with three headings or more gets a list of them. On a screen wide enough, it stands beside
# the text (on the right unless the reader chose otherwise in Appearance) and marks where the reader
# is. On a narrower screen it is a box at the top that opens, and a Contents button appears once the
# reader has scrolled past it. Class pages already list their weeks in the search box, so there the
# list only appears beside the text and from the button.
def toc_nav(body_html, side_only=False):
    heads = [(int(l), i, html.unescape(re.sub(r"<[^>]+>", "", t)).strip().rstrip(":"))
             for l, i, t in re.findall(r'<h([23])[^>]*\bid="([^"]+)"[^>]*>(.*?)</h\1>', body_html, re.S)]
    if len(heads) < 3: return ""
    top = min(l for l, _, _ in heads)
    groups = []
    for l, i, t in heads:
        if l > top and groups: groups[-1][1].append((i, t))
        else: groups.append(((i, t), []))
    link = lambda i, t: f"<a href='#{esc(i)}'>{esc(t)}</a>"
    items = "".join(f"<li>{link(*g)}" + (f"<ol>{''.join(f'<li>{link(*k)}</li>' for k in kids)}</ol>" if kids else "") + "</li>" for g, kids in groups)
    return (f"<nav class='toc{' side-only' if side_only else ''}' aria-label='On this page' data-toc><details><summary>On this page</summary>"
            f"<ol>{items}</ol><a class='toc-top' href='#top'>&uarr; Back to the top</a></details></nav>")

TOC_JS = """(function(){var nav=document.querySelector('nav[data-toc]');if(!nav)return;
if(/[?&]edit(=|&|$)/.test(location.search)){nav.hidden=true;return}
var r=document.documentElement,box=nav.querySelector('details'),main=document.querySelector('main'),head=document.querySelector('header.top'),sideOnly=nav.classList.contains('side-only'),side=false,ticking=false,first=true;
var sheet=document.createElement('div');sheet.className='toc-sheet';sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','On this page');
sheet.innerHTML='<div class="toc-sheet-head"><span>On this page</span><button type="button" class="toc-x" aria-label="Close">&times;</button></div>';
sheet.appendChild(nav.querySelector('ol').cloneNode(true));
var pill=document.createElement('button');pill.type='button';pill.className='toc-pill';pill.hidden=true;pill.setAttribute('aria-expanded','false');
pill.innerHTML='<span aria-hidden="true">&#9776;</span>Contents';document.body.appendChild(sheet);document.body.appendChild(pill);
function links(c){return[].slice.call(c.querySelectorAll('ol a'))}
var A=links(nav),B=links(sheet),H=A.map(function(a){return document.getElementById(decodeURIComponent(a.hash.slice(1)))}),many=A.length>14;
function em(){return parseFloat(getComputedStyle(r).fontSize)||16}
function stuck(){return head&&getComputedStyle(head).position==='sticky'?head.offsetHeight:0}
function keep(c,a){var t=a.offsetTop,b=t+a.offsetHeight,m=2*em();if(t<c.scrollTop+m)c.scrollTop=t-m;else if(b>c.scrollTop+c.clientHeight-m)c.scrollTop=b-c.clientHeight+m}
function spy(){ticking=false;var y=stuck()+1.6*em(),cur=-1;
for(var i=0;i<H.length;i++){var h=H[i];if(!h||!h.offsetParent)continue;if(h.getBoundingClientRect().top<=y)cur=i;else break}
[[A,nav],[B,sheet]].forEach(function(p){var L=p[0];L.forEach(function(a,i){var on=i===cur;a.classList.toggle('on',on);on?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current');a.parentNode.hidden=!!(H[i]&&H[i].hidden)});
if(many){var top=cur<0?null:L[cur].parentNode;top=top&&(top.parentNode.closest('li')||top);[].forEach.call(p[1].querySelectorAll('li>ol'),function(ol){ol.hidden=ol.parentNode!==top})}});
if(cur>=0){if(side)keep(nav,A[cur]);if(!sheet.hidden)keep(sheet,B[cur])}
var mark=sideOnly?(document.querySelector('[data-find]')||nav.parentNode.querySelector('h1')):box;
pill.hidden=side||r.getAttribute('data-toc')==='off'||(sheet.hidden&&!(mark&&mark.getBoundingClientRect().bottom<0))}
function layout(){var mode=r.getAttribute('data-toc')||'',R=main.getBoundingClientRect(),pad=parseFloat(getComputedStyle(main).paddingLeft)||0,k=em(),gap=2.5*k,left=mode==='left',
room=left?R.left+pad-gap-k:r.clientWidth-(R.right-pad)-gap-k,was=side;side=mode!=='off'&&room>=9.5*k;
var hold=side!==was&&!sideOnly?(first&&location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1))))||H.filter(function(h){return h&&h.offsetParent&&h.getBoundingClientRect().top<=stuck()+1.6*k}).pop():null,y0=hold&&hold.getBoundingClientRect().top;
r.classList.toggle('toc-side',side);
if(side){close(false);var w=Math.min(room,16*k);nav.style.width=w+'px';nav.style.left=(left?R.left+pad-gap-w:R.right-pad+gap)+'px';nav.style.top=(stuck()+1.2*k)+'px';nav.style.maxHeight='calc(100vh - '+(stuck()+2.2*k)+'px)';box.open=true}
else{nav.style.width=nav.style.left=nav.style.top=nav.style.maxHeight='';if(was)box.open=false}
if(hold)scrollBy({top:hold.getBoundingClientRect().top-y0,behavior:'instant'});first=false;spy()}
function open(){sheet.hidden=false;pill.setAttribute('aria-expanded','true');spy();var a=sheet.querySelector('a.on')||B[0];if(a)a.focus({preventScroll:true})}
function close(back){if(sheet.hidden)return;sheet.hidden=true;pill.setAttribute('aria-expanded','false');if(back)pill.focus()}
pill.addEventListener('click',function(){sheet.hidden?open():close(true)});
sheet.querySelector('.toc-x').addEventListener('click',function(){close(true)});
sheet.addEventListener('click',function(e){if(e.target.closest('a'))close(false)});
nav.querySelector('summary').addEventListener('click',function(e){if(side)e.preventDefault()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')close(true)});
document.addEventListener('click',function(e){if(!sheet.hidden&&!sheet.contains(e.target)&&!pill.contains(e.target))close(false)});
document.addEventListener('input',function(e){if(e.target.id==='find-q')setTimeout(spy,0)});
addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(spy)}},{passive:true});
addEventListener('resize',layout);
new MutationObserver(layout).observe(r,{attributes:true,attributeFilter:['style','data-toc','data-width','data-font','data-spacing']});
layout()})();"""

# The editor shows which pages use each file in downloads/, so a file already on the site can be
# linked again rather than uploaded twice. The build records it here and writes it to files.json.
USES = {}
def note_uses(html_text, title, url):
    for h in re.findall(r"(?:href|src)=['\"]([^'\"]+)", html_text):
        p = unquote(re.split(r"[#?]", html.unescape(h))[0]).replace("../", "").lstrip("./")
        if p.startswith("downloads/") and [title, url] not in USES.setdefault(p, []):
            USES[p].append([title, url])

note_uses(home, "Front page", "")
pages = 0
for slug, (f, rel, m, b) in ALL.items():
    CURRENT[0] = f"content/pages/{rel}"
    prefix = "../" * len(slug.split("/"))
    up = m.get("up")
    if up:
        if up not in ALL: fail(f"{CURRENT[0]} points up to {up}, but no page has that address.")
        crumb = f"<a href='{prefix}{esc(up)}/'>&larr; {esc(ALL[up][2]['title'])}</a>"
    else:
        crumb = (f"<a href='{prefix}#{esc(m['parent'])}'>&larr; {esc(m.get('parent_title','Home'))}</a>" if m.get("parent")
                 else f"<a href='{prefix}projects/'>&larr; Projects</a>")
    kids = children_of(slug)
    kids_html = ("<ul class='kids'>" + "".join(f"<li data-hue='{km.get('colour') if km.get('colour') in HUES else ['sky', 'lilac', 'sage', 'straw', 'rose', 'tangerine'][i % 6]}'><a href='{prefix}{esc(s)}/'>{esc(km['title'])}</a>"
                 + (f"<span class='n'>{esc(km.get('summary',''))}</span>" if km.get("summary") else "") + "</li>" for i, (s, km) in enumerate(kids)) + "</ul>") if kids else ""
    body_html = render(b)
    local_links_ok(body_html, CURRENT[0])
    note_uses(body_html, m["title"], slug + "/")
    is_class = m.get("up") == "teaching" and m.get("listed", True)
    find_html = find_box(body_html, prefix) if is_class else ""
    kind = "class" if is_class else slug if slug in ("teaching", "projects", "cv") else "page"
    here = next((n["href"] for n in SITE["nav"] if n.get("href", "").rstrip("/") == slug.split("/")[0]), "")
    # On the Teaching page, text above a --- rule goes over the class tiles, and the
    # rule then separates them from the rest, which is short enough to need no contents panel.
    above, rule, below = body_html.partition("<hr />") if slug == "teaching" else ("", "", body_html)
    if rule: kids_html, body_html = prefixed(above, prefix) + kids_html + "<hr />", below
    else: body_html = above + rule + below
    toc = "" if rule else toc_nav(body_html, side_only=bool(find_html))
    inner = (f"<section id='top' data-src='content/pages/{rel}'><p class='crumb'>{crumb}</p>"
             f"<h1>{heading(m['title'])}</h1><p class='lede'>{esc(m.get('summary',''))}</p>{kids_html}{toc}{find_html}{prefixed(body_html, prefix)}</section>"
             + (f"<script>{FIND_JS}</script>" if find_html else "") + (f"<script>{TOC_JS}</script>" if toc else ""))
    d = PUBLIC / slug; d.mkdir(parents=True, exist_ok=True)
    (d / "index.html").write_text(shell(m["title"] + " | " + SITE['name'], m.get('summary',''), inner, prefix, f"content/pages/{rel}", kind, hue_of(slug), here), encoding="utf-8")
    pages += 1
if (CONTENT / "downloads").exists():
    shutil.copytree(CONTENT / "downloads", PUBLIC / "downloads")
    index = {f.relative_to(CONTENT).as_posix(): {"size": f.stat().st_size, "pages": USES.get(f.relative_to(CONTENT).as_posix(), [])}
             for f in sorted((CONTENT / "downloads").rglob("*")) if f.is_file()}
    (PUBLIC / "files.json").write_text(json.dumps({"files": index}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
if (CONTENT / "assets").exists():
    shutil.copytree(CONTENT / "assets", PUBLIC / "assets")
    (PUBLIC / "assets" / "octopus" / "surprise-site.svg").write_text(octo("surprise", False), encoding="utf-8")
viewers = 0
for href in sorted(FILES):
    src = CONTENT / href
    if not src.exists(): continue
    text = src.read_text(encoding="utf-8", errors="replace")
    if len(text) > 400_000: continue
    depth = len(Path(viewer_path(href)).parts) - 1
    prefix = "../" * depth
    name = Path(href).name
    inner = (f"<section id='top'><p class='crumb'><a href='javascript:history.back()'>&larr; Back</a></p><h1>{esc(name)}</h1>"
             f"<div class='bar'><a class='act dl' href='{prefix}{esc(href)}' download>Download</a>"
             f"<button class='act' type='button' onclick=\"navigator.clipboard.writeText(document.getElementById('src').textContent).then(()=>{{this.textContent='Copied'}})\">Copy text</button></div>"
             f"<pre class='src' id='src'>{esc(text)}</pre></section>")
    out = PUBLIC / viewer_path(href)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(shell(name + " | " + SITE['name'], "", inner, prefix, "content/" + href), encoding="utf-8")
    viewers += 1
local_links_ok(home, "content/index.md")
# GitHub Pages shows 404.html for any address it does not know, at any depth, so its links start at the site root.
missing = (f"<section id='top'><figure class='lost-octo octo-pic'>{octo('surprise', False)}</figure><h1>This Page Is Not Here</h1>"
           "<p class='lede'>It may have moved when the site did.</p>"
           "<p>If you followed a link to one of my class pages, this year's classes are under <a href='/teaching/'>Teaching</a>. "
           "Longer series to work through on your own are under <a href='/projects/'>Projects</a>, and everything else starts on the <a href='/'>front page</a>.</p></section>")
(PUBLIC / "404.html").write_text(shell("Page not found | " + SITE['name'], "", missing, "/"), encoding="utf-8")
print(len(secs), "sections,", pages, "pages,", viewers, "viewers built")
