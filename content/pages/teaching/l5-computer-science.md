---
slug: teaching/l5-computer-science
title: L5 Computer Science
summary: Our page for Database Methods and Web Authoring.
up: teaching
order: 1
colour: sky
---
## Winter Break

Have a lovely winter break, everyone! You have done fantastic work this year, and it has been a real pleasure to see your progress.

### Moodle Is Staying Open Until January 6

I made a mistake with the Moodle submission, so some of you may not have had a chance to hand in your work. The submission will now stay open until the end of the break, **Wednesday, January 6**.

If you have any questions or concerns at all, about your documentation or anything else, feel free to send me an email at [joshuaaaron@dcfe.ie](mailto:joshuaaaron@dcfe.ie). I will probably be responsive for most of the break, but don't count on it!

### Our First Class Back

Ours is the first class on Wednesday morning, January 6. We will review your work together, which should be exciting, and then start our adventure into how databases work with Python. I look forward to seeing you there!

### Looking Ahead

Your integrated Web Authoring and Database project will be due by the end of exams, **Friday, April 30**.

Josh

## Wednesday, December 9

Today we will walk through the stuff we have learned so far in both web authoring and database methods before we get into the weeds of our SQL assignment.

## Wednesday, December 2

Today we practise SQL for the in-class assessment on December 9. The following file holds three practice pages at three levels. Each page opens in your browser:

::file{title="Beginner: The Mars Café" path="downloads/teaching/l5-computer-science/sql-practice/sql-practice-cafe.html"}

::file{title="Medium: The Robot Repair Shop" path="downloads/teaching/l5-computer-science/sql-practice/sql-practice-repair.html"}

::file{title="Advanced: The Time-Travel Agency" path="downloads/teaching/l5-computer-science/sql-practice/sql-practice-travel.html"}

::file{title="All three pages in one zip file" path="downloads/teaching/l5-computer-science/sql-practice-pages-v5.zip"}

Each page has two parts:

- Part A asks you to read some tables and name their parts: row, column, primary key and foreign key.
- Part B asks you to write SQL, and the page checks each task when you press Run.

The three levels:

1. Beginner: The Mars Café. You build three tables from nothing, insert rows, filter, join and delete.
2. Medium: The Robot Repair Shop. The tables already exist. You add one table, then sort, join, count with GROUP BY, and update.
3. Advanced: The Time-Travel Agency. You build tables with rules (NOT NULL, UNIQUE and CHECK), break a rule on purpose, and then count with GROUP BY and HAVING.

Start with the page that feels slightly hard. If it goes smoothly, move up a level. If it does not, move down a level and come back. Unzip the file, then open any page in your browser. The pages need an internet connection to load, and nothing you write is sent anywhere. The Download button saves your code as a file.

The SQL Reference on the right of each page shows the syntax you need.

We will also review the Web Authoring assessment today. This is the basic portfolio site, worth 30% of the module, and the brief is [WA Assignment Portfolio 2627](downloads/teaching/l5-computer-science/wa_assignment_portfolio_2627.docx). It is now due January 6th, the end of the break. Your starting point is the [portfolio_wad](https://github.com/deweydex/portfolio_wad) repository. Next week please bring questions about the brief, about your planning.md and about your repository.

## Wednesday, November 25

Today we will spend some time going through a new combined brief of the two projects for Web Authoring and Database Methods after going back and doing a bit of a review of SQL.

While we wait to have a “quorum” in the morning go ahead and have a look at this practice from earlier and feel free to use the reference bar on the left for some terms and syntax stuff: [SQL practice: five short exercises — dewlab](https://deweydex.github.io/dewlab/tutorials/sql-practice.html)

[Here is the older plushy store quiz](https://deweydex.github.io/WADB_Tutorials/tentacular-plushies-quiz-final.html) if you’d rather start with something more colorful.

Today we will do the following:

1. Practice our SQL
2. Have a look at [Our World In Data](https://ourworldindata.org/) where we will pick two (that’s 2, not just 1! :) ) datasets which we are interested in doing a data exploration about and thinking through what questions we might ask and what charts might be cool to create or replicate. (I know we haven’t learned how to do that yet—but finding cool charts is cool! A word to the wise though: maps are a bit tougher for us to replicate with the tools we are using, so maybe try for non-map options)
3. Walking through a proposal for an Integrated Web Authoring and Database Project.
4. Discussing an SQL in class assessment to see how we are doing (potentially for the 9th of December? But we can chat about that…)
5. We will walk through a bit of how this might look and connect the two pieces.

Here is a draft of our integrated assessment for the latter half of the year, due by the end of exams (Friday, April 30):

::file{title="Integrated Project Brief DRAFT" path="downloads/teaching/l5-computer-science/integrated_project_brief_draft.docx"}

## Wednesday, November 18

Our Web Authoring Assignment Brief: Now Due January 6th, the End of the Break!

::file{title="WA Assignment Portfolio 2627" path="downloads/teaching/l5-computer-science/wa_assignment_portfolio_2627.docx"}

Note: while you are welcome to create your own planning.md and readme.md without a template, here are two templates that might help: the [planning.md template](teaching/l5-computer-science/planning-template/) and the [readme.md template](teaching/l5-computer-science/readme-template/). Feel free to upload these to your repository.

Here is the history of the web that we discussed in class! [The Web Rebuilds Itself](https://deweydex.github.io/E2E/history/web/index.html)

If you have any questions or comments or find anything else that would be useful to put in there, let me know and we can add to the story!

## Wednesday, November 11

To start we will finish the stuff that we discussed last week: basically going as far as we can in our portfolio starter as we can, as well as tried out our forms, thought through the associated tutorial around sending a form.

Then during part 1: we will try to invent file systems and the very important but crazy sequence of facts that:

1. TABLES ARE FILES!
2. FILES ARE EVERYTHING!
3. EVERYTHING IS FILES!
4. FILES ARE TABLES!

We are going to do this discussion on the board—and with a couple python exercises… but feel free to have a look at [this experimental interactive](https://deweydex.github.io/E2E/files/) for more, its not great and we should see this as more of an experiment in what LLMs can do with more complex prompting—we will talk about how the tools work a bit next week.

## Wednesday, November 4

### Part 1: How the Pieces of a Website Connect

To start, we will spend the first two hours on how the pieces of a website connect to each other. Let’s work through these in order and make sure we are all on the same page.

1. We each need our own copy of the template. [Making your own copy of the starter](https://deweydex.github.io/dewlab/tutorials/your-copy-of-the-starter.html) walks through it, and the template itself is [deweydex/portfolio_wad](https://github.com/deweydex/portfolio_wad). If you made your copy before break week, you are already there.
2. Once your copy exists, [Saving and publishing a change](https://deweydex.github.io/dewlab/tutorials/the-two-loops.html) shows how a change travels from your computer to your published site. Try it with a small edit of your own.
3. Then we look at how HTML works and how the files in a site find each other. [HTML: tags, elements and attributes](https://deweydex.github.io/dewlab/tutorials/a-page-is-files.html) is a good place to begin. [Placing an image, and the path that finds it](https://deweydex.github.io/dewlab/tutorials/images-and-alt-text.html) and [Links to pages, other sites and email](https://deweydex.github.io/dewlab/tutorials/three-kinds-of-link.html) show how one file points to another.
4. After that we meet the DOM, the tree a browser builds from your HTML. [How a browser reads an HTML file](https://deweydex.github.io/dewlab/tutorials/how-a-browser-reads-html.html) goes through a bit of it and [Looking inside a page with the inspector](https://deweydex.github.io/dewlab/tutorials/the-inspector.html) lets us see the code working on our own sites.

Once most of us have a repository and have tried these first exercises, we will come together and talk about what we found.

#### If you are bored and want something cool to click around in: have a look at [From a click to a database row and back](https://deweydex.github.io/E2E/)

### Part 2: A Form, and What Can Go Wrong

In the second two hours we will build a form together.

1. [A contact form](https://deweydex.github.io/dewlab/tutorials/a-form.html) is where we begin, and its [practice page](https://deweydex.github.io/dewlab/tutorials/a-form-practice.html) has more to try.
2. When your form works, let’s test it! How would we do that? (you might wanna try with some if statements in python? Don’t worry about your tests working—this is just about thinking through what could happen or go wrong? How would we check that it does its job? What happens if someone types something that doesn’t work with what you wanted in the form, or maybe works with the form but doesn’t work with whatever data you are connecting to? (What happens if you type in a username that doesn’t exist? or the wrong password?)
3. [What happens when a form is sent](https://deweydex.github.io/dewlab/tutorials/what-happens-when-a-form-is-sent.html) follows the answers out of the page and shows why a check in the browser is not enough on its own. Then we will open the conversation up and talk about what happens after someone presses Send.

You may notice that the bottom of the contact form tutorial points to project_wad. That is a template you can download and start to look at, and we will use it for your second brief, which is the project. You can find it at [deweydex/project_wad](https://github.com/deweydex/project_wad).

Our first briefs arrive two weeks from tomorrow, on Wednesday 18 November.

## Wednesday, October 21

### Databases:

Lets think through a few challenges:

If you remember we did this guy a few weeks ago:

Then we dove into some questions about how SQL works and what choices we might make when it comes to tables for now, once you have had a little refresher of the basic SQL stuff above, lets see if we can do the following:

1. Can you create a series of tables that represent your time table?

2. Can you add a few students and other table entries and see if you can get a list of classes for a given student? (might need to have a look at unions… but there is lots to be found here: [SQL practice: five short exercises — dewlab](https://deweydex.github.io/dewlab/tutorials/sql-practice.html)  
as well as other areas on dewlab :)

If you are feeling confident, try out this quiz! We will be doing this in December once we have wrapped up SQL and moved into python, it won’t be graded but its a good way to see how you are doing and where you might have a gap in your understanding!

### Web Authoring:

Portfolio Repository (Great starting point for your assignment!): [deweydex/portfolio_wad: portfolio challenges for web authoring and web development](https://github.com/deweydex/portfolio_wad)

Project Repository (Great starting point for your project later on!): [deweydex/project_wad: a set of project challenges for web authoring and web development students](https://github.com/deweydex/project_wad)

### Assessments Update:

First Part of Database Project (20%): Out Mid-Nov, Due Mid December (We will have time to work on this in class, easy peasy, no stress! :) )

Assignment (30%) for Web Authoring: Out Mid-Nov, Due Mid January

### Feedback and Commitments:

## Wednesday, October 14

Industrial Action—STRIKE!

## Wednesday, October 7

Today we will continue our conversation about timetables and making multiple tables, but to do that we will start with the following tutorial:

BEFORE YOU CLICK: you are welcome to try all the various exercises, **but let’s focus on the SQL ones for now!**

After you have learned how to create a table: go ahead here and see if you can create some tables with appropriate columns… how will you connect the tables together so they refer to each other? (We will discuss that today, but feel free to jump to the tutorial below and try it out yourself!)

Can you make a series of tables in the notebook at the link below? How are they structured?

**Stuck?** Maybe [try out this tutorial](https://deweydex.github.io/dewlab/tutorials/designing-a-table-before-you-build-it.html) in another tab?

**If you’re done,** [try out the tutorials here](https://deweydex.github.io/dewlab/database-methods.html) and see if you can get through all four… OR… if you are feeling bold: jump directly into [this challenge](https://deweydex.github.io/dewlab/tutorials/sql-practice.html) and see how you get on! :)

#### Before The End Of Class: Please Go Through Your Induction Material and Complete all the Quizzes!

## Wednesday, September 30

Today: Talking about timetables! (Intro to Databases and why they are not just big spreadsheets)

After that we will go through the following:

1. Make sure everyone has a working GitHub Account (hopefully weird internet shenanigans don’t happen this time?)
2. Have a look at [Tables in SQL: CREATE TABLE, INSERT and SELECT — dewlab](https://deweydex.github.io/dewlab/tutorials/a-table-is-a-list-of-rows.html)
3. Databases and Web Authoring Assessment:

| Assessment | Module | Share of the module mark | Due, roughly |
| --- | --- | --- | --- |
| Database Project | Database Methods | 50% | March |
| Database Exam | Database Methods | 50% | April |
| Small Site | Web Authoring | 30% | December/Jan |
| Big Site (Portfolio) | Web Authoring | 70% | March |

Address any Assessment and First week questions

Some Resources:

[Welcome to SQL (video) | Khan Academy](https://www.khanacademy.org/computing/hour-of-code/hour-of-code-lessons/hour-of-sql/v/welcome-to-sql)

[Databases and SQL | The Odin Project](https://www.theodinproject.com/lessons/node-path-databases-databases-and-sql)

## Wednesday, September 23

- Let’s Make Github Accounts: My GitHub: [GitHub.com/deweydex](https://GitHub.com/deweydex)
- GitHub Pages
- [Dewlab](https://deweydex.github.io/dewlab) Experiment (Also find on my GitHub)

### What We Will Discuss Today:

Have a look at this tutorial (even without doing anything on it, what do you notice? What is different about this web page from what you are used to?)

- Using Markdown:
    - [Step by Step Tutorial](https://www.markdowntutorial.com)
    - [Basic Guide](https://www.markdownguide.org/basic-syntax/)
    - Github Guides: [Basic](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) and [Advanced](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github)
    - Try this out online: [https://edtr.md/app](https://edtr.md/app)
- How did I find those tutorials? How do we know when a tutorial is good or bad or will not work for us?

### Tutorials: How to Navigate a Messy Internet

- See if you can find 3-5 different HTML/CSS tutorials online that we have not discussed above and compare and contrast them.
- In a new markdown file see if you can explore the following questions…
-  Some questions you might ask:
    - How is the tutorial structured, what media are used? Is it a series of lessons? Projects? Videos?
    - What is your first impression of the tutorial site itself, before even beginning the tutorial? Is it flashy, minimal, fun/funny, professional... is it free or paid?
    - How long do you think it would take to do this tutorial? Does the site say how long? How deep/broad does this tutorial go?
    - How do you know if this resource is credible or up to date? When was it last updated
    - Is Javascript involved? How much knowledge is expected? what are the prerequisites?
    - What other questions might you have, can you think of three more that matter to you?
    - Would you personally use this resource?
- Reflections: How did this exercise go, what made it different or similar to previous exercises you have done in technical classes?

### For Next Week

- Please Complete the following form: The more you write, the better I can tailor content to you and help you get to where you want to go over the course of the year.
- HTML/CSS Tutorials and games
    - [Flexbox Froggy](https://flexboxfroggy.com)
    - [Grid Garden](https://cssgridgarden.com)
    - [Anchoreum](https://anchoreum.com)

#### Wednesday Maths:

Diagnostic!
