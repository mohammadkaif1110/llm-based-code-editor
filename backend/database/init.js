import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'errors.db');

/**
 * Initialize the SQLite database and seed with error records
 */
export function initDatabase() {
    const db = new Database(DB_PATH);

    // Enable WAL mode for better performance
    db.pragma('journal_mode = WAL');

    // Create errors table
    db.exec(`
        CREATE TABLE IF NOT EXISTS errors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            language TEXT NOT NULL,
            error_type TEXT NOT NULL,
            error_keyword TEXT NOT NULL,
            description TEXT NOT NULL,
            common_causes TEXT NOT NULL,
            hints TEXT NOT NULL
        );
    `);

    // Create suggestions table
    db.exec(`
        CREATE TABLE IF NOT EXISTS suggestions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT NOT NULL,
            language TEXT NOT NULL,
            error_message TEXT,
            suggestion TEXT NOT NULL,
            suggestion_type TEXT NOT NULL,
            error_type TEXT,
            db_matches INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // Check if already seeded
    const count = db.prepare('SELECT COUNT(*) as count FROM errors').get();
    if (count.count > 0) {
        console.log(`✅ Database already seeded with ${count.count} error records.`);
        return db;
    }

    // Seed data
    const insertStmt = db.prepare(`
        INSERT INTO errors (language, error_type, error_keyword, description, common_causes, hints)
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    const seedData = getSeedData();
    const insertMany = db.transaction((records) => {
        for (const r of records) {
            insertStmt.run(r.language, r.error_type, r.error_keyword, r.description,
                JSON.stringify(r.common_causes), JSON.stringify(r.hints));
        }
    });

    insertMany(seedData);
    console.log(`✅ Database seeded with ${seedData.length} error records.`);
    return db;
}

/**
 * Get the database instance
 */
export function getDatabase() {
    return new Database(DB_PATH);
}

/**
 * Comprehensive seed data for JS, Python, and Java errors
 */
function getSeedData() {
    return [
        // ═══════════════════════════════════════════
        // JAVASCRIPT ERRORS
        // ═══════════════════════════════════════════

        // TypeError
        {
            language: 'javascript',
            error_type: 'TypeError',
            error_keyword: 'undefined',
            description: 'A TypeError occurs when a value is not of the expected type. Accessing properties or calling methods on undefined means the variable has no value assigned.',
            common_causes: [
                'Accessing a property on a variable that is undefined',
                'Calling a function that does not exist on an object',
                'Forgetting to initialize a variable before using it',
                'Misspelling a variable or property name',
                'Accessing an array element beyond its length'
            ],
            hints: [
                'Check if the variable is properly declared and initialized before use',
                'Use console.log() to print the variable just before the error line',
                'Verify the spelling of variable names and property names',
                'Consider using optional chaining (?.) to safely access nested properties',
                'Check if the function or method exists on the object type you are using'
            ]
        },
        {
            language: 'javascript',
            error_type: 'TypeError',
            error_keyword: 'null',
            description: 'A TypeError with null means you tried to access a property or call a method on a null value. Null represents the intentional absence of any value.',
            common_causes: [
                'Trying to access properties on a null DOM element (e.g., document.getElementById returns null)',
                'A function returned null instead of an expected object',
                'A variable was explicitly set to null and then accessed',
                'API or database returned null for a field you expected to have data'
            ],
            hints: [
                'Add a null check before accessing properties: if (variable !== null)',
                'When using document.getElementById(), verify the element ID exists in the HTML',
                'Use optional chaining: variable?.property',
                'Check the data source (API, database) to see why null was returned',
                'Use default values: const value = possibleNull ?? defaultValue'
            ]
        },
        {
            language: 'javascript',
            error_type: 'TypeError',
            error_keyword: 'is not a function',
            description: 'This TypeError means you tried to call something as a function, but it is not actually a function. The value might be a number, string, object, or undefined.',
            common_causes: [
                'Calling a method that does not exist on the object',
                'Overwriting a function variable with a non-function value',
                'Using parentheses on something that is not callable',
                'Importing a module incorrectly',
                'Confusing a property with a method'
            ],
            hints: [
                'Use typeof to check if the value is actually a function before calling it',
                'Verify the import/require statement brings in the correct export',
                'Check if you accidentally reassigned the function name to another value',
                'Look at the documentation for the correct method name',
                'Print the value with console.log to see its actual type'
            ]
        },
        {
            language: 'javascript',
            error_type: 'TypeError',
            error_keyword: 'cannot read properties',
            description: 'This error happens when you try to read a property from undefined or null. JavaScript cannot access sub-properties when the parent does not exist.',
            common_causes: [
                'Chaining property access when an intermediate property is undefined',
                'Accessing data before an async operation completes',
                'Destructuring from an undefined object',
                'API response has a different structure than expected'
            ],
            hints: [
                'Break down chained property access and check each level',
                'Use optional chaining: obj?.level1?.level2',
                'Ensure async data is loaded before accessing it (use await or .then())',
                'Log the entire object to see its actual structure',
                'Add default values when destructuring: const { name = "default" } = obj || {}'
            ]
        },

        // SyntaxError
        {
            language: 'javascript',
            error_type: 'SyntaxError',
            error_keyword: 'unexpected token',
            description: 'A SyntaxError with unexpected token means the JavaScript parser found a character or keyword where it did not expect one. The code structure is invalid.',
            common_causes: [
                'Missing or extra brackets, parentheses, or braces',
                'Missing commas in arrays or objects',
                'Using reserved keywords as variable names',
                'Invalid JSON format in JSON.parse()',
                'Missing operators between expressions'
            ],
            hints: [
                'Look at the line number in the error — the issue is usually on that line or the line before',
                'Count your opening and closing brackets/parentheses to make sure they match',
                'Use a code editor with bracket matching to find mismatches',
                'Check for missing commas between items in arrays and objects',
                'If parsing JSON, validate it with a JSON validator tool'
            ]
        },
        {
            language: 'javascript',
            error_type: 'SyntaxError',
            error_keyword: 'missing',
            description: 'A SyntaxError indicating something is missing means the parser expected a certain token (like a bracket, semicolon, or keyword) but did not find it.',
            common_causes: [
                'Missing closing bracket } or parenthesis )',
                'Missing semicolons in strict contexts',
                'Incomplete if/else, for, or while statements',
                'Missing return statement syntax',
                'Unclosed string literals'
            ],
            hints: [
                'Check each opening bracket/parenthesis has a matching closing one',
                'Review the line indicated in the error and the surrounding lines',
                'Make sure all string literals are properly closed with matching quotes',
                'Verify function declarations are complete with body brackets',
                'Use an IDE with syntax highlighting to spot incomplete structures'
            ]
        },

        // ReferenceError
        {
            language: 'javascript',
            error_type: 'ReferenceError',
            error_keyword: 'is not defined',
            description: 'A ReferenceError means you used a variable or function name that has not been declared in the current scope. JavaScript cannot find what you are referring to.',
            common_causes: [
                'Misspelling a variable or function name',
                'Using a variable before declaring it with let or const',
                'Variable declared inside a function but used outside it (scope issue)',
                'Forgetting to import a module or library',
                'Using a variable from a different scope or block'
            ],
            hints: [
                'Double-check the spelling of all variable and function names',
                'Make sure the variable is declared with let, const, or var before you use it',
                'Understand scope: variables inside { } blocks (with let/const) are not accessible outside',
                'Verify that required imports or script tags are present',
                'Use your IDE autocomplete to avoid typos'
            ]
        },

        // RangeError
        {
            language: 'javascript',
            error_type: 'RangeError',
            error_keyword: 'maximum call stack',
            description: 'A RangeError for maximum call stack size means infinite recursion — a function keeps calling itself without ever stopping, filling up the memory stack.',
            common_causes: [
                'A recursive function missing its base case (stopping condition)',
                'Two functions calling each other in an infinite loop',
                'An event handler that triggers itself',
                'Accidentally passing the wrong arguments to a recursive call',
                'Stack overflow from extremely deep but finite recursion'
            ],
            hints: [
                'Check your recursive function: does it have a clear base case that stops the recursion?',
                'Add console.log at the start of the function to see how many times it is called',
                'Verify the recursive call changes the input so it eventually reaches the base case',
                'Consider converting deep recursion to an iterative approach using loops',
                'Check for circular references in objects that might cause infinite traversal'
            ]
        },
        {
            language: 'javascript',
            error_type: 'RangeError',
            error_keyword: 'invalid array length',
            description: 'A RangeError for invalid array length occurs when trying to create an array with an invalid length (negative number, non-integer, or too large).',
            common_causes: [
                'Passing a negative number to new Array()',
                'Using a floating-point number as array length',
                'Calculation resulting in an invalid length value',
                'Setting array.length to an invalid value'
            ],
            hints: [
                'Ensure array length values are non-negative integers',
                'Use Math.floor() or Math.round() to convert floating-point numbers',
                'Add validation before creating arrays with dynamic sizes',
                'Check the calculation that produces the array length for edge cases'
            ]
        },

        // URIError
        {
            language: 'javascript',
            error_type: 'URIError',
            error_keyword: 'URI malformed',
            description: 'A URIError occurs when a global URI handling function (like decodeURIComponent) receives a malformed URI string that cannot be properly decoded.',
            common_causes: [
                'Passing an improperly encoded URI string to decodeURIComponent()',
                'URL contains percent signs that are not valid escape sequences',
                'Double-encoding or double-decoding URLs',
                'User input containing special characters in URLs'
            ],
            hints: [
                'Wrap decodeURIComponent calls in try/catch',
                'Ensure URLs are properly encoded before decoding',
                'Check for double-encoding issues',
                'Validate URL format before processing'
            ]
        },

        // ═══════════════════════════════════════════
        // PYTHON ERRORS
        // ═══════════════════════════════════════════

        // TypeError
        {
            language: 'python',
            error_type: 'TypeError',
            error_keyword: 'unsupported operand type',
            description: 'A TypeError in Python means an operation was applied to an object of inappropriate type, such as adding a string to an integer without conversion.',
            common_causes: [
                'Trying to concatenate a string with an integer without str() conversion',
                'Using arithmetic operators on incompatible types (e.g., string * string)',
                'Passing wrong type of argument to a function',
                'Mixing different data types in a list operation',
                'Using None where a number or string was expected'
            ],
            hints: [
                'Use type() to check the type of your variables before operations',
                'Convert types explicitly: str(), int(), float()',
                'Read the error message carefully — it tells you which types were involved',
                'Use f-strings for string formatting instead of concatenation: f"value is {x}"',
                'Check function documentation for expected parameter types'
            ]
        },
        {
            language: 'python',
            error_type: 'TypeError',
            error_keyword: 'not callable',
            description: 'This error means you put parentheses after something that is not a function or method. Python interprets parentheses as a function call.',
            common_causes: [
                'Using parentheses on a variable that is not a function',
                'Overwriting a function name with a non-function value',
                'Confusing a property attribute with a method (missing or extra parentheses)',
                'Using a variable name that shadows a built-in function'
            ],
            hints: [
                'Check if you accidentally used a built-in name (like list, dict, str) as a variable name',
                'Verify that you are calling the right name — is it a function or a variable?',
                'Use type() to check what the variable actually is',
                'Look for places where you might have reassigned a function name'
            ]
        },
        {
            language: 'python',
            error_type: 'TypeError',
            error_keyword: 'arguments',
            description: 'A TypeError about arguments means a function received the wrong number of arguments — either too many or too few.',
            common_causes: [
                'Forgetting to pass self in a class method call',
                'Passing too many or too few arguments to a function',
                'Calling a method on the wrong object type',
                'Missing default parameter values'
            ],
            hints: [
                'Count the parameters in the function definition and compare with the call',
                'For class methods, remember that self is passed automatically',
                'Check if the function signature has default values for optional parameters',
                'Read the error — it tells you how many arguments were expected vs given'
            ]
        },

        // NameError
        {
            language: 'python',
            error_type: 'NameError',
            error_keyword: 'is not defined',
            description: 'A NameError means Python encountered a name (variable, function, module) that it does not recognize in the current scope.',
            common_causes: [
                'Misspelling a variable or function name',
                'Using a variable before assigning a value to it',
                'Forgetting to import a module',
                'Variable defined inside a function used outside it',
                'Python is case-sensitive: myVar and myvar are different'
            ],
            hints: [
                'Check spelling carefully — Python is case-sensitive',
                'Make sure the variable is defined before the line where you use it',
                'Verify all imports are at the top of your file',
                'Check variable scope — variables inside functions are local by default',
                'Use dir() to list available names in the current scope'
            ]
        },

        // SyntaxError
        {
            language: 'python',
            error_type: 'SyntaxError',
            error_keyword: 'invalid syntax',
            description: 'A SyntaxError means Python could not understand your code because it does not follow Python grammar rules.',
            common_causes: [
                'Missing colon (:) after if, else, for, while, def, class',
                'Incorrect indentation',
                'Missing parentheses or brackets',
                'Using = instead of == in comparisons',
                'Invalid characters or mixing tabs and spaces'
            ],
            hints: [
                'Look at the line number AND the line before it — the error might be on the previous line',
                'Check for missing colons after if, for, while, def, class statements',
                'Ensure consistent indentation (use 4 spaces, not tabs)',
                'Count parentheses and brackets to ensure they match',
                'Use an editor that shows invisible characters to check for tabs vs spaces'
            ]
        },
        {
            language: 'python',
            error_type: 'SyntaxError',
            error_keyword: 'unexpected indent',
            description: 'An indentation error means the code has inconsistent or incorrect spacing at the start of a line. Python uses indentation to define code blocks.',
            common_causes: [
                'Mixing tabs and spaces for indentation',
                'Extra indentation where it is not expected',
                'Missing indentation after a colon',
                'Inconsistent indentation levels within the same block',
                'Copy-pasting code from different sources with different indentation'
            ],
            hints: [
                'Use exactly 4 spaces for each indentation level',
                'Configure your editor to convert tabs to spaces',
                'Check that all lines in the same block have the same indentation',
                'After if, for, while, def, class — the next line must be indented',
                'Use "Show Whitespace" in your editor to see tabs vs spaces'
            ]
        },

        // IndexError
        {
            language: 'python',
            error_type: 'IndexError',
            error_keyword: 'list index out of range',
            description: 'An IndexError means you tried to access a list element at an index that does not exist. Python lists are zero-indexed.',
            common_causes: [
                'Accessing an index equal to or greater than the list length',
                'Using a negative index that goes beyond the list start',
                'Forgetting that Python lists start at index 0, not 1',
                'Loop variable going one step too far',
                'Empty list being accessed at any index'
            ],
            hints: [
                'Remember: a list of 5 items has indices 0 through 4',
                'Use len(my_list) to check the list length before accessing',
                'Consider using for item in my_list instead of for i in range(...)',
                'Check if the list could be empty before accessing elements',
                'Use try/except IndexError to handle edge cases gracefully'
            ]
        },

        // KeyError
        {
            language: 'python',
            error_type: 'KeyError',
            error_keyword: 'KeyError',
            description: 'A KeyError means you tried to access a dictionary with a key that does not exist in it.',
            common_causes: [
                'Misspelling the dictionary key name',
                'Assuming a key exists when the data might not have it',
                'Case sensitivity — "Name" and "name" are different keys',
                'Accessing nested dictionary without checking intermediate keys',
                'JSON/API data missing expected fields'
            ],
            hints: [
                'Use dict.get(key, default_value) instead of dict[key] for safe access',
                'Check if the key exists first: if key in my_dict',
                'Print the dictionary keys with dict.keys() to see what is available',
                'Use try/except KeyError to handle missing keys',
                'For nested dicts, check each level exists before going deeper'
            ]
        },

        // ValueError
        {
            language: 'python',
            error_type: 'ValueError',
            error_keyword: 'invalid literal',
            description: 'A ValueError means a function received an argument with the right type but an inappropriate value, like trying to convert a non-numeric string to int.',
            common_causes: [
                'Calling int() on a string that is not a valid integer (e.g., int("hello"))',
                'Calling float() on a non-numeric string',
                'Unpacking wrong number of values: a, b = [1, 2, 3]',
                'Passing out-of-range values to math functions',
                'Input from user not being validated before conversion'
            ],
            hints: [
                'Validate user input before converting: check if string is numeric with .isdigit()',
                'Wrap conversion in try/except ValueError',
                'Use strip() to remove whitespace before converting: int(user_input.strip())',
                'Check the expected format of the value before converting',
                'For unpacking, ensure the number of variables matches the items'
            ]
        },

        // AttributeError
        {
            language: 'python',
            error_type: 'AttributeError',
            error_keyword: 'has no attribute',
            description: 'An AttributeError means you tried to access a method or property that does not exist on the object.',
            common_causes: [
                'Misspelling the method or attribute name',
                'Calling a method that belongs to a different type',
                'Using None where an object was expected',
                'Object is a different type than you think (e.g., list vs string)',
                'Module does not have the function you are trying to use'
            ],
            hints: [
                'Use type(obj) to check what type the object actually is',
                'Use dir(obj) to list all available attributes and methods',
                'Check if the variable might be None at that point',
                'Verify you imported the correct module or class',
                'Read the documentation for the correct method names'
            ]
        },

        // ZeroDivisionError
        {
            language: 'python',
            error_type: 'ZeroDivisionError',
            error_keyword: 'division by zero',
            description: 'A ZeroDivisionError occurs when you divide a number by zero, which is mathematically undefined.',
            common_causes: [
                'Dividing by a variable that could be zero',
                'Not checking denominator before division',
                'Loop counter reaching zero and being used as divisor',
                'User input being zero in a calculation'
            ],
            hints: [
                'Always check if the denominator is zero before dividing',
                'Add a condition: if denominator != 0:',
                'Consider what the correct behavior should be when the value is zero',
                'Use try/except ZeroDivisionError to catch it gracefully'
            ]
        },

        // ImportError
        {
            language: 'python',
            error_type: 'ImportError',
            error_keyword: 'No module named',
            description: 'An ImportError means Python cannot find the module you are trying to import. It might not be installed or might be named differently.',
            common_causes: [
                'The module is not installed (need pip install)',
                'Misspelling the module name',
                'Module is installed in a different Python environment',
                'Circular imports between modules',
                'File named same as a standard library module'
            ],
            hints: [
                'Run pip install module_name to install the missing module',
                'Check spelling — module names are case-sensitive',
                'Verify you are using the correct Python environment: which python or where python',
                'Do not name your files the same as standard library modules',
                'Check if you have a virtual environment activated'
            ]
        },

        // ═══════════════════════════════════════════
        // JAVA ERRORS
        // ═══════════════════════════════════════════

        // NullPointerException
        {
            language: 'java',
            error_type: 'NullPointerException',
            error_keyword: 'null',
            description: 'A NullPointerException (NPE) occurs when you try to use a reference variable that points to null — it has no object assigned to it.',
            common_causes: [
                'Calling a method on a variable that is null',
                'Accessing a field of a null object',
                'Array element is null and you try to use it',
                'Method returns null and you immediately call another method on the result',
                'Forgetting to initialize an object with new keyword'
            ],
            hints: [
                'Check if the variable is initialized before using it',
                'Add null checks: if (obj != null) before calling methods',
                'Trace back to where the variable was assigned — was it ever given a value?',
                'Consider using Optional<T> for values that might be null',
                'Look at the stack trace — it tells you exactly which line caused the NPE'
            ]
        },

        // ArrayIndexOutOfBoundsException
        {
            language: 'java',
            error_type: 'ArrayIndexOutOfBoundsException',
            error_keyword: 'index out of bounds',
            description: 'This exception occurs when you try to access an array element at an index that is outside the valid range (0 to array.length - 1).',
            common_causes: [
                'Using an index equal to or greater than array.length',
                'Using a negative index',
                'Off-by-one error in loop conditions (using <= instead of <)',
                'Hardcoded index that exceeds the actual array size',
                'Empty array being accessed'
            ],
            hints: [
                'Remember: array indices go from 0 to array.length - 1',
                'Check your loop: for(int i=0; i < array.length; i++) — use < not <=',
                'Print array.length before the loop to verify the size',
                'Check if the array could be empty before accessing elements',
                'Use a debugger to watch the index variable value at each iteration'
            ]
        },

        // StringIndexOutOfBoundsException
        {
            language: 'java',
            error_type: 'StringIndexOutOfBoundsException',
            error_keyword: 'string index out of range',
            description: 'This exception occurs when you try to access a character in a String at an invalid index, or use an invalid range in substring().',
            common_causes: [
                'charAt() with index >= string.length()',
                'substring() with invalid start or end indices',
                'Empty string being accessed at any index',
                'Off-by-one error in string processing loops'
            ],
            hints: [
                'Use string.length() to check bounds before accessing characters',
                'Remember substring(start, end) — end is exclusive',
                'Check if the string could be empty before processing',
                'Use a debugger to trace the index value'
            ]
        },

        // compilation error: missing semicolon
        {
            language: 'java',
            error_type: 'SyntaxError',
            error_keyword: 'expected',
            description: 'A compilation error with "expected" means the Java compiler found the code structure does not match Java grammar — usually a missing semicolon, bracket, or parenthesis.',
            common_causes: [
                'Missing semicolon at the end of a statement',
                'Missing closing brace } for a class, method, or block',
                'Missing closing parenthesis )',
                'Missing return type in method declaration',
                'Incorrect method signature'
            ],
            hints: [
                'Look at the line number in the error and check for missing semicolons',
                'Count opening and closing braces { } to make sure they match',
                'Every statement in Java must end with a semicolon',
                'Every method must have a return type (or void)',
                'Use an IDE with real-time syntax checking to catch these early'
            ]
        },

        // ClassNotFoundException
        {
            language: 'java',
            error_type: 'ClassNotFoundException',
            error_keyword: 'class not found',
            description: 'A ClassNotFoundException occurs when Java cannot find the class you are trying to use at runtime, even though the code compiled successfully.',
            common_causes: [
                'Class is not in the classpath',
                'Misspelling the class name in Class.forName()',
                'Missing JAR file containing the class',
                'Package name does not match directory structure',
                'Wrong classpath configuration'
            ],
            hints: [
                'Check the classpath — make sure the JAR or directory is included',
                'Verify the full qualified class name (package + class)',
                'Make sure the class was compiled and the .class file exists',
                'Check for typos in the class name',
                'Verify the JAR file is not corrupted'
            ]
        },

        // NumberFormatException
        {
            language: 'java',
            error_type: 'NumberFormatException',
            error_keyword: 'number format',
            description: 'A NumberFormatException occurs when you try to convert a String to a number (int, double, etc.) but the String does not contain a valid number.',
            common_causes: [
                'Integer.parseInt() or Double.parseDouble() on non-numeric strings',
                'String contains spaces or special characters',
                'Empty string passed to parsing method',
                'String contains a decimal but you used parseInt()',
                'User input not validated before parsing'
            ],
            hints: [
                'Validate the string before parsing: check it matches a number pattern',
                'Use trim() to remove whitespace before parsing',
                'Wrap parsing in try/catch NumberFormatException',
                'Use Integer.parseInt() for whole numbers, Double.parseDouble() for decimals',
                'Check if the string could be empty or null'
            ]
        },

        // StackOverflowError
        {
            language: 'java',
            error_type: 'StackOverflowError',
            error_keyword: 'stack overflow',
            description: 'A StackOverflowError happens when a method calls itself recursively without a proper termination condition, filling up the call stack.',
            common_causes: [
                'Infinite recursion — method calls itself without a base case',
                'Base case condition that is never met',
                'Two methods calling each other infinitely (mutual recursion)',
                'toString() method that creates a new object and triggers itself',
                'Too deep recursion even with a valid base case'
            ],
            hints: [
                'Check your recursive method — does it have a base case?',
                'Verify the recursive call changes the parameters towards the base case',
                'Add a print statement to track the recursion depth',
                'Consider converting recursion to iteration for deep cases',
                'Check for circular references in object relationships'
            ]
        },

        // ConcurrentModificationException
        {
            language: 'java',
            error_type: 'ConcurrentModificationException',
            error_keyword: 'concurrent modification',
            description: 'This exception occurs when you modify a collection (like ArrayList) while iterating over it with a for-each loop or iterator.',
            common_causes: [
                'Removing elements from a list while iterating with for-each',
                'Adding elements to a collection during iteration',
                'Multiple threads modifying the same collection',
                'Calling list.remove() inside a for-each loop'
            ],
            hints: [
                'Use Iterator.remove() instead of List.remove() during iteration',
                'Use a separate list to collect items to remove, then removeAll() after',
                'Consider using ListIterator for adding elements during iteration',
                'For multi-threaded code, use ConcurrentHashMap or CopyOnWriteArrayList',
                'Use removeIf() with a predicate for filtering'
            ]
        },

        // ClassCastException
        {
            language: 'java',
            error_type: 'ClassCastException',
            error_keyword: 'cannot be cast',
            description: 'A ClassCastException occurs when you try to cast an object to a class that it is not an instance of.',
            common_causes: [
                'Casting an object to an incompatible type',
                'Assuming the type of objects in a raw collection (use generics)',
                'Incorrect downcasting in inheritance hierarchies',
                'Casting between unrelated class types'
            ],
            hints: [
                'Use instanceof to check the type before casting',
                'Use generics (e.g., List<String>) instead of raw types to avoid casting',
                'Review your class hierarchy to understand the relationships',
                'Check the actual runtime type of the object with getClass()',
                'Consider using polymorphism instead of explicit casting'
            ]
        },

        // IllegalArgumentException
        {
            language: 'java',
            error_type: 'IllegalArgumentException',
            error_keyword: 'illegal argument',
            description: 'An IllegalArgumentException means a method received an argument that is not valid for its intended use.',
            common_causes: [
                'Passing a negative value where only positive is accepted',
                'Passing null to a method that does not accept null',
                'Value out of the expected range',
                'Invalid format for the argument (e.g., invalid date string)',
                'Capacity or size parameter set to zero or negative'
            ],
            hints: [
                'Read the method documentation for valid argument ranges',
                'Validate arguments before passing them to methods',
                'Check for null values before calling the method',
                'Look at the error message — it usually describes what was wrong with the argument',
                'Add your own validation at the start of methods that accept input'
            ]
        },

        // Additional JavaScript errors
        {
            language: 'javascript',
            error_type: 'TypeError',
            error_keyword: 'assignment to constant',
            description: 'This error occurs when trying to reassign a value to a variable declared with const. Constants cannot be reassigned after their initial declaration.',
            common_causes: [
                'Trying to change the value of a const variable',
                'Using const when let should be used for mutable variables',
                'Accidentally declaring a loop variable with const'
            ],
            hints: [
                'Use let instead of const if the variable needs to change',
                'Remember: const means the binding is constant, not the value (objects/arrays can still be modified)',
                'Review if the variable actually needs to change — if not, keep it const'
            ]
        },

        // Additional Python errors
        {
            language: 'python',
            error_type: 'RecursionError',
            error_keyword: 'maximum recursion depth',
            description: 'A RecursionError means your function called itself too many times without reaching a stopping point. Python has a default recursion limit of 1000.',
            common_causes: [
                'Missing base case in recursive function',
                'Base case condition never becomes true',
                'Recursive call does not move toward the base case',
                'Infinite mutual recursion between functions'
            ],
            hints: [
                'Make sure your recursive function has a clear base case',
                'Verify the recursive call moves closer to the base case each time',
                'Add print statements to see the recursion depth and parameters',
                'Consider converting to iteration with a loop',
                'For legitimate deep recursion, use sys.setrecursionlimit() cautiously'
            ]
        },
        {
            language: 'python',
            error_type: 'FileNotFoundError',
            error_keyword: 'No such file or directory',
            description: 'A FileNotFoundError means Python tried to open or access a file that does not exist at the specified path.',
            common_causes: [
                'Incorrect file path or filename',
                'File is in a different directory',
                'Using relative path when absolute is needed',
                'File has been moved or deleted',
                'Typo in the filename or extension'
            ],
            hints: [
                'Print the full path to verify it is correct: print(os.path.abspath(filename))',
                'Use os.path.exists() to check if the file exists before opening',
                'Check your current working directory with os.getcwd()',
                'Use raw strings for Windows paths: r"C:\\folder\\file.txt"',
                'Consider using pathlib.Path for easier path handling'
            ]
        },

        // Additional Java errors
        {
            language: 'java',
            error_type: 'ArithmeticException',
            error_keyword: 'divide by zero',
            description: 'An ArithmeticException for division by zero occurs when an integer division or modulo operation has a divisor of zero.',
            common_causes: [
                'Dividing an integer by zero',
                'Modulo operation with zero divisor',
                'Variable used as divisor was not validated',
                'Edge case in algorithm where divisor becomes zero'
            ],
            hints: [
                'Always check if the divisor is zero before dividing',
                'Add a guard: if (divisor != 0)',
                'Note: floating-point division by zero gives Infinity, not an exception',
                'Consider what the expected result should be when the divisor is zero'
            ]
        },
        {
            language: 'java',
            error_type: 'UnsupportedOperationException',
            error_keyword: 'unsupported operation',
            description: 'This exception is thrown when a requested operation is not supported, commonly when trying to modify an unmodifiable collection.',
            common_causes: [
                'Trying to add/remove elements from Arrays.asList() result',
                'Modifying Collections.unmodifiableList() or similar',
                'Calling an unsupported method on an abstract implementation',
                'Using List.of() (immutable) and trying to modify it'
            ],
            hints: [
                'Create a mutable copy: new ArrayList<>(Arrays.asList(...))',
                'Check if the collection is modifiable before altering it',
                'Read the documentation to understand which operations are supported',
                'Use mutable collection constructors when modification is needed'
            ]
        }
    ];
}

// Allow running directly to seed the database
if (process.argv[1] && process.argv[1].includes('init.js')) {
    console.log('🔧 Initializing error database...');
    initDatabase();
    console.log('✅ Done!');
}
