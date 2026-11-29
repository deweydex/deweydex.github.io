---
slug: projects
title: Projects for learners
summary: Longer series that a learner can work through alone or with a class, from Markov chains and secret messages to the history of the web.
parent: top
parent_title: Home
---
Each of these is a series rather than a single lesson. Most are Jupyter notebooks, which mix explanation with Python code you can run. To run one without installing anything, use its "Open in Colab" link, which opens the notebook in Google's free online version of Jupyter. You need a Google account for that. The written articles open on GitHub, where you can read them in the browser.

The material lives in [everlearning](https://github.com/deweydex/everlearning), the repository where I sort teaching material before it finds a home. Teachers are welcome to take any of it.

### From 0 to Markov

A ten-week course that builds one program from start to finish. A Markov chain is a model that guesses what comes next from what came just before, and by week ten you have used one to generate text, forecast tomorrow's weather and simulate random processes. It goes well beyond a Level 5 programming module, so it suits a learner who wants a stretch.

1. Python foundations, ending in a small text analyser: [article](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/week-00-python-foundations-page-1/week-00-python-foundations-page-1.md) · [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/programming/sources/markov-chains-and-text-generation/Week00_Python-Foundations.ipynb)
2. Probability and random walks: [article](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/week-01-02-probability-and-random-walks/week-01-02-probability-and-random-walks.md) · [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/programming/sources/markov-chains-and-text-generation/Week01-02_Probability-and-Random-Walks.ipynb)
3. Matrices and Markov chains: [article](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/week-03-04-matrices/week-03-04-matrices.md) · [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/programming/sources/markov-chains-and-text-generation/Week03-04_Matrices-and-Markov-Chains.ipynb)
4. Building a Markov chain class: [article](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/week-05-06-markov-chains/week-05-06-markov-chains.md) · [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/programming/sources/markov-chains-and-text-generation/Week05-06_Building-a-Markov-Chain-Class.ipynb)
5. Text generation: [article](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/week-07-08-text-generation/week-07-08-text-generation.md) · [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/programming/sources/markov-chains-and-text-generation/Week07-08_Text-Generation-with-Markov-Chains.ipynb)
6. Final projects, with a rubric: [article](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/week-09-10-final-projects/week-09-10-final-projects.md) · [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/programming/sources/markov-chains-and-text-generation/Week09-10_Final-Projects-and-Applications.ipynb)

### Hidden in Plain Sight

Five parts about secret messages. A picture is a grid of numbers, so a message can hide inside one without anyone seeing it. This is called steganography. Along the way the series covers how images are encoded, the classic ciphers and how frequency analysis breaks them, and how to tell when a picture holds more than it shows.

1. [Greyscale image encoding](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/part-1-greyscale-encoding-page-1/part-1-greyscale-encoding-page-1.md)
2. [Frequency analysis and Caesar ciphers](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/part-2a-frequency-analysis-and-caesar-ciphers/part-2a-frequency-analysis-and-caesar-ciphers.md)
3. [N-grams and substitution ciphers](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/part-2b-n-grams-and-substitution-ciphers/part-2b-n-grams-and-substitution-ciphers.md)
4. [Colour (RGB) image encoding](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/part-3-rgb-encoding/part-3-rgb-encoding.md)
5. [Detecting hidden messages](https://github.com/deweydex/everlearning/blob/main/ml-and-ai/articles/part-4-detecting-hidden-messages/part-4-detecting-hidden-messages.md)

### Five notebooks for MNIST

MNIST is a collection of 70,000 small pictures of handwritten digits, and teaching a program to read them is the classic first project in machine learning. These five notebooks build the same digit reader five times. The first is one long script. Each one after it organises the code a little more, until the last uses full object-oriented design, so a learner sees why programmers bother with classes.

1. Beginner, procedural: [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/ml-and-ai/sources/five-notebooks-for-mnist/01_beginner_procedural.ipynb)
2. Beginner, one class: [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/ml-and-ai/sources/five-notebooks-for-mnist/02_beginner_single_class.ipynb)
3. Intermediate, built from layers: [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/ml-and-ai/sources/five-notebooks-for-mnist/03_intermediate_layer_based.ipynb)
4. Intermediate, built from components: [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/ml-and-ai/sources/five-notebooks-for-mnist/04_intermediate_component_based.ipynb)
5. Advanced, full object-oriented design: [Open in Colab](https://colab.research.google.com/github/deweydex/everlearning/blob/main/ml-and-ai/sources/five-notebooks-for-mnist/05_advanced_full_oop.ipynb)

### Break and Make a Website

A working website to take apart and rebuild. It is a simulator of the Irish tax system that uses Revenue's figures for incomes in 2023: move the sliders for the tax bands and rates and watch who pays what. It has one HTML file, one CSS file and one JavaScript file, small enough to read in an afternoon. The guide explains HTML, CSS and JavaScript through this site, and the quick start shows how to open it and what to change first.

::file{title="The tax simulator" path="downloads/projects/break-and-make-a-website/index.html" note="The page itself, to open or to read"}

::file{title="Its styles" path="downloads/projects/break-and-make-a-website/styles.css"}

::file{title="Its script" path="downloads/projects/break-and-make-a-website/script.js"}

::file{title="Guide" path="downloads/projects/break-and-make-a-website/guide.pdf"}

::file{title="Quick start" path="downloads/projects/break-and-make-a-website/quick-start.pdf"}

### Three histories of the web

How the web got to where it is, told three ways. The first story watches from the browser: HTML, CSS and scripts. The second watches from behind the page: the servers that answer and the databases that remember. The third watches from underneath: the networks and protocols that carry everything. Each comes as slides, as notes to read on their own, and as a page that rebuilds itself in the look of each era as you scroll. [All three are gathered here](https://deweydex.github.io/E2E/history/), with [every date from the three on one timeline](https://deweydex.github.io/E2E/history/timeline.html).

- **How the web learned to respond**, the browser's story: [slides](https://deweydex.github.io/E2E/history/web/slides.html) · [notes](https://deweydex.github.io/E2E/history/web/notes.html) · [the era-by-era page](https://deweydex.github.io/E2E/history/web/index.html)
- **Behind the page**, the server's and the database's story: [slides](https://deweydex.github.io/E2E/history/server/slides.html) · [notes](https://deweydex.github.io/E2E/history/server/notes.html) · [the era-by-era page](https://deweydex.github.io/E2E/history/server/index.html)
- **Down the wire**, the network's story: [slides](https://deweydex.github.io/E2E/history/network/slides.html) · [notes](https://deweydex.github.io/E2E/history/network/notes.html) · [the era-by-era page](https://deweydex.github.io/E2E/history/network/index.html)

### From ML to AI, for teachers

A three-day course for teachers of computer science and mathematics. It starts with fitting a straight line to data and a single artificial neuron, builds up to neural networks that read the MNIST digits, and then connects them to attention and the large language models behind today's chatbots. The schedule and the notebooks are in the [FromMLtoAI repository](https://github.com/deweydex/FromMLtoAI), and the pages for each day are on the [AI literacy](ai-literacy/) page.
