# From Notebook to Portfolio Page
## A Practical Guide for Web Authoring Students

---

## Overview

Your programming projects live in Jupyter notebooks — cells of code, output, and written explanation that tell the story of what you built. This guide walks through how to turn those notebooks into web pages that look at home alongside your portfolio's HTML and CSS, rather than like foreign objects dropped into it.

The short version is that Jupyter can export any notebook as a self-contained HTML file. That file is a real webpage. You can open it in a browser, adjust its styles, link to it from your portfolio, or fold its content directly into one of your project pages. The long version is what follows.

---

## Exporting a Notebook to HTML

With your notebook open in Jupyter, go to **File → Save and Export Notebook As → HTML**. This produces an `.html` file in the same folder as your notebook.

Alternatively, from the terminal:

```bash
jupyter nbconvert --to html your_notebook.ipynb
```

If you would rather hide the code cells and show only the output and written text — useful if you want the page to read more like a report than a coding session — add the `--no-input` flag:

```bash
jupyter nbconvert --to html --no-input your_notebook.ipynb
```

You can mix and match. A project page might show code for some cells and hide it for others. To control this at the cell level rather than for the whole notebook, open the cell's metadata in Jupyter and add the tag `hide-input` to any cell you want the export to omit.

---

## What the Export Gives You

The resulting HTML file is fully self-contained. Matplotlib charts are embedded directly as images. Text, headings, and code cells all appear in the page. There is no dependency on Python or Jupyter once the file is exported.

It does, however, carry a large amount of Jupyter's own styling — fonts, colours, cell borders, padding, and layout rules that were designed for the notebook interface rather than a webpage. If you drop the exported file into your portfolio as-is, it will look correct but may feel visually out of step with the rest of your site.

The sections below explain what to adjust and how.

---

## Cleaning Up the HTML and CSS

### Opening the File

Open your exported `.html` file in VS Code or another text editor. Near the top you will find a `<style>` block containing Jupyter's built-in CSS. Below that, eventually, is the page content inside a `<div class="jp-Notebook">` or similar wrapper. This is where your notebook cells live.

You have two approaches:

**Option A — Override with your own stylesheet.** Add a `<link>` tag after Jupyter's `<style>` block pointing to your portfolio's CSS file. Rules in your stylesheet will override Jupyter's defaults for anything you target. This is the gentler approach and preserves Jupyter's formatting as a fallback.

**Option B — Strip and rebuild.** Copy only the content inside the notebook wrapper, paste it into one of your own HTML pages, and style it entirely yourself. This gives you the cleanest result but requires more manual work.

For most portfolios, Option A is the right starting point.

### Common Adjustments

**Body width and centering.** Jupyter's exported page tends to produce a narrow column of content centred on a white background. If your portfolio uses a wider layout, add something like this to your stylesheet:

```css
.jp-Notebook {
    max-width: 100%;
    padding: 0;
}
```

**Cell backgrounds.** Code cells have a light grey background by default. If this clashes with your design, you can override it:

```css
.jp-Cell {
    background: transparent;
    border: none;
    padding: 0.5rem 0;
}

.jp-InputArea-editor {
    background: #f4f4f4; /* or match your code styling */
    border-radius: 4px;
    padding: 0.75rem;
}
```

**Images and charts.** Matplotlib output images are embedded as `<img>` tags inside `.jp-OutputArea` divs. To make them responsive so they do not overflow on smaller screens:

```css
.jp-OutputArea img {
    max-width: 100%;
    height: auto;
    display: block;
    margin: 1rem auto;
}
```

**Typography.** Jupyter uses its own font stack. If you want your portfolio's fonts to carry through into the notebook content, target the notebook container explicitly:

```css
.jp-Notebook, .jp-Cell {
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
}
```

**Prompt labels.** Exported notebooks sometimes include `In [1]:` and `Out [1]:` labels beside code cells, carried over from the interactive interface. These rarely add anything to a portfolio page. You can hide them:

```css
.jp-InputPrompt,
.jp-OutputPrompt {
    display: none;
}
```

### A Starting Point Stylesheet

Here is a small stylesheet you could save as `notebook-overrides.css` and link into your exported HTML files. Think of it as a starting point to adjust rather than a finished solution:

```css
/* notebook-overrides.css */

body {
    background: #ffffff;
    margin: 0;
    padding: 2rem;
}

.jp-Notebook {
    max-width: 860px;
    margin: 0 auto;
    padding: 0;
}

.jp-Cell {
    background: transparent;
    border: none;
    margin-bottom: 1.5rem;
    padding: 0;
}

.jp-InputArea-editor {
    background: #f6f6f6;
    border-left: 3px solid #cccccc;
    padding: 0.75rem 1rem;
    border-radius: 0 4px 4px 0;
    overflow-x: auto;
}

.jp-InputPrompt,
.jp-OutputPrompt {
    display: none;
}

.jp-OutputArea img {
    max-width: 100%;
    height: auto;
    display: block;
    margin: 1rem auto;
}

.jp-Notebook, .jp-Cell, .jp-RenderedText {
    font-family: Georgia, serif;
    font-size: 1rem;
    line-height: 1.7;
    color: #222222;
}
```

Link it into your exported file by adding this line inside the `<head>` section, after Jupyter's own styles:

```html
<link rel="stylesheet" href="notebook-overrides.css">
```

---

## Structuring Your Project Pages

The assessment asks for a documentation page for each of your four projects, but how you structure those pages is genuinely up to you. A few approaches worth considering:

**One page per project, one notebook exported and cleaned.** This is the simplest structure. Export the notebook, adjust the styles, link it from your portfolio. If the project involved several notebooks at different stages, you can link the earlier ones as supplementary material.

**Combining multiple notebooks into one page.** If a project grew across several notebooks — for example, an early exploration notebook and a final implementation — you do not need to present them as separate pages. Export each notebook individually, then copy the content from inside the `.jp-Notebook` div of each one and paste them in sequence into a single HTML page, separated by a heading or a horizontal rule. This is particularly natural for projects where the progression tells part of the story.

**Multiple pages for a single project.** Equally, some projects are rich enough that one page would be too long or cover genuinely different ground. A language detector project, for instance, might deserve one page on how the detector works and a second page on the training data and accuracy. There is no rule against this. Use your own judgment about what makes the documentation readable.

The goal is that someone unfamiliar with your project — another student, a prospective employer — could follow the page and understand what you built, why it works, and what you learned from it. Structure should serve that goal, not a fixed template.

---

## File Paths: The Most Common Problem

Many students arrive at the submission stage with portfolios that work perfectly on their own computer and break completely when deployed to GitHub Pages. The cause is almost always file paths.

When you write a link like this in your HTML:

```html
<img src="/Users/yourname/Documents/college/portfolio/images/neuron.png">
```

that path is a location on *your specific computer*. GitHub Pages does not have your computer. It serves your files from a repository. When a visitor's browser requests the image at that path, it looks for `/Users/yourname/...` on the server and finds nothing.

The fix is to use **relative paths** — paths that describe where a file is in relation to the current page, not in relation to the root of the filesystem.

Suppose your portfolio folder looks like this:

```
portfolio/
    index.html
    neuron/
        index.html
        notebook.html
    images/
        neuron_diagram.png
    css/
        notebook-overrides.css
```

From inside `neuron/notebook.html`, a relative path to the image would be:

```html
<img src="../images/neuron_diagram.png">
```

The `../` means "go up one folder." From `neuron/` up one level lands you in `portfolio/`, and then `images/neuron_diagram.png` gets you to the file.

From `index.html` at the root, the same image would simply be:

```html
<img src="images/neuron_diagram.png">
```

A good habit: after exporting a notebook and placing it in your portfolio folder, open the exported HTML in a text editor and search for any paths that start with `/Users`, `/home`, `C:\`, or `file://`. Each one of those will be a broken link once the site goes live. Replace each with a relative path.

**Notebook-exported images are usually safe.** When Jupyter exports a notebook to HTML, charts and figures are embedded directly in the HTML as base64 data rather than linked as external files. This means they will display correctly on GitHub Pages without any path adjustment. The path concern applies mainly to images you have added manually to your HTML pages or to any data files referenced in your notebooks.

### Checking Paths Before Submission

After pushing your site to GitHub Pages, open every page in your browser using the live GitHub Pages URL — not by opening files locally. A broken image, a missing stylesheet, or a link that goes nowhere is far more visible at this stage than it would be in a local preview. Set aside time for this check before the submission deadline.

---

## A Note on the Exported File's Title and Navigation

The HTML file Jupyter exports will have a `<title>` tag set to your notebook's filename. You may want to change this to something more descriptive. Look for:

```html
<title>your_notebook</title>
```

and update it to something like:

```html
<title>Artificial Neuron — Project Documentation</title>
```

The exported file will also have no navigation back to your portfolio's main pages. Adding a simple navigation header at the top of the file — linking back to your portfolio index and to the other project pages — is a small change that makes the whole site feel much more coherent. You can add this directly inside the `<body>` tag before Jupyter's content begins:

```html
<nav class="portfolio-nav">
    <a href="../index.html">Portfolio Home</a>
    <a href="../language-detector/index.html">Language Detector</a>
    <!-- and so on -->
</nav>
```

Style this with your portfolio's existing CSS so it matches the rest of the site.

---

## Summary of the Process

Export the notebook. Open the HTML file. Link in your overrides stylesheet. Fix any absolute file paths. Add a navigation bar and a descriptive title. Test everything using the live GitHub Pages URL before submission.

The technical steps are small once you know them. The creative work — deciding how to structure each project's story, what to show and what to leave out, how to write up what you learned — is where the portfolio becomes genuinely yours.
