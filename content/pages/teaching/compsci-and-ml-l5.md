---
slug: teaching/compsci-and-ml-l5
title: Computer Science and Machine Learning L5
summary: Maths and web done differently. The newest week is at the top.
up: teaching
order: 3
colour: sage
---
## Winter Break and the Rest of Our Year

::file{title="The Rest of Our Year 2027 A4" path="downloads/teaching/compsci-and-ml-l5/the-rest-of-our-year-2027-a4.pdf"}

::file{title="The Rest of Our Year 2027 A3" path="downloads/teaching/compsci-and-ml-l5/the-rest-of-our-year-2027-a3.pdf"}

Have a fantastic winter break, everyone! You have done fantastic work this year, and it has been really great to see your progress.

Let's take a moment to celebrate how far you have come. Most of you walked into class without knowing any Python and without much in the way of maths. Now you seem comfortable juggling super abstract concepts and creating real programs from start to finish.

### Over the Break

The one thing to look at is the series on compression and intelligence by 3Blue1Brown. I think it is best to start with the third video:

1. [Part 3: This algorithm changed how I think about compression](https://www.youtube.com/watch?v=qbsb9DpdZ6s) (37 minutes)
2. [Part 1: How to invent entropy](https://www.youtube.com/watch?v=l6DKRf-fAAM) (31 minutes)
3. [Part 2: Cross-entropy](https://www.youtube.com/watch?v=GlYgs6v2YfU) (34 minutes)

If you would like a challenge, dewlab has plenty in [Experiments and Exercises](https://deweydex.github.io/dewlab/experiments-and-exercises.html). The later sections of [Number Patterns](https://deweydex.github.io/dewlab/tutorials/experiments-with-number-patterns.html), [Slopes](https://deweydex.github.io/dewlab/tutorials/experiments-with-slopes.html) and [Coin Flips](https://deweydex.github.io/dewlab/tutorials/experiments-with-coin-flips.html) have some cool questions to explore.

If you want to get ahead on object-oriented programming, [Classes and Objects](https://deweydex.github.io/dewlab/tutorials/objects-and-classes.html) is a good place to begin, and the [full series](https://deweydex.github.io/dewlab/fundamentals-of-oop.html) continues from there.

For some bonus super cool material, have a look at two videos by Freya Holmér: [The Beauty of Bézier Curves](https://www.youtube.com/watch?v=aVwxzDHniEw) and [The Continuity of Splines](https://www.youtube.com/watch?v=jvPPXbo87ds).

### When We Get Back

We are back on Wednesday, January 6, and you have me in the afternoon. We will bring together all the things we did before the break. Here is the plan, week by week:

**January**

- 6–8: on Wednesday, a review of what we have done so far; on Friday, January 8, a makeup class, since we are missing Tuesday
- 11–15: statistics and distributions, and how they relate to functions and calculus
- 18–22: calculus in one week, and our first exam review
- 25–29: Skills Demo 2

**February**

- 1–5: Markov chains, part 1, which we have already met as graphs with probabilities (closed on Monday, February 1)
- 8–12: Markov chains, part 2, and a Web Authoring review
- 15–19: mid-term break
- 22–26: Skills Demo 3

**March**

- 1–5: gradients and learning loops
- 8–12: learning loops, continued, and a little exam review
- 15–19: trigonometry: learning a wave with a loop (closed on Wednesday, March 17)
- March 22 to April 2: spring break

**April**

- 5–9: review, including a Web Authoring review
- 12–16: our neural network project, a little network that can recognise digits
- 19–23: first exam week, which we will try to keep free of exams
- 26–30: exams, and your Web Authoring project is due by Friday, April 30

I am open to other data ideas for the neural network project, if you have some by the time we get to Markov chains.

If you would like a head start on neural networks, Welch Labs has two good playlists: [Neural Networks Demystified](https://www.youtube.com/playlist?list=PLiaHhY2iBX9hdHaRr6b7XevZtgZRa1PoU) (7 videos) and [Learning to See](https://www.youtube.com/playlist?list=PLiaHhY2iBX9ihLasvE8BKnS2Xg8AhY6iV) (15 videos).

We have two more breaks this year. The February break runs from the 15th to the 19th, and we come back on **Monday, February 22**. The spring break runs from March 22 to April 2, and we come back on **Monday, April 5**.

### Exams and the Web Authoring Project

The exam weeks are the weeks of **April 19** and **April 26**. We will try to hold all three exams in the second week: Computational Methods, Maths for IT, and Fundamentals of Object-Oriented Programming (FOOP).

Your Web Authoring project, which brings in work from each of your skills demos, is due by the end of exams, **Friday, April 30**.

See you in January!

Josh

## Week of December 14th: Assessment Week

In our makeup classes we went back to encoding, which took us from trees all the way to entropy.

1. **Trees and binary:** How do we encode a tree? If it is a binary tree, we can describe the whole tree with one binary string, which is pretty cool!
2. **Really big patterns:** What if the tree is really complex, but has one really big pattern in it? All of a sudden we need to encode it differently.
3. **Zipf's law and power laws:** A few things turn up very often, and most things turn up rarely. How many bits are we using for each?
4. **Order versus disorder:** Why are some trees really easy to encode and others really hard? We needed a way to describe that difference, and that led us to **entropy**.

## Tuesday December 8th:

### Warm Up:

Please write the following functions in python without any external libraries or functions (except `.sorted()`):

In all three cases, assume `data` is a list of numbers and the return type is `float`… *be sure to test your functions on data that might produce strange or interesting results!*

```
def mean(data): 
# return the average of a list of numbers

def median(data): 
# return the middle value of a list of numbers (note: what do we do when we have an even number of entries?)

def mode(data): 
# return the most frequent entry in a list of numbers. (Note: What should we do if there are multiple?) 
```

### Review and Next Steps

Probability vs. Statistics Review

Events vs. Distribution Review

Frequency, Value, and Time

### Playing Around with Distributions

Challenge: In pairs let’s do the following: How would you go about creating four lists of numbers that look very different when we plot their frequency but have the same mean median and mode? Hint: it might help to start with super small lists of numbers (eg. with only 3 entries) but then lets see if we can grow them to have a dozen or so entries.

If you are finished faster than expected: have a look at this page on dewlab which has some nice ways of making graphs (search for *histogram)* [Statistics: averages, spread and frequency — dewlab](https://deweydex.github.io/dewlab/tutorials/making-sense-of-data.html)

Below might be a good starting point for graphing your distributions

```
import matplotlib.pyplot as plt
radii = [4, 7, 8, 5, 76, 67, 52, 42, 2, 1]
small_enough = [r for r in radii if r <= 25]
plt.hist(small_enough, bins=50, edgecolor="black")
plt.axvline(mean(radii), color="red", linestyle="--", label="mean")
plt.axvline(median(radii), color="green", linestyle=":", label="median")
plt.xlabel("radius, in Earth radii")
plt.ylabel("planets")
plt.legend()
print(len(radii) - len(small_enough), "planets larger than 25 Earth radii are left off the chart")
```

### Types of Distributions

Uniform Distributions

Normal Distributions

Skewed Distributions

Bimodal Distributions

Power (Pareto) Distribution

### Frequencies in Documents

### Review and Reflection

### **[Click on this text to go to your college email and answer the following questions:](mailto:joshuaaaron@dcfe.ie?subject=11-Week%20Maths%20Reflection&body=1.%20How%20did%20the%20first%2011%20weeks%20go%3F%0D%0A%0D%0A%0D%0A2.%20What%20went%20well%3F%20What%20did%20you%20enjoy%3F%0D%0A%0D%0A%0D%0A3.%20What%20was%20challenging%3F%20Where%20are%20you%20perhaps%20feeling%20discouraged%20or%20apprehensive%2Fnervous%3F%0D%0A%0D%0A%0D%0A4.%20What%20were%20your%20biggest%20personal%20successes%20and%20struggles%20this%20term%3F%0D%0A%0D%0A%0D%0A5.%20Let%E2%80%99s%20think%20through%20some%20things%20that%20were%20unexpected%20this%20year%3A%20what%20didn%E2%80%99t%20you%20expect%20to%20see%2C%20learn%2C%20do%2C%20or%20feel%3F%0D%0A%0D%0A%0D%0A6.%20Are%20there%20changes%20you%20would%20make%20to%20how%20we%20are%20engaging%20in%20Maths%20class%3F%20Do%20you%20have%20any%20suggestions%20for%20how%20to%20improve%20our%20classes%20together%3F%0D%0A%0D%0A%0D%0A7.%20What%20are%20three%20questions%20you%20might%20have%20or%20you%20think%20a%20colleague%20might%20have%20for%20Josh%3F%0D%0A%0D%0A)**

> *How did the first 11 weeks go?*

> *What went well? What did you enjoy?*

> *What was challenging? Where are you perhaps feeling discouraged or apprehensive/nervous?*

> *What were your biggest personal successes and struggles this term?*

> *Let’s think through some things that were unexpected this year: what didn’t you expect to see, learn, do, or feel?*

> *Are there changes you would make to how we are engaging in Mathis class? Do you have any suggestions for how to improve our classes together?*

> *What are three questions you might have or you think a colleague might have for Josh?*

## Friday November 4th:

Probability vs. Statistics

Events vs. Distributions

Philosophical Ideas: Infinity and language…

> A thousand monkeys on a thousand keyboards will **eventually** produce the completed work of Shakespeare

Long Tail and Distributions over Language

Highly improbable **specific** events/outcomes: improbable things happen all the time!

## Monday November 30th:

Skills Demo in maths and programming from Monday through Wednesday! Please go to Terry’s Moodle to download and upload your assignment Each day!

NOTE: We DO have class on Friday! Next week we will ALSO have class Tuesday Morning at 9am in Room 18!

Friday’s Class we will discuss the beginnings of statistics and how we move from thinking about “events” to “distributions” … We will go through things like average, median, and mode, and how those don’t really capture how a distribution looks. A few other key ideas are things like Long Tails, uniform vs. normal (Gaussian) distributions, and other notions of what it means to be random.

As part of this we will discuss grading for your assessments and how we DO NOT grade on a curve and why (and why maybe you will indeed see that in university).

## Monday 23 November With Killian:

Some Exercises: [Experiments and Exercises — dewlab](https://deweydex.github.io/dewlab/experiments-and-exercises.html)

## Wednesday November 18th:

[Practices with Lists](https://deweydex.github.io/dewlab/tutorials/experiments-with-lists.html)

[Practice with Loops](https://deweydex.github.io/dewlab/tutorials/experiments-with-loops.html)

Some other practice for you in the same style:

[Shorter Exercises (Like the lists and loops)](https://deweydex.github.io/dewlab/experiments-and-exercises.html)

## Friday November 13th:

Today we will discuss the following administrative topics:

1. What we have covered so far this year:
2. What we will discuss through the end of December:
3. What we will cover after December (with some loose scheduling)
4. What Assessments will look like for the three classes that you have with me (and with Terry as we integrate most of our assessments)

In terms of actual mathematics: we talked about probability (and combinations and sets) using three nested shapes (three squares and three circles)

## Wednesday November 11th:

What does probability see and what does it ignore?

How do we think about experiments and “events” in probability?

Multiplying vs. Adding: when do we do which?

### Part 2: Questions for Cem Sanli

1. [What are you studying at DCU](https://www.dcu.ie/courses/undergraduate/school-computing/data-science-and-artificial-intelligence#prospectus-fees), and what has the experience been like so far? Which modules are you taking? What does an ordinary week look like? What has surprised you?

![DCU year 1 and 2](downloads/teaching/compsci-and-ml-l5/dcu-year-1-and-2.png)

2. How closely does the course match what you expected from a degree in Data Science and Artificial Intelligence?  
How much is mathematics, programming, statistics or working with data? How much is directly about AI?

3. What has felt familiar from last year?  
Think about Python, web authoring, problem-solving, mathematical notation, assignments or ways of working.

4. What has been easiest to adjust to, and what has been hardest?  
Consider the pace, workload, independence, lectures, labs and asking for help.

5. What are you doing in mathematics now?  
Linear algebra, calculus, probability or statistics: which ideas are new, and which connect to things you learned last year?

6. Has the way you think about mathematics changed?  
Compare how you approached unfamiliar problems at the beginning of last year with how you approach them now.

7. How are you using programming in the degree?  
What languages and tools are you using? Are assignments larger or more open-ended? What matters besides making the code run?

8. Do you approach writing and explaining your thinking differently now?  
Think about comments, documentation, writing out mathematical reasoning, talking problems through and explaining choices to someone else.

9. Can you recall a moment when something difficult began to make sense?  
What helped: repeated attempts, an explanation, discussion, experimenting, a mistake or a change in how you framed the problem?

10. What do you do when you get stuck?  
How do you decide whether to keep trying, look something up, ask a classmate, speak to a lecturer or use an AI tool?

11. How are AI tools used on your course?  
Distinguish using AI to help study or code from understanding how models work. What are the expectations around assignments?

12. What is different about learning at university compared with further education?  
Think about support, feedback, classmates, assessment, independence and the relationship with lecturers.

13. Looking back, what would you do differently during your year here?  
What would you practise more, take less seriously, ask about sooner or make more time for?

14. What would you say to someone here who thinks they are not a maths or computing person?  
Is there something you believed about your own abilities, or about what these subjects are, that you no longer believe?

## Friday November 6th:

To start, we will spend today on lines. Let’s look at how a slope describes a line, and how we can draw one, first on a graph and then on our canvas of numbers.

There are two ways in, choose which one best matches your level and what you have recently worked on. **If you weren’t here before break for the two math classes that week, it might be worth going for option two!**

1. **If you worked through Painting with Numbers before the break,** let’s pick up where we left off with painting a line. [A canvas of numbers: painting points and lines](https://deweydex.github.io/dewlab/tutorials/a-canvas-of-numbers.html) is the first page of the series, and [Lines from equations: painting y = ax + b](https://deweydex.github.io/dewlab/tutorials/lines-from-equations.html) is the page about painting a line from its equation. [Strings and polygons: curves from straight lines](https://deweydex.github.io/dewlab/tutorials/strings-and-polygons.html) might be a place to jump next if you are feeling confident The whole series sits under [Computational Methods](https://deweydex.github.io/dewlab/computational-methods.html).
2. If you would like to come at lines from graphs first, [Functions and their graphs](https://deweydex.github.io/dewlab/tutorials/drawing-functions.html) shows how to draw a graph, and [Straight lines: slope, and the line that breaks the formula](https://deweydex.github.io/dewlab/tutorials/slope-and-lines.html) looks closely at slope.

These are both approaches to understanding how we might answer the question: How is a curve different from a line, and can we draw one with the tools we already have? Which will lead us to the whole class of functions called polynomials—which will lead us to the more general idea of a “function approximator” … which is literally what those giant matrices are that find themselves within LLMs!

Just an update: we will have more information about assessments from you in the coming weeks: our first assessment for programming and mathematics will be in two weeks, but never fear, there will be plenty of practice between now and then and you will have plenty of time for the skills demo! :)

## Wednesday November 4th:

Today we tackled two problems:

1. Given an image with resolution of n pixels by m pixels (we started small with 1 by 2 and then 2 by 2 and then 4 by 4, eventually seeking an answer for 9 by 13) how many different black and white images are there? What happens when we have more than two colors?
2. A typical digital clock has a 7 segment display for each number, this can be viewed as a 7 pixel black and white image for each number in a given time and since there are 4 numbers in (most) times, we have 28 pixels total. How many overall black and white images are there with 28 pixels? How many of those images are valid times? What percentage is that of the total number of images? Does that surprise you? If we were learning valid times from that amount of images, how would we “do” that? What challenges might arise

## Friday October 23rd:

Let’s go here! :)

[https://deweydex.github.io/dewlab/tutorials/a-canvas-of-numbers.html](https://deweydex.github.io/dewlab/tutorials/a-canvas-of-numbers.html)

The main focus today is encoding a line. We will look at how to put a line into a box of numbers, which involves rounding, and at how to look at a box of numbers and do things to it. That second idea connects directly to linear algebra.

- First, let’s practise the new version of the Painting with Numbers 1 notebook. Get as far as the canvas section, and then see if you can make a horizontal line and a vertical line on your canvas.
- Copying and references versus values: what happens when two names share one list, and the standard ways to make a real copy.
- Painting a line: how we solve it, and why rounding comes into it.

:::callout{type="tip"}
If you are really stuck making the canvas, try the code below. The canvas is not the main focus today, so please do not spend the whole session on it.
:::

```python
def make_canvas(rows, columns):
    canvas = []
    for row in range(rows):
        canvas.append([0] * columns)
    return canvas
```

## Wednesday October 21st:

Today, go ahead and have a look at the following notebook, you can either use [vscode](https://code.visualstudio.com/download?_exp_download=d53503e735) or dewlab’s notebook feature (above) to open a notebook. To start, let's make sure we are all on the same page and are able to open the notebook. Once you have a notebook open and are sure that python runs where you are—go ahead and get started! :) We will discuss the beginning together, and then go through some ideas that will lead us to some very cool stuff…

::file{title="Painting with Numbers 1 (notebook)" path="downloads/teaching/compsci-and-ml-l5/painting-with-numbers-1.ipynb"}

If you are feeling really stuck you can try this solutions guide out—but there are lots of ways of solving these problems—so don’t be discouraged if your answer is different!if you want a quick pdf for some reason (some folks, like looking at the answers in pdf so they still type the code in their own notebook).

::file{title="Painting with Numbers 1, solutions (notebook)" path="downloads/teaching/compsci-and-ml-l5/painting-with-numbers-1-solutions.ipynb"}

Bonus! These go beyond what we need for this class (though we will talk a bit about convolutions and kernels after the break) but might be fun! OPTIONAL and NOT ASSESSED!

::file{title="Painting with Numbers 2 Student" path="downloads/teaching/compsci-and-ml-l5/painting_with_numbers_2_student.pdf"}

::file{title="Painting with Numbers 2 (notebook)" path="downloads/teaching/compsci-and-ml-l5/painting-with-numbers-2.ipynb"}

## Friday October 16th:

Graphs: Nodes and Edges

Figuring out how to write down graphs (Numbering nodes)

Encoding and Decoding: Adjacency Matrices and Adjacency Lists

Weights and edges

How graphs relate to matrices (box of numbers = adjacency matrix with weights)

How this leads us to neural networks

## Wednesday October 14th:

COLLEGE CLOSED DUE TO STRIKE ACTION!

As we round out the month of October we want to slowly be integrating more programming into our maths, so our number one priority is getting clear on the basics: this means going through variables, if statements, and loops and lists in programming, as well as going back and figuring out where there are gaps in our maths backgrounds (this link might help on that front [The Zen of Slashes and Surds — dewlab](https://deweydex.github.io/dewlab/zen-of-slashes-and-surds.html))

If you are raring to go and feeling caught up… have a look at the matrices sections on dewlab: if you are new to loops, no worries at all, there are plenty of loop tutorials either on dewlab itself or [Matrices: adding, scaling and transposing a grid of numbers — dewlab](https://deweydex.github.io/dewlab/tutorials/grid-of-numbers.html)

## Friday October 9th:

Some Resources for you to think about that we will use throughout the year:

For those who fear fractions or avoid exponents, this is a nice place to fill in some mathematical gaps

[The Zen of Slashes and Surds — dewlab](https://deweydex.github.io/dewlab/zen-of-slashes-and-surds.html)

This is the programming that we discussed over the past weekish as Terry has been away, there are two “routes” or paths the “typical” route and the Dewey track, which has a different feel. Both cover the same material so feel free to explore both or either!

[Programming and Design Principles — dewlab](https://deweydex.github.io/dewlab/programming-design-principles.html)

[The Dewey Track — dewlab](https://deweydex.github.io/dewlab/dewey-track.html)

For maths in general there are a few different routes on dewlab, but also the worksheets that we have discussed in class can be found here: [Maths worksheets](maths-worksheets/)

## Wednesday October 7th

### Another Form! YAYYYY! Please answer by Friday Afternoon at 3pm as we will have a guest next Wednesday!

Vectors, Matrices and Indices

Adding and Subtracting Vectors, Adding and Subtracting Matrices

Dimension — A Scary Word but Simple Idea

### Going through the process of creating Maths:

1. Try out some examples — start with simple ones, but then see if you can find some tricky edge cases to play around with…
2. See if you can pick out patterns and group those examples together— can you write, in words, what the pattern is that you notice?
3. Can you translate your pattern into an equation? You can use either mathy variables or pythony variables, both are fine—the idea is to write things in a more symbolic or exact notation so they are less ambiguous and another person could follow the pattern…
4. Once you have your pattern, verify! See if you can try some new examples, can you make a list of examples that lead you to your pattern?

Creating our own problems for Friday and Wednesday:

1. Can you create a couple pairs of vectors that add together to make a vector full of 0s? What pattern do you notice?
2. Can you make a few pairs of matrices that add together to make a vector full of 0s? do you notice a different pattern?
3. if we add two matrices `A` and `B` together and then swap two rows (let’s call the rows `n` and `m`) lets call that result `C`… then let’s take matrix `A` and swap rows `n` and `m` and then swap the same two rows (`n` and `m)` in matrix`B` and then add the resulting matrices together… how does our answer, which we can call `D`  compare to `C` ? Are they the same? Different? Is something swapped?
4. When we solve a system of equations like

> `ax + by = c`

> `and`

> `dx + ey = f`

1. what operations do we use? (what do we add, subtract, divide and multiply to get `x or y`  to be alone on one side? (Hint: how do their coefficients, the numbers in front of the variables, change?)
2. can you come up with the general answer in terms of `a, b, c, d, e, f?`  Hint: your answer would look like: `x = ???`  and `y = ???`
5. Given that the side lengths of a right triangle follow the following pattern…

```
longest_leg**2 == first_leg**2 + second_leg**2
```

How do we find the length or *magnitude* (which we can creatively call `length`) of a 2-dimensional vector with coordinates `[a, b]` ? What is the length of the vector when we divide each entry by `length`  (meaning `[a/length, b/length]`? How might this work for 3 or 4 or n-dimensional vectors?

**What we will think about over the next week:** given 1 through five and our origin of matrices as a system of equations… how do these relate to the rules by which we solve systems of equations?

## Friday October 2nd

A pause on web authoring for a couple weeks: feel free to check out dewlab and associated repos, we will pick Web Authoring back up in Mid October

Functions: promises, input, output, process

Slope - how a number can represent an idea

Lines and dimension

Graphing Lines

What it means for something to be linear

Creating math: adding up boxes of numbers

places to look at that cover what we have discussed this week:

- 3Blue1Brown:
- Dewlab Links:
    - [The Zen of Slashes and Surds — dewlab](https://deweydex.github.io/dewlab/zen-of-slashes-and-surds.html)
    - [Functions and their graphs — dewlab](https://deweydex.github.io/dewlab/tutorials/drawing-functions.html)
- Khan Academy:[Math: Essentials | Math | Khan Academy](https://www.khanacademy.org/math/math-essentials)

## Wednesday September 30th

Observations — policies — actions

How data are observations: lists of lists

Learning a Line:

How we do it

What things we think about: simplicity, going through points, direction, spread

Tricks and stumbles: “Center” or “average”  or “middle”

How we might think about functions (brief intro)

How we might think about error (distance to something)

How functions relate to lines—what we have to learn

Intro to the guess and check loop

Demo (failed, will try again Wednesday)

## Friday September 25th

## Wednesday September 23

Diagnostic in Room 17! No need to prepare and no need for a calculator—pen or pencil might come in handy though!

## Friday September 18th, 2026

- [Our First Neural Network](https://playground.tensorflow.org/) How maths fits together
- Discussion of our Modules
- How our three modules will fit together
- Walking Around Campus + Induction Part 2
- Github Accounts: My GitHub: [GitHub.com/deweydex](https://GitHub.com/deweydex)
- GitHub Pages
- Dewlab Experiment (Find on my GitHub)

### This Week:

- **Wednesday:** Figuring out what you are currently struggling with and what you know deeply
- Introduction to Khan Academy (for more practice and filling gaps in your understanding) After you complete your assessment:  When you have done this, please let me know and we can discuss your maths needs and goals as well as where we can go from here.
- **Friday**: Josh waxes rhapsodic (says pretty words) about:
    - Objects
    - Functions and operations
    - Tuples, Lists, Matrices (Numbers in Lines and Boxes)
    - Composition and Types of Functions and Representations (Recursion, Probability, Distributions)

### Mathematical Challenges: (for fun)

- Project Euler
- Euclidea
- Socratic

### Graphing and Solving Equations:

- Wolfram Alpha
- Desmos

### Where we are headed:

- A full implementation of a neural net in python [https://machinelearningmastery.com/implement-backpropagation-algorithm-scratch-python/#](https://machinelearningmastery.com/implement-backpropagation-algorithm-scratch-python/#)
- [https://www.kaggle.com/learn/intro-to-machine-learning](https://www.kaggle.com/learn/intro-to-machine-learning)

### Bonus Practice (at home or if you feel you are comfortable with the material):

Using Pseudocode in a Jupyter Notebook let’s aim toward describing a method for computing addition (or, in order of difficulty, subtraction, multiplication, division) as you learned in grade school. We assume that each number is broken into a number of digits.

Warm Up: Equality

Given two strings of the same unknown length, with some number of symbols, how would you determine if the two strings are equal?

Challenge 0: Same Length

Given two strings, how would you determine if the strings are the same length. As a bonus, see if you can use a method that you create that find the length of a string... (otherwise you can just assume we have a way of knowing a strings length.)

Challenge 1: Digit Sum

Given two lists of the same length where each entry in the list is a number, how would you write down a process for getting a new list where each entry is the sum of the two lists at that same entry?

Challenge 2: Primary Sum

Given two positive integers represented as lists of positive integers where each entry in the list is a digit 0-9 (or if you are feeling fancy 0 to some `base`) where each entry in the list we think of as its “place” within the number in base 10. How would you write down a process for getting a new list where the entries represent the two original numbers added up? (Bonus, what happens if one of the two is negative, singled by the first integer on the left being negative?)

**Optional Coding Challenge:** If you would like to use a Jupyter Notebook (and write code) you are welcome to try the above questions as a series of exercises (this may relate to a future assessment). **Note:** this uses aspects of python you haven’t learned yet, so the idea is first to describe these in English. (If you want to try code, go head of course, but only after writing in English.)
