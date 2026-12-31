# Block specification

This file describes every block that a page on this site can contain. The build step in `tools/build.py` and the editor must both follow it. A block is plain text inside a Markdown file, so any text editor can read it.

## Rules that apply to every block

1. A page is a Markdown file with front matter at the top. Content below the front matter is Markdown plus the blocks listed here.
2. Blocks are directives, the syntax that the editor's `remark-directive` plugin reads. A block with no body is one line: `::name{key="value" key2="value"}`. A block with a body opens with `:::name{key="value"}` and closes with `:::` on its own line. A block that holds another block uses four colons on the outer one (`::::details{...}` ... `::::`).
3. Each block is a real node in the editor, with its own fields. Blocks with a body hold ordinary Markdown blocks.
4. Opening a page in the editor and saving it without a change must leave the file byte for byte the same, and must never remove or change a block. A test (`editor/scripts/roundtrip.ts`) opens every file under `content/` and a fixture that holds every block in the real editor, saves it twice, and fails if the second save differs from the first or a block line changed. The editor writes one blank line between two one-line blocks, so the files are committed in that form.
5. A directive with an unknown name, and any `:name` inside a sentence (for example `word:word`), is kept exactly as written. The editor shows an unknown block as plain text and never deletes it. The build stops on an unknown block so that it cannot go unnoticed.
6. File paths are relative to `content/` and use forward slashes, for example `downloads/maths/03a_foil_expanding.pdf`.
7. The build fails with a clear message when a block points at a file that does not exist.

## Blocks that are plain Markdown

| Block | Written as |
| --- | --- |
| Heading | `###` and `####` (the page title is already level 1 and the section title level 2) |
| Paragraph, bold, italic, link | ordinary Markdown |
| Bulleted, numbered and nested lists | ordinary Markdown |
| Quote | `>` at the start of a line |
| Table | pipe tables |
| Code | fenced with three backticks and an optional language. Code is shown and never runs. |
| Picture | `![description](downloads/page-address/picture.jpg "Caption")` on a line of its own. See Picture below. |
| Maths, inline | `$x^2$` |
| Maths, display | `$$ ... $$` on its own lines |

Dated entries on class pages are ordinary headings that you type.

## Blocks that go beyond Markdown

### File card

```
::file{title="Title" path="path/to/file.ext" note="Optional note"}
```

Shows the file type, the size, and buttons. A PDF gets View (opens in a new tab) and Download. Text files (`md`, `tex`, `py`, `html`, `css`, `js`, `txt`, `csv`, `json`) get View, which opens a page on this site with the text and a Copy button, and Download. An HTML file also gets Open, which runs it in a new tab. Other files (`zip`, `docx`, `ipynb`) get Download only. If the title is empty the file name is used. In the editor, the slash command `/File` uploads a file or links one already in the project.

In the editor, "Add a file" on the bottom bar (or `/file`, or the + beside a line) opens one dialog for both ways of adding a file. A new file can be dragged in or chosen from the device; it is uploaded with the next save into `downloads/<the page's address>/`. Below that is every file already on the site, grouped by the page that keeps it, with its size and the pages that link it (the build writes this to `files.json`). Choosing one links it where it is, so nothing is copied.

Before a new file is uploaded, the editor compares it with every file on the site by its contents (Git's SHA-1 of the file). If the same file is already there, it offers to link that one instead. If a different file has the same name, it asks whether this is a new version: replacing it writes the new file over the old one, so every page that links it shows the new version; keeping both saves it as a separate file.

It also lists files that look like the same document without being the same bytes. Three things count, and the reason is shown beside each file: a near-identical name once version marks such as `v2`, `final` or `(1)` are set aside; the same type and almost the same size; or, for text files and Word, PowerPoint and OpenDocument files, the same run of words (it reads the text inside the file and gives the share in common, as "about 70% of the text is the same"). Each similar file can be linked instead, or replaced by the new one, which keeps its name and address so every page that links it shows the new version. The list is advice; nothing stops you adding the new file as well.

A file can also be dropped straight onto the page. A line shows where it will go, between the blocks above and below the pointer; the dialog then opens with that file, with the same checks, and the file card goes in where it was dropped. Several files dropped together are asked about one at a time. A file pasted into the text goes through the same dialog.

### Files panel

"Files" on the bottom bar opens a panel beside the page with every file in `downloads/`, grouped as in the dialog, with a search box. Each file's ⋯ button offers:

- **Add to the page**, which puts its card where the cursor is. A file can also be dragged from the panel into the page, and its card goes where it is dropped.
- **Rename** and **Move**. A file can also be moved by dragging it onto a folder in the panel; typing a folder that does not exist yet makes it.
- **Delete**.

Renaming, moving and deleting are saved at once, each as one commit, and the same commit rewrites every page that links the file, so no link is left pointing at nothing. The page open in the editor is updated too, without losing changes not saved yet. A file can be deleted only when every page shows it as a file card: those cards are taken off. If a page mentions it anywhere else, such as in a worksheet table or an ordinary link, the editor says which page and leaves the file alone, because it cannot tell what to put in its place. A file uploaded but not saved yet cannot be renamed until the page is saved. Git keeps every deleted or replaced file in the history.

### Picture

A picture is plain Markdown, a line holding only an image:

```
![A timeline of the web drawn on the whiteboard](downloads/teaching/web-development-l6/timeline.jpg "Week 3, halfway through")
```

The words in square brackets are the description (alt text): what the picture shows that matters on the page, for someone who cannot see it, and for anyone whose browser cannot load it. Leave it empty only for decoration. The quoted text after the address is the caption, shown under the picture; it is optional. The build shows such a line as a figure, centred in the text column at its own size or the column's width, whichever is smaller. A picture inside a sentence stays inline, at its own size.

A width in pixels can follow the description after a bar, the way Obsidian writes it:

```
![A timeline of the web drawn on the whiteboard|400](downloads/teaching/web-development-l6/timeline.jpg "Week 3, halfway through")
```

The build takes the number off the description and makes it the picture's width, so a screen reader still hears only the description. The picture is never wider than the column: on a phone a 600-pixel picture shrinks to fit. `|400x300` sets the height too. A bar followed by anything but a number is part of the description.

In the editor, "Picture" in the / menu opens the same dialog as "Add a file", listing only the site's pictures, with thumbnails. A picture dropped or pasted onto the page, or chosen from "Add a file", goes in as a picture unless "Offer it as a download" is chosen, in which case it is a file card. The dialog asks for the description and the caption. In the page the picture shows with its caption, which can be edited in place; "Description" opens the description, the width and the file's address. Dragging the handle on the picture's right edge makes it wider or narrower, showing the width as it goes; a double click on the handle, or an empty Width field, puts it back at its own size.

Milkdown's own image block (from Crepe) is not used because it stores the picture's height as a number in place of the description (`![0.75](…)`), so the description is lost and a screen reader reads out the number. A screenshot pasted from the clipboard is named after the time it was pasted, as `pasted-20261227-1014.png`.

Before a picture is uploaded it goes through the checks every file does, and one more: the editor compares how it looks with the pictures already on the site (it shrinks each to 9 by 8 grey squares and compares which squares are brighter than their neighbours). A copy that was resized or saved again in another format is listed as "looks like the same picture", with "Link this instead". The Files panel shows pictures as thumbnails, and deleting one takes it off the pages that show it.

In dark mode pictures sit on a light backing, so a transparent logo or diagram with dark lines stays visible.

### Link card

```
::link{title="Title" url="https://example.org" note="Optional note"}
```

### Button

```
::button{label="Open the form" url="https://example.org"}
```

### PDF preview

```
::pdf{title="Title" path="path/to/file.pdf"}
```

### Worksheet entry

```
::sheet{title="Title" pdf="path/file.pdf" tex="path/file.tex" outline="Outline of the subject"}
```

### Callout

```
:::callout{type="tip"}
Text, with **bold**, lists and more paragraphs.
:::
```

The types are `note` (the default, written without a type), `tip`, `info` and `warning`.

### Collapsible section

```
:::details{title="Title shown while closed"}
Anything that Markdown allows, including other blocks.
:::
```

Closed on first view. It uses the browser's own details element, so it needs no script.

## Page front matter

```
---
slug: maths-worksheets          # the address of the page
title: Maths worksheets
summary: One sentence under the title and in link previews.
parent: about                   # optional: a front-page section for the back link; without it, back goes to Projects
colour: sage                    # optional: tangerine, sky, lilac, sage, straw or rose
draft: true                     # optional, keeps the page off the site
---
```

A page's colour marks its title, its headings and its tile on the page above it. A page without one takes the colour of the page it sits under (`up:`), so the pages inside a class share the class's colour. Each class on the Teaching page has its own. The colour of each part of the site in the header, and of each section of the front page, is in `content/_site.yaml`.

The octopus is in `content/assets/octopus/`, and its colours are in `settings.json` there. To change them, open `assets/octopus/` on the site, choose colours, press "Copy settings", and paste the result over `settings.json`. `tools/octopus/run.sh` redraws the octopus from the drawings in `tools/octopus/src/`.

The front page is the single file `content/index.md`. Each `## heading` in it becomes a section, and the heading text, lower-cased with hyphens, is its address (`## About` becomes `#about`). The links in the header are listed in `content/_site.yaml` and must match a heading.

## Where uploaded files go

1. The editor puts an uploaded file in `downloads/<slug of the page being edited>/`.
2. You can change the folder in the upload panel before you confirm.
3. If a file with the same name exists, the editor asks whether to replace it or keep both.
4. A file chosen from the project, not uploaded, is linked by its existing path. Nothing is copied.
5. Before the editor renames or deletes a file, it lists the pages that use it.

## How the editor shows a block

A one-line block is a card with a small field for each part (title, path, note). A callout and a collapsible section are boxes that you type into like the rest of the page, with a type menu or a title field on top.

## Editor parts

| Part | Job | Reused by |
| --- | --- | --- |
| Block editor core | Markdown and the blocks above in, editable blocks on screen, the same text out | This site and dewnote |
| Repository shell | GitLab sign-in or a GitHub token, a searchable index of files, fetching one file, creating, uploading, committing straight to the main branch | Any repository that installs the `edit/` folder |
| Python cells | Cells that run code | dewnote only |

The repository shell asks first whether to edit online or on the computer. Online opens the file in the core. On the computer offers the file as a download and later accepts the edited file back with a short diff before it commits.

## Opening a page for editing

Add `?edit` to the address of any page, for example `https://deweydex.gitlab.io/jsaaron/maths-worksheets/?edit`. The page stays where it is, with its own header, type and layout, and the text that comes from its source file becomes the editor, in place. A bar at the bottom holds Save, Close and a link to the list of all files. On the front page, add `#about` or another section name after it to open that section; the rest of the front page stays as published. If you are not signed in, `?edit` first goes to the sign-in screen and returns to the page. The build writes each page's source file into the page for this purpose.

## Publishing

Every save is a commit on `main`. The pipeline in `.gitlab-ci.yml` runs `tools/build.py` and publishes `public/`, so a saved change is live in about a minute. If a block points at a file that is missing, the build stops with a message naming the page and the file, and the last good site stays up.

## Not in scope

Page icons, cover photos, a sidebar page tree, formulas and data tables from Superhuman. Putting pictures side by side in a gallery, or floating a picture beside the text. Add any of these to this file first if they come back.
