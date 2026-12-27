---
slug: teaching/2024-25/programming-design-principles
title: Programming Design Principles
summary: Dundrum
up: teaching/2024-25
order: 68
---
## Group work questions:

What did I struggle with and ask for help about? Where did I give help?

What did I learn from my colleague? What changes did I make?

What was easy/difficult/unexpected about our communication? (Eg. found we had to use variable names a lot, indices, function names, etc.)

Any other reflections, areas you would like to improve or areas that you think went well.

## Skills Demo 1 

::file{title="Programming Design Principles Skills Demo.ipynb" path="downloads/teaching/2024-25/programming-design-principles/Programming-Design-Principles-Skills-Demo.ipynb"}

## Skills Demo 2 

On Moodle or [Link to Colab](https://colab.research.google.com/drive/1iBUbw2NYNO0Bbia-nQDao69S0tF16huu?usp=sharing)

## Practice Problems for Python:

Some practice problems for your python adventures—solutions will be provided as I make them, if there are any errors or issues please let me know! :) 

::file{title="practice-problems-1.py" path="downloads/teaching/2024-25/programming-design-principles/practice-problems-1.py"}

::file{title="practice-problems-1-solutions.py" path="downloads/teaching/2024-25/programming-design-principles/practice-problems-1-solutions.py"}

::file{title="practice-problems-2.py" path="downloads/teaching/2024-25/programming-design-principles/practice-problems-2.py"}

::file{title="practice-problems-3.py" path="downloads/teaching/2024-25/programming-design-principles/practice-problems-3.py"}

::file{title="practice-problems-4.py" path="downloads/teaching/2024-25/programming-design-principles/practice-problems-4.py"}

::file{title="practice-problems-other.py" path="downloads/teaching/2024-25/programming-design-principles/practice-problems-other.py"}

::file{title="practice-problems-5.py" path="downloads/teaching/2024-25/programming-design-principles/practice-problems-5.py"}

::file{title="practice-problems-6.py" path="downloads/teaching/2024-25/programming-design-principles/practice-problems-6.py"}

::file{title="practice-problems-7.py" path="downloads/teaching/2024-25/programming-design-principles/practice-problems-7.py"}

Khan Academy Class (Optional but Recommended): [https://www.khanacademy.org/join/MAR9BPAP](https://www.khanacademy.org/join/MAR9BPAP)

[Our Group Code Experiments:](https://www.khanacademy.org/python-program/map-making-group-coding/4910017609646080)[https://www.khanacademy.org/python-program/map-making-group-coding/4910017609646080](https://www.khanacademy.org/python-program/map-making-group-coding/4910017609646080)

[https://www.khanacademy.org/python-program/slicing/4824728708497408](https://www.khanacademy.org/python-program/slicing/4824728708497408)

[https://www.khanacademy.org/python-program/reverse/6465531776253952](https://www.khanacademy.org/python-program/reverse/6465531776253952)

## Temporary Project Page for PDP

### **Game Map Experiment**

**Soft Due Date (Practice):** Friday, October 18th (Class-time)

**Assignment Directions**

Hey there, future game developers! 😄 In this informal assignment, you'll be creating the magic behind a text-based game map. Imagine a world where you define the coordinates, measure distances, set dimensions, and add exciting points of interest. Plus, you'll sprinkle in some flavour text and make the map interactive for users! If you'd like to create a visual map using an image, ASCII art, or some other visual representation, that's great! Let me know, and I'll help figure out a way that works given your level! 😊 Note, this assignment will not be graded, it is designed to give you a chance to break down a big problem into smaller chunks and try out some of what you have learned so far. Next week we will go through some of the ideas that various folks have come up with, give some informal feedback, and celebrate your progress. Ready to dive in? Let's go!

**Steps to Consider:**

**1. Define the Coordinate System:** You will likely need to create a function to establish a coordinate system for your map. This could be a grid or any other system that fits your awesome design. Think about what kind of data structure (e.g., lists, tuples) would best represent your coordinates.

**2. Measure Distances:** See if you can write a function to calculate the distance between two points on your map. You might want to use Euclidean distance or another method that works for you like Manhattan distance if you are using a city-grid. Consider whether you need floats or integers for your calculations.

**3. Set Dimensions and Scale:** Try to develop functions to set the dimensions and scale of your map. Decide how large your map will be and how distances will be represented. Perhaps write a function that checks whether a given point of interest (or the player) is on the map. Think about what data structure might best store map dimensions and scale. Note that this could literally just be variables that declare the size of the map, or a function that allows you to change the map size (might be a 3 liner!). For units and scale (like meters or km)  that might only really come up if you are printing things for the user, or are somehow scaling in and out (we can talk about scaling as that's a fun one!)

**4. Add Points of Interest:** Perhaps you would find it interesting to create a function to add points of interest to your map. These could be locations, landmarks, or other cool spots that make your map unique. How will you represent their position? How will you represent their names? Are there other features or categories you would like to use? What kind of data structure might be helpful here? Lists or dictionaries could be very useful.

**Comments are Help for Present and Future You: Make sure to comment on nearly every line of code. Comments serve as a way to remind yourself of your intentions for each line and to explain your code to others who may read it. This practice is essential for clear and maintainable code.**

**Some things that might be fun to add:** 

- **Incorporate Flavor Text:** If your map is set in a specific place, whether fictional or real, see if you can find opportunities to include descriptive text for different areas of your map. This will enhance the narrative and make the user experience more immersive. Strings will be essential here.
- **Provide Directions:** While certainly not required, it might be fun to implement a function to give directions from one point to another on the map. This could involve simple cardinal directions (north, south, east, west) or more detailed instructions. How might you implement or depict roads? Can you do so with just text or do you prefer a visual approach? Think about how you might represent these directions: how might they be calculated or shown to the user?
- **Enable User Interaction:** You are welcome to just have the user interact with the functions that allow users to interact with the map. This could include moving to different points, examining locations, or other interactive elements. Consider what data structures will make user interactions efficient and intuitive.

Remember, if you need help with loops, classes, or Python function definitions, I'm here to assist you. Let's create something amazing together! 🚀
