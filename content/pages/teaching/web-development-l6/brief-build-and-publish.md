---
slug: teaching/web-development-l6/brief-build-and-publish
title: "Draft brief: build and publish a small website"
summary: Skills Demonstration 1, 35%. A draft for discussion in class.
up: teaching/web-development-l6
order: 1
---
![Dublin College Dundrum logo](downloads/teaching/web-development-l6/brief-build-and-publish/dublin-college-dundrum-logo.svg)

## Assessment Brief (Draft)

### Build and Publish a Small Website

**Module:** Web Development 6N1277, QQI Level 6 (15 credits)  
**Provider:** Dublin and Dún Laoghaire ETB  
**Teacher:** Joshua Aaron  
**Assessment Technique:** Skills Demonstration 1  
**Weighting:** 35% of the module  
**Time Allowed:** 4 to 6 weeks  
**Brief Issued:** To be agreed in class  
**Submission Date:** To be agreed in class

---

### Authorship Declaration

I declare that all work described in this assignment, except where referenced, is entirely my own. I have acknowledged all sources of information by means of reference as required.

**Learner Name:** ______________________  **Student Number:** ______________  **Date:** ______________

---

:::callout{type="info"}
This brief is a draft. We will talk about it in class, and your suggestions can change it before it is final. The time allowed is 4 to 6 weeks.
:::

In this brief you plan, build, publish and test a small website. Choose a subject you care about. It could be a hobby, a local club, a place or a cause. The site should have three or four pages.

### Learning Outcomes

By completing this brief, you show that you can:

- **LO 1:** Determine how and when to use Cascading Style Sheets (CSS) and demonstrate understanding of the differences between CSS versions and their uses
- **LO 5:** Examine the development and evolution of the most recent version of HTML and create web pages with the most recent HTML compliant tags
- **LO 8:** Perform usability and accessibility assessments on new and existing websites
- **LO 10:** Develop web pages and content that conform to international standards, such as W3C, Universal Design and Accessibility
- **LO 11:** Develop and test cross platform and cross browser websites
- **LO 15:** Implement web design techniques such as wire-framing for conceptual layouts
- **LO 16:** Host, maintain and update a variety of website content

### What you do

#### 1. Plan it

Make a quick sketch of each page, called a **wireframe**. A wireframe shows where things go, with boxes in place of real content. Paper is fine, and a photo of it is fine. Provide a color scheme and any other planning decisions.

#### 2. Build it

Write the pages in HTML and style them with one CSS file. Your site needs:

- current HTML, with semantic tags such as `<header>`, `<nav>`, `<main>`, `<section>` and `<footer>`
- a menu that links every page, and links that all work
- images in their own folder, each with alt text
- sensible units for sizes and spacing, such as `rem` and `%`
- fonts and text sizes that are easy to read
- file names in lower case with no spaces
- comments in your HTML and CSS that explain the main parts

#### 3. Publish it

Put the site online. GitHub Pages is free and is what we use in class, but any host is fine.

#### 4. Test it

Run each page through the W3C validator and through WAVE or an equivalent accessibility checker. Open the site in two different browsers and on a phone. Fix what you can, and note anything you could not fix.

**Tools for testing.** Each of these checks a page from its address once your site is live. Paste in your page’s link and read the report.

- [W3C Nu HTML Checker](https://validator.w3.org/nu/): checks your HTML against the standard.
- [W3C CSS Validation Service](https://jigsaw.w3.org/css-validator/): checks your CSS.
- [WAVE](https://wave.webaim.org/): marks accessibility problems on your page, such as missing alt text or headings out of order.
- [PageSpeed Insights](https://pagespeed.web.dev/): scores your page for accessibility, speed and good practice.
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/): checks that your text colour and background colour are readable together. You type in the two colours.

Chrome also has **Lighthouse** built in. Open your page, press F12, and choose the Lighthouse tab. It gives the same kind of report as PageSpeed Insights.

### What you hand in

Hand in the checklist sheet (provided on Moodle), with:

- the link to your live site
- the link to your repository
- a README in the repository with your sketches or wireframe, your colour note, and a short test table that says what you checked, what you found and what you changed
- screenshots of your test results, where the checklist asks for them
- any other evidence we have agreed together in place of the items above. **If any of your evidence is a video, hand it in as a OneDrive link, not the file itself.**

### How it is marked

**Design: 5 marks**

- HTML5 page skeleton: doctype, lang, charset and viewport (1)
- Semantic tags in place of piles of div tags (1)
- No outdated code, and all styling in one CSS file (1)
- Your CSS follows your colour scheme (1)
- Sensible units, such as rem and % (1)

**Build: 15 marks**

- A menu on every page that links to every page (2)
- All links work (2)
- Images in their own folder, and all of them display (2)
- Lower case file names with no spaces, and files in folders (2)
- HTML validates (1)
- HTML is clear (1)
- CSS validates (1)
- CSS is clear (1)
- HTML comments (1)
- CSS comments (1)
- Comments explain, rather than repeat the code (1)

**Publish: 10 marks**

- Site is live, and each page opens with suitable content (3)
- Repository link works and has a README (1)
- README shows your sketches or wireframe (1)
- README gives your colour note (1)
- Headings in order (1)
- Readable type, line spacing and line length (1)
- Alt text on images (1)
- Good contrast (1)

**Test: 5 marks**

- W3C validator results (1)
- WAVE results (1)
- Two browsers (1)
- A phone (1)
- README test table: what you checked, found and changed (1)

**Total: 35 marks**

### Grading

The marks from this brief count toward your overall grade for the module. Grades are given in these bands:

- **Distinction:** 80% to 100%
- **Merit:** 65% to 79%
- **Pass:** 50% to 64%
- **Unsuccessful:** 0% to 49%
