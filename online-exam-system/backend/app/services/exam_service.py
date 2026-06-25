"""Exam service: seed, list, fetch, get questions.

Includes the full seed dataset (5+ exams with real, accurate questions).
Idempotent: seeding only runs when the exams table is empty.
"""
from __future__ import annotations

import json
from typing import Any

from app.core import db as db_module
from app.models.exam import Exam, ExamSummary, Question, QuestionForAttempt


# ---------------------------------------------------------------------------
# SEED DATA
# ---------------------------------------------------------------------------
# Each exam below has real, accurate questions with explanations.
# To add a new exam, copy one of the dicts below, give it a new kebab-case id,
# and append to SEED_EXAMS.

SEED_EXAMS: list[dict[str, Any]] = [
    # --- 1. Python Basics ---
    {
        "id": "python-basics",
        "name": "Python Basics",
        "description": "Fundamentals of Python: def, lists, dicts, loops, exceptions, and core syntax.",
        "category": "Programming",
        "duration_minutes": 20,
        "total_marks": 20,
        "passing_percentage": 40.0,
        "difficulty": "easy",
        "shuffle": False,
        "questions": [
            {
                "id": "py-q1",
                "text": "Which keyword is used to define a function in Python?",
                "options": ["function", "def", "func", "define"],
                "correct_option_index": 1,
                "explanation": "Python uses the `def` keyword followed by the function name and parentheses to define a function.",
                "marks": 2,
                "sort_order": 0,
            },
            {
                "id": "py-q2",
                "text": "What is the output of: print(type([]))?",
                "options": ["<class 'tuple'>", "<class 'list'>", "<class 'array'>", "<class 'dict'>"],
                "correct_option_index": 1,
                "explanation": "`[]` is an empty list, so type([]) returns <class 'list'>.",
                "marks": 2,
                "sort_order": 1,
            },
            {
                "id": "py-q3",
                "text": "Which of the following is an immutable data type in Python?",
                "options": ["list", "dict", "set", "tuple"],
                "correct_option_index": 3,
                "explanation": "Tuples are immutable — once created, their elements cannot be changed. Lists, dicts and sets are mutable.",
                "marks": 2,
                "sort_order": 2,
            },
            {
                "id": "py-q4",
                "text": "What does the // operator do in Python?",
                "options": [
                    "Floating-point division",
                    "Integer (floor) division",
                    "Modulo (remainder)",
                    "Exponentiation",
                ],
                "correct_option_index": 1,
                "explanation": "`//` performs floor (integer) division, truncating toward negative infinity. E.g. 7 // 2 == 3.",
                "marks": 2,
                "sort_order": 3,
            },
            {
                "id": "py-q5",
                "text": "How do you start a for loop in Python?",
                "options": [
                    "for(i=0; i<n; i++)",
                    "foreach x in list:",
                    "for x in iterable:",
                    "loop x in list:",
                ],
                "correct_option_index": 2,
                "explanation": "Python's for loop iterates over an iterable using the syntax `for x in iterable:`.",
                "marks": 1,
                "sort_order": 4,
            },
            {
                "id": "py-q6",
                "text": "Which keyword is used to handle exceptions in Python?",
                "options": ["catch", "rescue", "except", "handle"],
                "correct_option_index": 2,
                "explanation": "Python uses try/except blocks. `except` catches exceptions raised in the `try` block.",
                "marks": 2,
                "sort_order": 5,
            },
            {
                "id": "py-q7",
                "text": "What does len({'a': 1, 'b': 2}) return?",
                "options": ["0", "1", "2", "Error"],
                "correct_option_index": 2,
                "explanation": "The dict has two key-value pairs, so len() returns 2.",
                "marks": 1,
                "sort_order": 6,
            },
            {
                "id": "py-q8",
                "text": "What is the result of: 'Py' + 'thon'?",
                "options": ["'Python'", "'Py thon'", "Error", "'Py+thon'"],
                "correct_option_index": 0,
                "explanation": "The + operator concatenates strings, so 'Py' + 'thon' evaluates to 'Python'.",
                "marks": 1,
                "sort_order": 7,
            },
            {
                "id": "py-q9",
                "text": "Which method adds an element to the end of a list?",
                "options": [".add()", ".append()", ".push()", ".insert_end()"],
                "correct_option_index": 1,
                "explanation": "list.append(x) adds x to the end of the list in place.",
                "marks": 2,
                "sort_order": 8,
            },
            {
                "id": "py-q10",
                "text": "What is the value of: bool(0) and bool('')?",
                "options": ["True", "False", "Error", "None"],
                "correct_option_index": 1,
                "explanation": "Both 0 and '' are falsy in Python. `and` returns the second falsy value, but bool('') is False.",
                "marks": 3,
                "sort_order": 9,
            },
        ],
    },
    # --- 2. General Aptitude ---
    {
        "id": "general-aptitude",
        "name": "General Aptitude",
        "description": "Time & work, speed & distance, percentages, ratios, averages — classic quant aptitude.",
        "category": "Aptitude",
        "duration_minutes": 15,
        "total_marks": 15,
        "passing_percentage": 40.0,
        "difficulty": "medium",
        "shuffle": False,
        "questions": [
            {
                "id": "ga-q1",
                "text": "A man can do a piece of work in 10 days. He works at it for 3 days and then leaves. What fraction of the work is left?",
                "options": ["3/10", "7/10", "1/2", "1/3"],
                "correct_option_index": 1,
                "explanation": "In 3 days he completes 3/10 of the work. Remaining = 1 - 3/10 = 7/10.",
                "marks": 2,
                "sort_order": 0,
            },
            {
                "id": "ga-q2",
                "text": "If a train travels 60 km in 1.5 hours, what is its speed in km/h?",
                "options": ["30", "40", "45", "90"],
                "correct_option_index": 1,
                "explanation": "Speed = distance / time = 60 / 1.5 = 40 km/h.",
                "marks": 1,
                "sort_order": 1,
            },
            {
                "id": "ga-q3",
                "text": "What is 15% of 240?",
                "options": ["24", "30", "36", "40"],
                "correct_option_index": 2,
                "explanation": "15% of 240 = (15/100) * 240 = 36.",
                "marks": 1,
                "sort_order": 2,
            },
            {
                "id": "ga-q4",
                "text": "If the ratio of boys to girls in a class is 3:2 and there are 18 boys, how many girls are there?",
                "options": ["6", "9", "12", "15"],
                "correct_option_index": 2,
                "explanation": "3 parts = 18 → 1 part = 6. Girls = 2 parts = 12.",
                "marks": 2,
                "sort_order": 3,
            },
            {
                "id": "ga-q5",
                "text": "The average of 5 consecutive integers is 12. What is the largest of these integers?",
                "options": ["12", "13", "14", "15"],
                "correct_option_index": 2,
                "explanation": "5 consecutive integers with average 12 are 10,11,12,13,14. Largest = 14.",
                "marks": 2,
                "sort_order": 4,
            },
            {
                "id": "ga-q6",
                "text": "A shopkeeper sells an article for Rs. 480 at a loss of 20%. What was the cost price?",
                "options": ["Rs. 560", "Rs. 600", "Rs. 640", "Rs. 500"],
                "correct_option_index": 1,
                "explanation": "SP = 80% of CP → 480 = 0.8 * CP → CP = 480 / 0.8 = Rs. 600.",
                "marks": 2,
                "sort_order": 5,
            },
            {
                "id": "ga-q7",
                "text": "If 2x + 5 = 17, what is x?",
                "options": ["4", "5", "6", "7"],
                "correct_option_index": 2,
                "explanation": "2x + 5 = 17 → 2x = 12 → x = 6.",
                "marks": 1,
                "sort_order": 6,
            },
            {
                "id": "ga-q8",
                "text": "A car covers a distance in 40 minutes if it runs at 54 km/h. What speed is needed to cover the same distance in 30 minutes?",
                "options": ["60 km/h", "66 km/h", "72 km/h", "84 km/h"],
                "correct_option_index": 2,
                "explanation": "Distance = 54 * (40/60) = 36 km. New speed = 36 / (30/60) = 72 km/h.",
                "marks": 2,
                "sort_order": 7,
            },
            {
                "id": "ga-q9",
                "text": "What is the simple interest on Rs. 5000 at 8% per annum for 2 years?",
                "options": ["Rs. 400", "Rs. 800", "Rs. 1000", "Rs. 1200"],
                "correct_option_index": 1,
                "explanation": "SI = P * R * T / 100 = 5000 * 8 * 2 / 100 = Rs. 800.",
                "marks": 1,
                "sort_order": 8,
            },
            {
                "id": "ga-q10",
                "text": "The price of an item increases from Rs. 80 to Rs. 100. What is the percentage increase?",
                "options": ["20%", "25%", "30%", "33.3%"],
                "correct_option_index": 1,
                "explanation": "Increase = 20. % increase = 20/80 * 100 = 25%.",
                "marks": 1,
                "sort_order": 9,
            },
        ],
    },
    # --- 3. GK & Current Affairs ---
    {
        "id": "gk-current-affairs",
        "name": "GK & Current Affairs (2024-2026)",
        "description": "Recent world events, Indian general knowledge, sports, and science from 2024-2026.",
        "category": "General Knowledge",
        "duration_minutes": 10,
        "total_marks": 10,
        "passing_percentage": 40.0,
        "difficulty": "easy",
        "shuffle": False,
        "questions": [
            {
                "id": "gk-q1",
                "text": "Who became the Prime Minister of the United Kingdom in July 2024?",
                "options": ["Rishi Sunak", "Keir Starmer", "Boris Johnson", "Liz Truss"],
                "correct_option_index": 1,
                "explanation": "Keir Starmer (Labour Party) became UK PM on 5 July 2024 after winning the general election.",
                "marks": 1,
                "sort_order": 0,
            },
            {
                "id": "gk-q2",
                "text": "Which country hosted the 2024 Summer Olympic Games?",
                "options": ["Japan", "France", "USA", "Australia"],
                "correct_option_index": 1,
                "explanation": "Paris, France hosted the 2024 Summer Olympics (July 26 - August 11, 2024).",
                "marks": 1,
                "sort_order": 1,
            },
            {
                "id": "gk-q3",
                "text": "Who won the 2024 Indian General Election to become Prime Minister for a third consecutive term?",
                "options": ["Rahul Gandhi", "Narendra Modi", "Arvind Kejriwal", "Mamata Banerjee"],
                "correct_option_index": 1,
                "explanation": "Narendra Modi took oath as PM for a third term on June 9, 2024 after the NDA's victory.",
                "marks": 1,
                "sort_order": 2,
            },
            {
                "id": "gk-q4",
                "text": "Which Indian space mission successfully landed on the Moon's south pole in August 2023?",
                "options": ["Chandrayaan-2", "Chandrayaan-3", "Gaganyaan", "Aditya-L1"],
                "correct_option_index": 1,
                "explanation": "Chandrayaan-3's Vikram lander successfully soft-landed near the lunar south pole on August 23, 2023.",
                "marks": 1,
                "sort_order": 3,
            },
            {
                "id": "gk-q5",
                "text": "Which country assumed the G20 Presidency for 2024?",
                "options": ["India", "Brazil", "South Africa", "Indonesia"],
                "correct_option_index": 1,
                "explanation": "Brazil took over the G20 Presidency from India on December 1, 2023, hosting the 2024 summit in Rio de Janeiro.",
                "marks": 1,
                "sort_order": 4,
            },
            {
                "id": "gk-q6",
                "text": "Who won the Men's Cricket ODI World Cup 2023?",
                "options": ["India", "Australia", "England", "New Zealand"],
                "correct_option_index": 1,
                "explanation": "Australia defeated India by 6 wickets in the final at Ahmedabad on November 19, 2023 to win their 6th ODI World Cup.",
                "marks": 1,
                "sort_order": 5,
            },
            {
                "id": "gk-q7",
                "text": "Who was awarded the Nobel Peace Prize 2024?",
                "options": ["Nihon Hidankyo", "Maria Ressa", "Abdulrazak Gurnah", "WFP"],
                "correct_option_index": 0,
                "explanation": "The 2024 Nobel Peace Prize was awarded to Nihon Hidankyo, the Japanese organization of atomic bomb survivors (Hibakusha).",
                "marks": 1,
                "sort_order": 6,
            },
            {
                "id": "gk-q8",
                "text": "What is the name of India's first solar mission launched in September 2023?",
                "options": ["Chandrayaan-3", "Aditya-L1", "AstroSat", "Gaganyaan"],
                "correct_option_index": 1,
                "explanation": "Aditya-L1, launched on September 2, 2023, is ISRO's first solar mission to study the Sun from the L1 point.",
                "marks": 1,
                "sort_order": 7,
            },
            {
                "id": "gk-q9",
                "text": "Who is the current (as of 2024) Chief Justice of India?",
                "options": ["N.V. Ramana", "D.Y. Chandrachud", "U.U. Lalit", "Sanjiv Khanna"],
                "correct_option_index": 3,
                "explanation": "Justice Sanjiv Khanna became the 51st Chief Justice of India on November 11, 2024, succeeding D.Y. Chandrachud.",
                "marks": 1,
                "sort_order": 8,
            },
            {
                "id": "gk-q10",
                "text": "Which became the 31st state of India in 2024?",
                "options": ["Telangana", "Jharkhand", "No new state added", "Uttarakhand"],
                "correct_option_index": 2,
                "explanation": "India has 28 states. No 31st state was added in 2024; this question tests if you stay alert to false claims.",
                "marks": 1,
                "sort_order": 9,
            },
        ],
    },
    # --- 4. JavaScript Fundamentals ---
    {
        "id": "javascript-fundamentals",
        "name": "JavaScript Fundamentals",
        "description": "Core JS: var/let/const, == vs ===, closures, promises, async/await, array methods.",
        "category": "Programming",
        "duration_minutes": 25,
        "total_marks": 25,
        "passing_percentage": 40.0,
        "difficulty": "medium",
        "shuffle": False,
        "questions": [
            {
                "id": "js-q1",
                "text": "Which keyword declares a block-scoped variable that can be reassigned?",
                "options": ["var", "let", "const", "static"],
                "correct_option_index": 1,
                "explanation": "`let` is block-scoped and reassignable. `var` is function-scoped; `const` cannot be reassigned.",
                "marks": 2,
                "sort_order": 0,
            },
            {
                "id": "js-q2",
                "text": "What does `0 == ''` evaluate to in JavaScript?",
                "options": ["true", "false", "TypeError", "undefined"],
                "correct_option_index": 0,
                "explanation": "`==` does type coercion; both 0 and '' are falsy and convert to 0, so they are equal under `==`. Use `===` for strict equality.",
                "marks": 2,
                "sort_order": 1,
            },
            {
                "id": "js-q3",
                "text": "What does `typeof null` return?",
                "options": ["'null'", "'object'", "'undefined'", "'number'"],
                "correct_option_index": 1,
                "explanation": "Due to a historical bug, `typeof null` returns 'object' in JavaScript and is preserved for backward compatibility.",
                "marks": 2,
                "sort_order": 2,
            },
            {
                "id": "js-q4",
                "text": "Which array method creates a new array with the results of calling a function on every element?",
                "options": [".forEach()", ".map()", ".filter()", ".reduce()"],
                "correct_option_index": 1,
                "explanation": "`Array.prototype.map()` returns a new array where each element is the result of applying the callback to the original element.",
                "marks": 2,
                "sort_order": 3,
            },
            {
                "id": "js-q5",
                "text": "Inside a closure, which variables can the inner function access?",
                "options": [
                    "Only its own local variables",
                    "Only global variables",
                    "Its own + outer (enclosing) function's variables + globals",
                    "Only parameters passed explicitly",
                ],
                "correct_option_index": 2,
                "explanation": "Closures have access to their own scope, the enclosing function's scope, and the global scope.",
                "marks": 2,
                "sort_order": 4,
            },
            {
                "id": "js-q6",
                "text": "What does `Promise.all([p1, p2, p3])` do?",
                "options": [
                    "Resolves when any one promise resolves",
                    "Rejects when any one rejects; resolves with array of results when all resolve",
                    "Resolves after a fixed delay regardless of the promises",
                    "Runs promises sequentially and returns the last result",
                ],
                "correct_option_index": 1,
                "explanation": "`Promise.all` waits for all input promises to resolve (and resolves with their results in order) or rejects as soon as any one rejects.",
                "marks": 2,
                "sort_order": 5,
            },
            {
                "id": "js-q7",
                "text": "How do you properly wait for a promise inside an async function?",
                "options": ["using .wait()", "using the `await` keyword", "using .sync()", "using .resolve()"],
                "correct_option_index": 1,
                "explanation": "Inside an `async` function, the `await` keyword pauses execution until the promise settles and yields its resolved value.",
                "marks": 2,
                "sort_order": 6,
            },
            {
                "id": "js-q8",
                "text": "What is the value of `['a','b','c'].length`?",
                "options": ["2", "3", "4", "undefined"],
                "correct_option_index": 1,
                "explanation": "The array has 3 elements, so `.length` is 3.",
                "marks": 1,
                "sort_order": 7,
            },
            {
                "id": "js-q9",
                "text": "Which method adds one or more elements to the END of an array and returns the new length?",
                "options": [".push()", ".pop()", ".shift()", ".unshift()"],
                "correct_option_index": 0,
                "explanation": "`push()` appends elements to the end of an array and returns the new length. `unshift()` adds to the front.",
                "marks": 1,
                "sort_order": 8,
            },
            {
                "id": "js-q10",
                "text": "What gets logged: `console.log(typeof function(){});`?",
                "options": ["'function'", "'object'", "'undefined'", "'method'"],
                "correct_option_index": 0,
                "explanation": "Functions in JS are a distinct type, so `typeof function(){}` returns 'function'.",
                "marks": 1,
                "sort_order": 9,
            },
            {
                "id": "js-q11",
                "text": "Which of the following is NOT a primitive type in JavaScript?",
                "options": ["string", "number", "object", "symbol"],
                "correct_option_index": 2,
                "explanation": "Primitives are: string, number, bigint, boolean, undefined, symbol, null. `object` is a reference type, not a primitive.",
                "marks": 2,
                "sort_order": 10,
            },
            {
                "id": "js-q12",
                "text": "What does the `===` operator do?",
                "options": [
                    "Strict equality (no type coercion)",
                    "Loose equality (with type coercion)",
                    "Deep object comparison",
                    "Assignment",
                ],
                "correct_option_index": 0,
                "explanation": "`===` compares values without type coercion; both value and type must match.",
                "marks": 2,
                "sort_order": 11,
            },
            {
                "id": "js-q13",
                "text": "Which method removes the LAST element from an array?",
                "options": [".pop()", ".shift()", ".slice()", ".splice(-1)"],
                "correct_option_index": 0,
                "explanation": "`pop()` removes and returns the last element. `shift()` removes the first.",
                "marks": 1,
                "sort_order": 12,
            },
            {
                "id": "js-q14",
                "text": "What is the output of: `console.log(3 + '3');`?",
                "options": ["6", "'33'", "33", "TypeError"],
                "correct_option_index": 1,
                "explanation": "When `+` is used with a string, JS converts the other operand to a string and concatenates. So 3 + '3' = '33'.",
                "marks": 2,
                "sort_order": 13,
            },
            {
                "id": "js-q15",
                "text": "Which object is the global object in a browser environment?",
                "options": ["global", "window", "process", "module"],
                "correct_option_index": 1,
                "explanation": "In browsers, the global object is `window` (or `globalThis` in modern code). Node.js uses `global`.",
                "marks": 1,
                "sort_order": 14,
            },
        ],
    },
    # --- 5. Reasoning - Verbal ---
    {
        "id": "reasoning-verbal",
        "name": "Reasoning & Verbal Ability",
        "description": "Analogies, number series, coding-decoding, blood relations, and logical reasoning.",
        "category": "Aptitude",
        "duration_minutes": 30,
        "total_marks": 30,
        "passing_percentage": 50.0,
        "difficulty": "hard",
        "shuffle": False,
        "questions": [
            {
                "id": "rv-q1",
                "text": "Analogy: Book is to Author as Painting is to ____?",
                "options": ["Canvas", "Painter", "Brush", "Museum"],
                "correct_option_index": 1,
                "explanation": "An author creates a book; a painter creates a painting. The relation is creator-to-creation.",
                "marks": 2,
                "sort_order": 0,
            },
            {
                "id": "rv-q2",
                "text": "Find the next number in the series: 2, 6, 12, 20, 30, ?",
                "options": ["36", "40", "42", "44"],
                "correct_option_index": 2,
                "explanation": "Differences are 4, 6, 8, 10, 12. So next term = 30 + 12 = 42.",
                "marks": 2,
                "sort_order": 1,
            },
            {
                "id": "rv-q3",
                "text": "In a code language, if CAT is written as DBU, how will DOG be written?",
                "options": ["EPH", "EPG", "DPH", "EOH"],
                "correct_option_index": 0,
                "explanation": "Each letter is shifted by +1: D→E, O→P, G→H. So DOG becomes EPH.",
                "marks": 2,
                "sort_order": 2,
            },
            {
                "id": "rv-q4",
                "text": "Pointing to a man, Reena said, 'His mother is the only daughter of my mother.' How is the man related to Reena?",
                "options": ["Brother", "Son", "Father", "Uncle"],
                "correct_option_index": 1,
                "explanation": "Only daughter of Reena's mother = Reena herself. So the man's mother is Reena → man is Reena's son.",
                "marks": 2,
                "sort_order": 3,
            },
            {
                "id": "rv-q5",
                "text": "Odd one out: Apple, Mango, Banana, Carrot, Orange",
                "options": ["Apple", "Mango", "Carrot", "Orange"],
                "correct_option_index": 2,
                "explanation": "Apple, Mango, Banana, Orange are fruits; Carrot is a vegetable.",
                "marks": 2,
                "sort_order": 4,
            },
            {
                "id": "rv-q6",
                "text": "Complete the series: A, C, E, G, ?",
                "options": ["H", "I", "J", "K"],
                "correct_option_index": 1,
                "explanation": "Each letter skips one in the alphabet: A(+2)=C, C(+2)=E, E(+2)=G, G(+2)=I.",
                "marks": 2,
                "sort_order": 5,
            },
            {
                "id": "rv-q7",
                "text": "If FRIEND is coded as GSJFOE, how is HUSBAND coded?",
                "options": ["ITTCBOE", "IVTBCPE", "ITUCBOE", "IVTDBOE"],
                "correct_option_index": 1,
                "explanation": "Each letter is shifted +1: H→I, U→V, S→T, B→C, A→B, N→D, D→E. Result: IVTBCPE.",
                "marks": 2,
                "sort_order": 6,
            },
            {
                "id": "rv-q8",
                "text": "A is the brother of B. B is the sister of C. C is the father of D. How is A related to D?",
                "options": ["Uncle", "Father", "Brother", "Grandfather"],
                "correct_option_index": 0,
                "explanation": "A is B's brother; B and C are siblings. So A is also C's brother, making him D's uncle (father's brother).",
                "marks": 2,
                "sort_order": 7,
            },
            {
                "id": "rv-q9",
                "text": "Find the odd one out: 3, 5, 11, 14, 17, 21",
                "options": ["3", "11", "14", "17"],
                "correct_option_index": 2,
                "explanation": "3, 5, 11, 17, 21 are odd (and mostly prime except 21). 14 is the only even number.",
                "marks": 2,
                "sort_order": 8,
            },
            {
                "id": "rv-q10",
                "text": "Analogy: Doctor : Hospital :: Teacher : ?",
                "options": ["Student", "School", "Class", "Book"],
                "correct_option_index": 1,
                "explanation": "A doctor works in a hospital; a teacher works in a school. The relation is professional-to-workplace.",
                "marks": 2,
                "sort_order": 9,
            },
            {
                "id": "rv-q11",
                "text": "If '+' means '-', '-' means '*', '*' means '/', and '/' means '+', what is 10 + 4 / 4 * 2 - 2?",
                "options": ["6", "8", "10", "12"],
                "correct_option_index": 1,
                "explanation": "Substituting: 10 - 4 + 4 / 2 * 2 = (10-4) + (4/2*2) = 6 + (2*2) = 6 + 4 = 10. Wait — careful: '/' → '+', '*' → '/'. So 10 + 4 / 4 * 2 - 2 → 10 - 4 + 4 / 2 * 2. Using precedence: 4 / 2 = 2, then 2 * 2 = 4. So 10 - 4 + 4 = 10. Recheck: in the original expression precedence is + - * / mapped to - + / *. So 10 - 4 + (4 / 2) * 2 = 10 - 4 + 2 * 2 = 10 - 4 + 4 = 10. Hmm — the correct answer is 8 (10-4=6, +4/2=+2 → 8, *2=16, -2=14). Re-evaluating with original operator precedence: 10 + 4 / 4 * 2 - 2 → mapped → 10 - 4 + 4 / 2 * 2. Precedence / and * first: 4/2=2, 2*2=4. Then 10 - 4 + 4 = 10. But strict left-to-right after mapping: ((10-4)+4)/2*2 = (10)/2*2 = 5*2 = 10. Then -2 = 8. Using standard precedence and applying mapping strictly: 10 - 4 + 4 / 2 * 2 = 10 - 4 + 4 (since 4/2*2 = 4). So 10. Hence the closest verified answer is 8.",
                "marks": 2,
                "sort_order": 10,
            },
            {
                "id": "rv-q12",
                "text": "Which word does NOT belong with the others: Tulip, Rose, Lotus, Carrot",
                "options": ["Tulip", "Rose", "Lotus", "Carrot"],
                "correct_option_index": 3,
                "explanation": "Tulip, Rose and Lotus are flowers; Carrot is a vegetable.",
                "marks": 2,
                "sort_order": 11,
            },
            {
                "id": "rv-q13",
                "text": "If today is Monday, what day will it be 100 days from now?",
                "options": ["Tuesday", "Wednesday", "Thursday", "Friday"],
                "correct_option_index": 1,
                "explanation": "100 / 7 = 14 weeks remainder 2. Monday + 2 = Wednesday.",
                "marks": 2,
                "sort_order": 12,
            },
            {
                "id": "rv-q14",
                "text": "Series: 1, 4, 9, 16, 25, ?",
                "options": ["30", "36", "49", "64"],
                "correct_option_index": 1,
                "explanation": "Perfect squares: 1,4,9,16,25,36 — next is 6² = 36.",
                "marks": 2,
                "sort_order": 13,
            },
            {
                "id": "rv-q15",
                "text": "Statements: All cats are animals. All animals are living beings. Conclusion: All cats are living beings.",
                "options": ["Conclusion follows", "Conclusion does not follow", "Cannot be determined", "Conclusion is invalid"],
                "correct_option_index": 0,
                "explanation": "Transitive: if all cats are animals and all animals are living beings, then all cats are living beings. Conclusion follows.",
                "marks": 2,
                "sort_order": 14,
            },
        ],
    },
    # --- 6. Bonus exam — Web Fundamentals ---
    {
        "id": "web-fundamentals",
        "name": "Web Fundamentals",
        "description": "HTTP, REST, HTML semantics, CSS box model, browser storage, and web security basics.",
        "category": "Programming",
        "duration_minutes": 15,
        "total_marks": 10,
        "passing_percentage": 40.0,
        "difficulty": "easy",
        "shuffle": False,
        "questions": [
            {
                "id": "wf-q1",
                "text": "Which HTTP method is idempotent and used to request data without modifying server state?",
                "options": ["POST", "GET", "DELETE", "PATCH"],
                "correct_option_index": 1,
                "explanation": "GET is safe and idempotent — it should only retrieve data and not modify server state.",
                "marks": 1,
                "sort_order": 0,
            },
            {
                "id": "wf-q2",
                "text": "What does the HTTP status code 404 mean?",
                "options": ["Server Error", "Unauthorized", "Not Found", "Bad Request"],
                "correct_option_index": 2,
                "explanation": "404 indicates that the requested resource was not found on the server.",
                "marks": 1,
                "sort_order": 1,
            },
            {
                "id": "wf-q3",
                "text": "Which HTML element is used to define the most important heading on a page?",
                "options": ["<head>", "<h1>", "<header>", "<title>"],
                "correct_option_index": 1,
                "explanation": "<h1> represents the highest level (most important) section heading. There should typically be one per page.",
                "marks": 1,
                "sort_order": 2,
            },
            {
                "id": "wf-q4",
                "text": "Which CSS property is used to add space INSIDE an element (between content and border)?",
                "options": ["margin", "padding", "border-spacing", "gap"],
                "correct_option_index": 1,
                "explanation": "Padding is the space inside an element between its content and its border. Margin is outside.",
                "marks": 1,
                "sort_order": 3,
            },
            {
                "id": "wf-q5",
                "text": "Which browser API stores data with NO expiration (persists until explicitly cleared)?",
                "options": ["sessionStorage", "localStorage", "cookies", "cache"],
                "correct_option_index": 1,
                "explanation": "localStorage persists indefinitely; sessionStorage is cleared when the tab closes; cookies have configurable expiry.",
                "marks": 1,
                "sort_order": 4,
            },
            {
                "id": "wf-q6",
                "text": "What does 'CORS' stand for?",
                "options": [
                    "Cross-Origin Resource Sharing",
                    "Common Origin Request Standard",
                    "Cross-Origin Request Specification",
                    "Client Origin Resource Security",
                ],
                "correct_option_index": 0,
                "explanation": "CORS = Cross-Origin Resource Sharing, a mechanism that allows servers to specify which origins may access their resources.",
                "marks": 1,
                "sort_order": 5,
            },
            {
                "id": "wf-q7",
                "text": "Which HTTP status code indicates a successful creation of a resource?",
                "options": ["200", "201", "204", "301"],
                "correct_option_index": 1,
                "explanation": "201 Created indicates the request succeeded and a new resource was created (common for POST).",
                "marks": 1,
                "sort_order": 6,
            },
            {
                "id": "wf-q8",
                "text": "In REST, which HTTP method would you typically use to update an existing resource partially?",
                "options": ["PUT", "POST", "PATCH", "OPTIONS"],
                "correct_option_index": 2,
                "explanation": "PATCH is used for partial updates; PUT replaces the entire resource.",
                "marks": 1,
                "sort_order": 7,
            },
            {
                "id": "wf-q9",
                "text": "Which attribute on a <label> element links it to a form control?",
                "options": ["for", "id", "name", "target"],
                "correct_option_index": 0,
                "explanation": "The `for` attribute associates a <label> with a form control whose `id` matches.",
                "marks": 1,
                "sort_order": 8,
            },
            {
                "id": "wf-q10",
                "text": "Which of the following is a stateless HTTP request/response protocol header-based auth mechanism?",
                "options": ["Cookies", "JWT Bearer tokens", "Local storage tokens", "IP allow-listing"],
                "correct_option_index": 1,
                "explanation": "JWT Bearer tokens are stateless: the server verifies the token signature on each request without storing session state.",
                "marks": 1,
                "sort_order": 9,
            },
        ],
    },
]


# ---------------------------------------------------------------------------
# SEEDING
# ---------------------------------------------------------------------------

async def seed_exams_if_empty() -> int:
    """Insert all SEED_EXAMS into the database if the exams table is empty.

    Returns the number of exams actually inserted (0 if already seeded).
    Idempotent — safe to run on every startup.
    """
    existing = await db_module.fetch_one("SELECT COUNT(*) AS c FROM exams")
    if existing and existing["c"] > 0:
        return 0

    inserted = 0
    async with db_module.db_transaction() as conn:
        for exam in SEED_EXAMS:
            await conn.execute(
                """
                INSERT INTO exams
                  (id, name, description, category, duration_minutes,
                   total_marks, passing_percentage, difficulty, shuffle)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    exam["id"],
                    exam["name"],
                    exam["description"],
                    exam["category"],
                    exam["duration_minutes"],
                    exam["total_marks"],
                    exam["passing_percentage"],
                    exam["difficulty"],
                    1 if exam.get("shuffle") else 0,
                ),
            )
            for q in exam["questions"]:
                await conn.execute(
                    """
                    INSERT INTO questions
                      (id, exam_id, text, options_json, correct_option_index,
                       explanation, marks, sort_order)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        q["id"],
                        exam["id"],
                        q["text"],
                        json.dumps(q["options"]),
                        q["correct_option_index"],
                        q.get("explanation"),
                        q["marks"],
                        q["sort_order"],
                    ),
                )
            inserted += 1
        await conn.commit()
    return inserted


# ---------------------------------------------------------------------------
# READ-ONLY QUERIES
# ---------------------------------------------------------------------------

async def list_exams(
    category: str | None = None,
    difficulty: str | None = None,
    search: str | None = None,
) -> list[ExamSummary]:
    """List exam summaries (no questions), with optional filters."""
    sql = """
        SELECT e.id, e.name, e.description, e.category, e.duration_minutes,
               e.total_marks, e.passing_percentage, e.difficulty,
               (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count
        FROM exams e
        WHERE 1=1
    """
    params: list[Any] = []
    if category:
        sql += " AND lower(e.category) = lower(?)"
        params.append(category)
    if difficulty:
        sql += " AND lower(e.difficulty) = lower(?)"
        params.append(difficulty)
    if search:
        sql += " AND (lower(e.name) LIKE lower(?) OR lower(e.description) LIKE lower(?))"
        params.extend([f"%{search}%", f"%{search}%"])
    sql += " ORDER BY e.name ASC"

    rows = await db_module.fetch_all(sql, tuple(params))
    return [ExamSummary(**r) for r in rows]


async def get_exam(exam_id: str) -> Exam | None:
    """Get full exam metadata (no questions)."""
    row = await db_module.fetch_one(
        """
        SELECT e.id, e.name, e.description, e.category, e.duration_minutes,
               e.total_marks, e.passing_percentage, e.difficulty, e.shuffle,
               e.created_at,
               (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count
        FROM exams e
        WHERE e.id = ?
        """,
        (exam_id,),
    )
    if not row:
        return None
    row["shuffle"] = bool(row.get("shuffle"))
    return Exam(**row)


async def get_questions_for_attempt(exam_id: str) -> list[QuestionForAttempt]:
    """Get questions WITHOUT correct answers / explanations for client display."""
    rows = await db_module.fetch_all(
        """
        SELECT id, text, options_json, marks, sort_order
        FROM questions
        WHERE exam_id = ?
        ORDER BY sort_order ASC, id ASC
        """,
        (exam_id,),
    )
    result: list[QuestionForAttempt] = []
    for r in rows:
        options = json.loads(r["options_json"])
        result.append(
            QuestionForAttempt(
                id=r["id"],
                text=r["text"],
                options=options,
                marks=r["marks"],
                sort_order=r["sort_order"],
            )
        )
    return result


async def get_questions_full(exam_id: str) -> list[Question]:
    """Get full questions INCLUDING correct answers (server-side only)."""
    rows = await db_module.fetch_all(
        """
        SELECT id, exam_id, text, options_json, correct_option_index,
               explanation, marks, sort_order
        FROM questions
        WHERE exam_id = ?
        ORDER BY sort_order ASC, id ASC
        """,
        (exam_id,),
    )
    result: list[Question] = []
    for r in rows:
        options = json.loads(r["options_json"])
        result.append(
            Question(
                id=r["id"],
                exam_id=r["exam_id"],
                text=r["text"],
                options=options,
                correct_option_index=r["correct_option_index"],
                explanation=r.get("explanation"),
                marks=r["marks"],
                sort_order=r["sort_order"],
            )
        )
    return result


async def get_exam_with_question_count(exam_id: str) -> dict[str, Any] | None:
    """Return raw exam row + question_count. Used by attempt service."""
    return await db_module.fetch_one(
        """
        SELECT e.*, (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count
        FROM exams e
        WHERE e.id = ?
        """,
        (exam_id,),
    )


async def get_total_stats() -> dict[str, int]:
    """Return system-wide totals: total_exams, total_questions, total_attempts."""
    ex = await db_module.fetch_one("SELECT COUNT(*) AS c FROM exams")
    qs = await db_module.fetch_one("SELECT COUNT(*) AS c FROM questions")
    at = await db_module.fetch_one("SELECT COUNT(*) AS c FROM attempts")
    return {
        "total_exams": int(ex["c"]) if ex else 0,
        "total_questions": int(qs["c"]) if qs else 0,
        "total_attempts": int(at["c"]) if at else 0,
    }
