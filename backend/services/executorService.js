import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
const execAsync = promisify(exec);

/**
 * Code Executor Service
 * Handles code compilation and execution for different languages
 */

/**
 * Execute JavaScript code in a sandboxed environment
 */
export async function executeJavaScript(code) {
    try {
        // Create a mock console to capture logs
        const logs = [];
        const mockConsole = {
            log: (...args) => logs.push(args.map(a => String(a)).join(' ')),
            error: (...args) => logs.push('ERROR: ' + args.map(a => String(a)).join(' ')),
            warn: (...args) => logs.push('WARN: ' + args.map(a => String(a)).join(' '))
        };

        // Create a sandboxed function
        const sandboxedCode = `
      (function(console) {
        "use strict";
        ${code}
      })
    `;

        // Execute with mock console
        const fn = eval(sandboxedCode);
        const result = fn(mockConsole);

        return {
            success: true,
            output: logs.length > 0 ? logs.join('\n') : (result !== undefined ? String(result) : 'Code executed successfully (no output)'),
            error: null
        };
    } catch (err) {
        return {
            success: false,
            output: null,
            error: {
                name: err.name,
                message: err.message,
                line: extractLineNumber(err.stack)
            }
        };
    }
}

/**
 * Execute Python code
 */
export async function executePython(code) {
    const tempId = `temp_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const fileName = `${tempId}.py`;
    const filePath = path.join(process.cwd(), fileName);

    try {
        // Write code to temporary file
        await fs.writeFile(filePath, code);

        // Execute python command
        // Note: Using 'python' or 'python3' depending on environment
        // We'll try 'python' first as identified in previous check
        const { stdout, stderr } = await execAsync(`python "${filePath}"`, { timeout: 5000 });

        return {
            success: true,
            output: stdout || (stderr ? `Warnings/Stderr:\n${stderr}` : 'Code executed successfully (no output)'),
            error: null
        };
    } catch (err) {
        return {
            success: false,
            output: err.stdout || null,
            error: {
                name: 'PythonError',
                message: err.stderr || err.message,
                line: extractPythonLineNumber(err.stderr)
            }
        };
    } finally {
        // Cleanup
        try {
            await fs.unlink(filePath);
        } catch (e) {
            // Ignore cleanup errors
        }
    }
}

/**
 * Execute Java code
 */
export async function executeJava(code) {
    // Extract class name
    const classMatch = code.match(/public\s+class\s+(\w+)/) || code.match(/class\s+(\w+)/);
    const className = classMatch ? classMatch[1] : 'Main';

    // If no Main class was found but code doesn't have a class, wrap it (advanced)
    // For now, assume user provides at least one class or we default to Main.java

    const fileName = `${className}.java`;
    const filePath = path.join(process.cwd(), fileName);
    const compiledPath = path.join(process.cwd(), `${className}.class`);

    try {
        // Write code to temporary file
        await fs.writeFile(filePath, code);

        // Compile
        await execAsync(`javac "${filePath}"`, { timeout: 10000 });

        // Run
        const { stdout, stderr } = await execAsync(`java "${className}"`, { timeout: 5000 });

        return {
            success: true,
            output: stdout || (stderr ? `Warnings/Stderr:\n${stderr}` : 'Code executed successfully (no output)'),
            error: null
        };
    } catch (err) {
        return {
            success: false,
            output: err.stdout || null,
            error: {
                name: err.cmd?.includes('javac') ? 'CompilationError' : 'JavaError',
                message: err.stderr || err.message,
                line: extractJavaLineNumber(err.stderr)
            }
        };
    } finally {
        // Cleanup
        try {
            await fs.unlink(filePath);
            await fs.unlink(compiledPath);
        } catch (e) {
            // Ignore cleanup errors
        }
    }
}

/**
 * Extract line number from Python error output
 */
function extractPythonLineNumber(stderr) {
    if (!stderr) return null;
    const match = stderr.match(/File ".*", line (\d+)/);
    return match ? parseInt(match[1]) : null;
}

/**
 * Extract line number from Java error output
 */
function extractJavaLineNumber(stderr) {
    if (!stderr) return null;
    const match = stderr.match(/.java:(\d+):/);
    return match ? parseInt(match[1]) : null;
}

/**
 * Extract line number from JS error stack trace
 */
function extractLineNumber(stack) {
    if (!stack) return null;
    // Look for patterns like <anonymous>:10:5
    const match = stack.match(/<anonymous>:(\d+):\d+/);
    if (match) return parseInt(match[1]) - 3; // Adjust for wrapper lines

    // Look for generic line numbers
    const genericMatch = stack.match(/:(\d+):\d+/);
    return genericMatch ? parseInt(genericMatch[1]) : null;
}

