---
slug: teaching/computer-networks
title: Computer Networks 2+2
summary: Maths and programming done differently.
up: teaching
order: 4
colour: straw
---
## Monday, December 7

Warm-up for the first 45 minutes of today:

1. Create two variables that are named `first_number` and `second_number` .
2. Check if your two numbers add up to more than 20
    1. If so, add your two numbers up and then convert the answer to a string and store that string in a new, appropriately named, variable.
    2. If not add them up and add another 10 and then convert the answer to a string and store that string in a new, appropriately named, variable.
3. Print all the even numbers between 0 and the sum of your two numbers.
4. Print out the sum in reverse, so “24” becomes “42” (Note, you may assume the number has only two characters to start… can you figure out a way to reverse any number?)
5. Once you have all that, can you decrease your two numbers by 1 and add a loop that continues until one of the two numbers drops below 0?

Today we discussed functions and how they connect with computing. We also looked at how lists and functions sometimes go together, with two versions of the same function. NOTE: On Thursday we will have a practice skills demo where we try out a problem of the same scope as our skills demo that will come in January.

::file{title="Warm-up and functions, 7 December (notebook)" path="downloads/teaching/computer-networks/warm-up-and-functions-2026-12-07.ipynb"}

## Wednesday, December 2

Here we set up our github profiles, all became collaborators on a github repository where we decided on file naming conventions and discussed how we are going to start planning our various applications.

## Monday, November 30

Thinking through functions: using functions in math and python: drawing things with functions…

[A canvas of numbers: painting points and lines — dewlab](https://deweydex.github.io/dewlab/tutorials/a-canvas-of-numbers.html)

Homework: Please review loops and lists by Thursday!

[Experiments with lists: poke, prod and break — dewlab](https://deweydex.github.io/dewlab/tutorials/experiments-with-lists.html)

[Experiments with loops: round and round — dewlab](https://deweydex.github.io/dewlab/tutorials/experiments-with-loops.html)

## Thursday, November 26

[Experiments with a command line: planning a small system of our own — dewlab](https://deweydex.github.io/dewlab/tutorials/experiments-with-a-command-line.html)

## Thursday, November 19

[Experiments and Exercises — dewlab](https://deweydex.github.io/dewlab/experiments-and-exercises.html)

Look upon my works and despair!

This is a result of our LLM adventures today. The three notebooks and the plan behind them live in the everlearning repository. Open a file there and use the download button.

- [Notebook 1: Names and values](https://github.com/deweydex/everlearning/blob/main/programming/sources/python-first-notebooks/01-names-and-values.ipynb)
- [Notebook 2: Input and print](https://github.com/deweydex/everlearning/blob/main/programming/sources/python-first-notebooks/02-input-and-print.ipynb)
- [Notebook 3: Making decisions](https://github.com/deweydex/everlearning/blob/main/programming/sources/python-first-notebooks/03-making-decisions.ipynb)
- [The plan behind the notebooks](https://github.com/deweydex/everlearning/blob/main/programming/sources/python-first-notebooks/plan-for-three-notebooks.md)

## Monday, November 16

Today we are working through these three tutorials. See how far you get. If you are already comfortable with this material, feel free to move on to functions.

- [Experiments with lists](https://deweydex.github.io/dewlab/tutorials/experiments-with-lists.html)
- [Experiments with loops](https://deweydex.github.io/dewlab/tutorials/experiments-with-loops.html)
- [Experiments with list comprehensions](https://deweydex.github.io/dewlab/tutorials/experiments-with-comprehensions.html)

If those pages do not fit your style of learning and you are looking for something else, have a look at the pages in [Programming and Design Principles](https://deweydex.github.io/dewlab/programming-design-principles.html). They cover lists, loops and comprehensions in another way.

- [Lists and looping over them](https://deweydex.github.io/dewlab/tutorials/lists-and-sequences.html)
- [Repeating steps with loops](https://deweydex.github.io/dewlab/tutorials/repeating-yourself.html)
- [Comprehensions, grids and aliasing](https://deweydex.github.io/dewlab/tutorials/comprehensions-and-grids.html)

## Monday, November 9

First we will start off with looking at some of the programs that you have created over the weekend to solve your password problem:

A refresher of what your program was meant to do:

Asks the user for a password:

1. if the password is shorter than a certain number of characters, tell the user the password is too short
2. Below are three lists of functions that do things to strings: how might they help you to check whether the password is good or not?
    1. [a first list of functions](https://www.geeksforgeeks.org/python/python-string-methods/)
    2. [a second list of functions](https://www.w3schools.com/python/python_ref_string.asp)
    3. [a third list of functions](https://www.openpython.org/articles/python-string-methods-complete-guide)

Today I would like for us to think about what we did last Monday, where we saw how high we can count just using our hands, we will think through how we write numbers (by convention) and how computers write numbers (and why). This will lead us to Binary Numbers as well as numbers in any base…

### Let’s Think Through What We Want to Do:

### Let’s get two binary (1 or 0) digits from the user, and we want to print what happens when we add them! (as a bonus we can get 3 digits from the user and see what happens when we add them!) have fun with your if and elif and else statements! :)

Can we check that third input from the user using the same number of if statements? Maybe it is worth first expanding the number of if statements to see if you can combine some of them like we did in the third one below! :)

```
# Let's think through what we want to do:

# Let's get two binary (1 or 0) digits from the user, and we want to print what happens when we add them! (as a bonus we can get 3 digits from the user and see what happens when we add them!) have fun with your if and elif and else statements! :) 

usernumber1 = input("Type in either 1 or 0: ")
usernumber2 = input("Type in either 1 or 0: ")
usernumber3 = input("Type in either 1 or 0: ")

if usernumber1 == "1" and usernumber2 == "1" and usernumber3 == "0":
    print("adding", usernumber1, "and", usernumber2,"and", usernumber3, "Gives us 10")

elif usernumber1 == "0" and usernumber2 == "0":
    print("adding", usernumber1, "and", usernumber2, "Gives us 0")

elif (usernumber1 == "1" and usernumber2 == "0") or (usernumber1 == "0" and usernumber2 == "1"):
    print("adding", usernumber1, "and", usernumber2, "Gives us 1")

elif usernumber1 == usernumber2 == usernumber3 == "1":
    print("adding", usernumber1, "and", usernumber2,"and", usernumber3, "Gives us 11")

```

## Thursday, November 5

### Today we will do a bit of a programming refresher using the practice feature of our dewlab notebooks.

[First Term Review — dewlab Notebook](https://deweydex.github.io/dewlab/compose/notebook.html)

Let’s start with a couple little programs:

### Can You Make a Program That Does the Following?

1. Asks the user for a number
2. prints out a message saying what the user input
3. if the number is bigger than 1000 say that it is a big number
4. if the number is negative, say it is negative and to try to be more positive about things
5. pick a couple other numbers to test with funny responses (perhaps you think some numbers are unlucky or are a secret code? feel free to have fun with it! :) )
6. BONUS: if the number contains a decimal point “.” tell them they have input a decimal

### Practice:

- take two different numbers as input from the user
- convert the numbers from a string to an integer or a float
- print messages telling the user what is going on after every operation below
- add the two numbers together
- subtract the smaller number from the larger number
- multiply the two numbers together
- divide the smaller number by the larger number (so that we get something between 0 and 1)
- figure out a set of rules that tell you whether the number is a “good” number, and tell the user if it is…
- if it isn’t tell them their number is “not good” in as colorful a way as you would like

### At Home Practice: Can You Make a Program That Does That Following?

1. Asks the user for a password:
2. if the password is shorter than a certain number of characters, tell the user the password is too short
3. Below are three lists of functions that do things to strings: how might they help you to check whether the password is good or not?
    1. [a first list of functions](https://www.geeksforgeeks.org/python/python-string-methods/)
    2. [a second list of functions](https://www.w3schools.com/python/python_ref_string.asp)
    3. [a third list of functions](https://www.openpython.org/articles/python-string-methods-complete-guide)

## Monday, November 2

Today due to some internet issues we tried to figure out different ways of counting on one hand: the goal was to get more than 30 and it looks like we had some nice successes with some really creative strategies! From my side the important thing is that we learn how “placement” or “position” vs. “value” works, just how when we say 1234 we mean

```
1 * 1000 + 2 * 100 + 3* 10 + 4 *1 = 1 * 10**3 + 2 * 10**2 + 3 * 10**1 + 4 * 10**0 
```

We talked about how something as simple as “third finger up means add 4” and “second finger up means add 2” etc can have us able to count to 31 on one hand! :)

## Thursday, October 22

For the break: please sign up for and review [Khan Academy Intro to Python](https://www.khanacademy.org/computing/intro-to-python-fundamentals) its free and fab!

For [deweydex.github.io/dewlab](https://deweydex.github.io/dewlab) you can also have a look at the Dewey Track which is different feeling from the normal programming design principles track…

our practice today:

::file{title="What have we learned so far? (notebook)" path="downloads/teaching/computer-networks/what-have-we-learned-so-far.ipynb"}

## For over the Break: Reflection Due the Monday We Get Back

I would like you to write a reflection about both what you have done to learn programming so far and what has worked and what has not worked: what has made you feel frustrated, or tired, or that things aren’t working. If time has been an issue, go ahead and talk about that! The idea here is to reflect upon the first weeks of class and see why maybe my classes (maths and programming) have been more of a challenge than most. If I am doing something that is working for you (besides the bad jokes) and if I am doing something that annoys the absolute bajeezus out of you, this is the time to (nicely!) let me know. Most importantly: if you are feeling discouraged and that you need more material, or you need different types of practice, or need me to sit down with you one on one, this is the time to write that. I will not grade this reflection but it would mean a great deal to be able to understand what is going on in your head. If you are not comfortable writing in English or just articulating yourself via writing: you can record a voice message, you can type in whatever other language and I can translate it (some of them I might already speak!). In general the idea is to have this be a two way street of communication so we can figure out how best to support you in your learning.

## Monday, October 19

Starting Loops and discussing how to make REALLY safe passwords with probability and counting arguments! (Fancy terms for multiplying big numbers)

## Thursday, October 15

cementing if statements and variables with a username and password exercise

::file{title="Username and password exercise (Python)" path="downloads/teaching/computer-networks/username-and-password-2026-10-15.py"}

## Monday, October 12

review of variables and if statements

## Thursday, October 8

Bases (starting with Base 10)

Exponents as “the way we write numbers”

Review of Negative Exponents

Some dewlab resources associated with what we are covering with some references to some tutorials you might have looked at before:

[Numbers a computer can hold — dewlab](https://deweydex.github.io/dewlab/tutorials/numbers-a-computer-can-hold.html)

[Powers: the long way and the short way — dewlab](https://deweydex.github.io/dewlab/tutorials/the-long-way.html)

[Everything is ones and zeros — dewlab](https://deweydex.github.io/dewlab/tutorials/everything-is-ones-and-zeros.html)

[Number types, powers and logarithms — dewlab](https://deweydex.github.io/dewlab/tutorials/numbers-and-their-families.html)

## Monday, October 5

Bit improvised because we had some administrative issues in the morning:

1. Filling out your induction quizzes to get that 100% completion **on moodle!**
2. Working through [if statements](https://deweydex.github.io/dewlab/tutorials/making-decisions.html) and [variables](https://deweydex.github.io/dewlab/tutorials/storing-and-computing.html) on **dewlab**

## Thursday, October 1

Have a look at this sheet [The sheet for 1 October (Python)](downloads/teaching/computer-networks/first-sheet-2026-10-01.py) and see if you can upload it to dewlab  [dewlab Notebook](https://deweydex.github.io/dewlab/compose/notebook.html)

and see if you can solve that based on what we did last week!

After that we will discuss variables and types! :)

## Monday, September 28

We worked on our Exponents worksheet! :)

## Thursday, September 24

let’s go here and see how we get on making our first program: [dewlab Notebook](https://deweydex.github.io/dewlab/compose/notebook.html)

## Monday, September 21: A Different Type of Maths Class

1. Introduce topics we will cover, Assessments
    1. An Experiment for this year: [deweydex.github.io/dewlab](https://deweydex.github.io/dewlab)
    2. Why we will do math a bit differently
2. How to Learn Anything
3. Diagnostic: Figuring out where we are starting from
4. Check-in and Homework By Thursday:
    1.  if you haven’t already
    2. Have a look through  specifically the Integrated Maths and Programming track and write a few sentences about what you see, what you feel, and of course any bugs you find! (some helpful scaffolding questions follow):
    3.  (I swear there will be no more forms from me until December!) Note, this exercise is not graded: the goal is to see how you respond to a reflective task in a context where normally you might not be invited to reflect, and might try to “give me the right answer”

## Thursday, September 17: First Day of Class!

### Some Key Things Before Anybody Freaks Out:

No Moodle for a while (will likely come mid October)

No big things to remember or keep track of (we will discuss more details on Monday)

This is where stuff will live for a bit ( [jsaaron.com](https://jsaaron.com) &gt; Current Teaching &gt; Computer Networks 2+2), feel free to bookmark

### Plan for Today:

1. Nametag Experiment
2. Debrief
3. Writing out our first Algorithm
4. A different kind of Class: How we learn together
5. Getting to Know You As A Human Being Form

### Some Resources to Explore:

[Khan Academy Intro to Python](https://www.khanacademy.org/computing/intro-to-python-fundamentals)

[Codecademy.com](https://Codecademy.com)

[boot.dev](https://boot.dev)

some stuff from me:

[deweydex.github.io/dewlab](https://deweydex.github.io/dewlab)

This is a bit of an experiment that I am building— it is not clear how much we will use this year as everything is pretty fresh, but we will use material like it and you are more than welcome to explore and give feedback!

### What You Can Expect for Next Week

Issues with Email or Moodle? Send an email (potentially from your personal email) to Terry!
