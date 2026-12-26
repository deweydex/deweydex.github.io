# deweydex.github.io

The source of https://deweydex.github.io/ .

## How the site is made

- `content/` is the site. `content/index.md` is the whole front page; each `## heading` in it becomes a section. `content/pages/` holds the other pages, and `content/downloads/` the files they offer. The blocks a page can use, such as `::file{...}` and `:::callout`, are listed in `docs/blocks.md`.
- `tools/build.py` turns `content/` into `public/`. `public/` is not kept in the repository, except `public/old/` (an archive of the earlier site, linked from some pages) and `public/edit/` (the built editor).
- `.github/workflows/pages.yml` runs the build on every push to `main` and publishes `public/`. For that to reach the site, **Settings, Pages, Source must be "GitHub Actions"**. If it is set to "Deploy from a branch", the workflow stops at its first step and says so.

## Editing the site

Add `?edit` to the address of any page, for example `https://deweydex.github.io/?edit`. The page turns into an editor in place: tap a paragraph and type, then press Save. Saving makes a commit on `main`, and the site updates about a minute later.

The editor at `https://deweydex.github.io/edit/` does the rest: a list of every page, new pages (they start as drafts), uploading files into `content/downloads/`, and deleting.

The first time, the editor asks for a GitHub token. GitHub has no sign-in that works without a server, so the token stands in for one. It stays in that browser only.

1. Open https://github.com/settings/personal-access-tokens/new .
2. Under Repository access, choose Only select repositories, and pick `deweydex/deweydex.github.io`.
3. Under Permissions, Repository permissions, set Contents to Read and write.
4. Generate the token and paste it into the editor.

Editing a file on github.com, or cloning the repository and pushing, works as well. All three paths end in a commit on `main`.

### Class pages

Each class has a page under `content/pages/teaching/`, with the newest week at the top. To add a week, open the class page with `?edit` (for example `https://deweydex.github.io/teaching/web-development-l6/?edit`), type the new week above the last one under a `## Tuesday 1 December` style heading, and save. Files for that week go in through the editor's image and file buttons, which put them in a folder of `content/downloads/` named after the page.

A page inside another page (a brief, a template, a cover plan) has a file inside a folder named after its parent, such as `content/pages/teaching/web-development-l6/brief-wordpress.md`, and `up: teaching/web-development-l6` in its front matter. The parent page then lists it under its summary. In the editor, "New page" with an address like `teaching/web-development-l6/new-brief` does this for you.

## The address

The site is at https://deweydex.github.io/. jsaaron.com forwards to it through Squarespace's domain forwarding, keeping the rest of the address, so jsaaron.com/teaching/ lands on the Teaching page. Why it is set up that way, the forwarding rule and the DNS records to leave alone are in `docs/domain.md`. Any address the site does not know shows `404.html`, which points to Teaching.

## The GitLab copy

The site began at https://gitlab.com/deweydex/jsaaron (https://deweydex.gitlab.io/jsaaron/). On 29 November 2026 this repository was brought level with it: the front-page edit made there on 25 October and the editor's source both came across. Nothing copies changes between the two, so an edit made in one does not appear in the other.

## Working on the editor

The editor's source is in `editor/` (TypeScript, built with Bun). After changing it, rebuild and commit the result, because the site serves the built files in `public/edit/`:

```bash
cd editor
bun install
bun test ./src
bun run build                 # writes public/edit/
python3 ../tools/build.py     # the browser tests run against the built site
bun run e2e                   # browser tests, against a pretend GitLab and a pretend GitHub
```

`public/edit/edit.json` tells the editor which repository to save to. Rebuilding does not overwrite it.

## History

The site that stood here until November 2025 is on the branch `archive-2025-11`.
