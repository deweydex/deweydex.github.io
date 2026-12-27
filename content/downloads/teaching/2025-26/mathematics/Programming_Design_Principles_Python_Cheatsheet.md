# Python Quick Reference Guide
**Programming and Design Principles (5N2927)**  
**QQI Level 5 | Dublin and Dún Laoghaire ETB**  
**Instructor: Josh Aaron**

---

## Basic Syntax

### Comments
```python
# Single line comment

"""
Multi-line comment
or docstring
"""
```

### Print Output
```python
print("Hello, world!")
print("Value:", 42)
print(f"Name: {name}, Age: {age}")  # f-strings (formatted)
```

### Input
```python
name = input("Enter your name: ")
age = int(input("Enter your age: "))      # Convert to integer
price = float(input("Enter price: "))     # Convert to decimal
```

---

## Variables and Data Types

### Assignment
```python
name = "Alice"          # String
age = 25                # Integer
height = 1.75           # Float
is_student = True       # Boolean
```

### Type Conversion
```python
str(42)         # "42"  (integer to string)
int("42")       # 42    (string to integer)
float("3.14")   # 3.14  (string to float)
int(3.7)        # 3     (float to integer, truncates)
```

### Multiple Assignment
```python
x, y, z = 10, 20, 30
a = b = c = 0
```

---

## Strings

### Common Operations
```python
text = "Hello World"

text.upper()           # "HELLO WORLD"
text.lower()           # "hello world"
text.strip()           # Remove whitespace from ends
text.replace("H", "J") # "Jello World"
text.split()           # ["Hello", "World"]
len(text)              # 11 (length)
text[0]                # "H" (first character)
text[-1]               # "d" (last character)
text[0:5]              # "Hello" (slicing)
```

### String Concatenation
```python
first = "Hello"
last = "World"
full = first + " " + last           # "Hello World"
full = f"{first} {last}"            # f-string (preferred)
```

### Checking Contents
```python
"Hello" in text        # True
text.startswith("He")  # True
text.endswith("ld")    # True
text.isdigit()         # False (checks if all digits)
```

---

## Math Operations

### Basic Operators
```python
+     # Addition
-     # Subtraction
*     # Multiplication
/     # Division (always returns float)
//    # Floor division (returns integer)
%     # Modulus (remainder)
**    # Exponent (power)
```

### Examples
```python
10 + 3    # 13
10 - 3    # 7
10 * 3    # 30
10 / 3    # 3.333...
10 // 3   # 3
10 % 3    # 1
10 ** 3   # 1000
```

### Math Module
```python
import math

math.sqrt(16)      # 4.0
math.floor(3.7)    # 3
math.ceil(3.2)     # 4
math.pi            # 3.14159...
```

---

## Comparison and Logic

### Comparison Operators
```python
==    # Equal to
!=    # Not equal to
>     # Greater than
<     # Less than
>=    # Greater than or equal to
<=    # Less than or equal to
```

### Logical Operators
```python
and   # Both must be True
or    # At least one must be True
not   # Reverses True/False
```

### Examples
```python
age >= 18 and age < 65
score > 60 or has_bonus
not is_valid
```

---

## Control Structures

### If Statements
```python
if condition:
    # code block
elif another_condition:
    # code block
else:
    # code block
```

### Example
```python
if score >= 90:
    grade = "A"
elif score >= 80:
    grade = "B"
elif score >= 70:
    grade = "C"
else:
    grade = "F"
```

---

## Loops

### While Loop
```python
count = 0
while count < 5:
    print(count)
    count += 1
```

### For Loop (with range)
```python
for i in range(5):          # 0, 1, 2, 3, 4
    print(i)

for i in range(1, 6):       # 1, 2, 3, 4, 5
    print(i)

for i in range(0, 10, 2):   # 0, 2, 4, 6, 8
    print(i)
```

### For Loop (with lists)
```python
fruits = ["apple", "banana", "cherry"]
for fruit in fruits:
    print(fruit)
```

### Loop Control
```python
break      # Exit loop immediately
continue   # Skip to next iteration
```

---

## Lists

### Creating Lists
```python
numbers = [1, 2, 3, 4, 5]
names = ["Alice", "Bob", "Charlie"]
mixed = [1, "two", 3.0, True]
empty = []
```

### Accessing Elements
```python
numbers[0]     # 1 (first element)
numbers[-1]    # 5 (last element)
numbers[1:4]   # [2, 3, 4] (slicing)
```

### Common List Operations
```python
numbers.append(6)          # Add to end: [1,2,3,4,5,6]
numbers.insert(0, 0)       # Insert at position
numbers.remove(3)          # Remove first occurrence of 3
numbers.pop()              # Remove and return last item
numbers.sort()             # Sort in place
numbers.reverse()          # Reverse in place
len(numbers)               # Get length
sum(numbers)               # Sum all elements
max(numbers)               # Find maximum
min(numbers)               # Find minimum
```

### List Comprehensions
```python
squares = [x**2 for x in range(5)]           # [0, 1, 4, 9, 16]
evens = [x for x in range(10) if x % 2 == 0] # [0, 2, 4, 6, 8]
```

---

## Functions

### Defining Functions
```python
def function_name(parameter1, parameter2):
    """
    Brief description of what function does.
    
    Args:
        parameter1: description
        parameter2: description
    
    Returns:
        description of return value
    """
    # function body
    return result
```

### Example
```python
def calculate_area(length, width):
    """Calculate area of rectangle."""
    area = length * width
    return area

# Call the function
result = calculate_area(5, 3)
print(result)  # 15
```

### Default Parameters
```python
def greet(name, greeting="Hello"):
    return f"{greeting}, {name}!"

greet("Alice")              # "Hello, Alice!"
greet("Bob", "Hi")          # "Hi, Bob!"
```

---

## File Handling

### Reading Files
```python
# Read entire file
with open("filename.txt", "r") as file:
    content = file.read()

# Read line by line
with open("filename.txt", "r") as file:
    for line in file:
        print(line.strip())

# Read all lines into list
with open("filename.txt", "r") as file:
    lines = file.readlines()
```

### Writing Files
```python
# Write (overwrites existing)
with open("filename.txt", "w") as file:
    file.write("Hello World\n")
    file.write("Second line\n")

# Append (adds to end)
with open("filename.txt", "a") as file:
    file.write("Additional line\n")
```

---

## Dictionaries

### Creating Dictionaries
```python
student = {
    "name": "Alice",
    "age": 20,
    "grade": "A"
}
```

### Accessing Values
```python
student["name"]           # "Alice"
student.get("age")        # 20
student.get("missing", 0) # 0 (default if key not found)
```

### Common Operations
```python
student["grade"] = "B"    # Update value
student["email"] = "a@example.com"  # Add new key
del student["age"]        # Remove key-value pair
"name" in student         # True (check if key exists)
student.keys()            # Get all keys
student.values()          # Get all values
student.items()           # Get all key-value pairs
```

---

## Common Built-in Functions

```python
len(sequence)           # Length of string, list, etc.
type(variable)          # Get data type
abs(-5)                 # Absolute value: 5
round(3.7)              # Round to nearest integer: 4
round(3.14159, 2)       # Round to 2 decimals: 3.14
max(1, 2, 3)            # Maximum value: 3
min(1, 2, 3)            # Minimum value: 1
sum([1, 2, 3])          # Sum of list: 6
sorted([3, 1, 2])       # Return sorted copy: [1, 2, 3]
```

---

## Error Handling

### Try-Except Blocks
```python
try:
    number = int(input("Enter a number: "))
    result = 10 / number
    print(result)
except ValueError:
    print("That's not a valid number!")
except ZeroDivisionError:
    print("Cannot divide by zero!")
except:
    print("Something went wrong!")
```

---

## Common Patterns

### Input Validation
```python
while True:
    try:
        age = int(input("Enter age: "))
        if age < 0:
            print("Age must be positive!")
            continue
        break
    except ValueError:
        print("Please enter a number!")
```

### Menu System
```python
while True:
    print("\n1. Option 1")
    print("2. Option 2")
    print("3. Quit")
    choice = input("Choose: ")
    
    if choice == "1":
        # do something
        pass
    elif choice == "2":
        # do something else
        pass
    elif choice == "3":
        print("Goodbye!")
        break
    else:
        print("Invalid choice!")
```

### Accumulator Pattern
```python
total = 0
for number in numbers:
    total += number
print(f"Sum: {total}")
```

### Counter Pattern
```python
count = 0
for item in items:
    if condition:
        count += 1
print(f"Count: {count}")
```

---

## Testing and Debugging

### Print Debugging
```python
print(f"Debug: variable = {variable}")
print(f"Type: {type(variable)}")
```

### Assert Statements
```python
assert age >= 0, "Age cannot be negative"
assert len(name) > 0, "Name cannot be empty"
```

### Test Functions
```python
def test_calculate_area():
    """Test the calculate_area function."""
    assert calculate_area(5, 3) == 15
    assert calculate_area(0, 10) == 0
    assert calculate_area(2, 2) == 4
    print("All tests passed!")

test_calculate_area()
```

---

## Best Practices

### Naming Conventions
```python
# Variables and functions: lowercase with underscores
student_name = "Alice"
def calculate_total():
    pass

# Constants: ALL_CAPS
MAX_SCORE = 100
PI = 3.14159
```

### Code Organization
1. Imports at the top
2. Constants after imports
3. Functions in the middle
4. Main code at the bottom

### Comments and Documentation
```python
# Use comments to explain WHY, not WHAT
# Good:
total += late_fee  # Add fee for overdue books

# Bad:
total += late_fee  # Add late_fee to total
```

---

## Quick Tips

1. **Indentation matters!** Use 4 spaces (one tab)
2. **Test frequently** - run your code after small changes
3. **Use meaningful variable names** - `student_score` not `x`
4. **One concept per line** - break complex statements into steps
5. **Start simple** - get basic version working before adding features
6. **Read error messages** - they tell you what went wrong and where
7. **Use print() to debug** - see what your variables contain

---

## Common Errors

### IndentationError
```python
# Wrong:
if x > 0:
print("positive")

# Right:
if x > 0:
    print("positive")
```

### NameError
```python
# Wrong: using variable before defining it
print(result)
result = 10

# Right: define before use
result = 10
print(result)
```

### TypeError
```python
# Wrong: can't add string and number
age = "25"
next_year = age + 1

# Right: convert types first
age = int("25")
next_year = age + 1
```

### IndexError
```python
# Wrong: list doesn't have that many items
numbers = [1, 2, 3]
print(numbers[5])

# Right: check length first
if len(numbers) > 5:
    print(numbers[5])
```

---

**Remember:** This is a reference guide, not a textbook. Use it when you need to quickly look up syntax, but always practice writing code yourself!

**Questions?** Email jsaaron@dublindlretb.ie
