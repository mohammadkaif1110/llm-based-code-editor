import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, '..', 'database', 'errors.db');

let db = null;

/**
 * Get or initialize the database connection
 */
function getDB() {
    if (!db) {
        db = new Database(DB_PATH);
        db.pragma('journal_mode = WAL');
    }
    return db;
}

/**
 * Search errors in the database by error message and language
 * Uses SQL LIKE for fuzzy keyword matching
 */
export function searchErrors(errorMessage, language) {
    const database = getDB();

    if (!errorMessage) return [];

    // Extract key terms from the error message
    const keywords = errorMessage.toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 2);

    if (keywords.length === 0) return [];

    // Build a query that matches any keyword against error_keyword, error_type, or description
    const conditions = keywords.map(() =>
        '(LOWER(error_keyword) LIKE ? OR LOWER(error_type) LIKE ? OR LOWER(description) LIKE ?)'
    ).join(' OR ');

    const params = [];
    for (const kw of keywords) {
        params.push(`%${kw}%`, `%${kw}%`, `%${kw}%`);
    }

    let query = `SELECT * FROM errors WHERE (${conditions})`;
    if (language) {
        query += ` AND language = ?`;
        params.push(language.toLowerCase());
    }
    query += ` ORDER BY id LIMIT 5`;

    try {
        const rows = database.prepare(query).all(...params);
        return rows.map(row => ({
            ...row,
            common_causes: JSON.parse(row.common_causes),
            hints: JSON.parse(row.hints)
        }));
    } catch (err) {
        console.error('Database search error:', err.message);
        return [];
    }
}

/**
 * Get errors by exact error type and language
 */
export function getErrorsByType(errorType, language) {
    const database = getDB();

    let query = `SELECT * FROM errors WHERE LOWER(error_type) = ?`;
    const params = [errorType.toLowerCase()];

    if (language) {
        query += ` AND language = ?`;
        params.push(language.toLowerCase());
    }

    try {
        const rows = database.prepare(query).all(...params);
        return rows.map(row => ({
            ...row,
            common_causes: JSON.parse(row.common_causes),
            hints: JSON.parse(row.hints)
        }));
    } catch (err) {
        console.error('Database search error:', err.message);
        return [];
    }
}

/**
 * Get all distinct error types for a language
 */
export function getAllErrorTypes(language) {
    const database = getDB();

    let query = `SELECT DISTINCT error_type, language, COUNT(*) as count FROM errors`;
    const params = [];

    if (language) {
        query += ` WHERE language = ?`;
        params.push(language.toLowerCase());
    }

    query += ` GROUP BY error_type, language ORDER BY language, error_type`;

    try {
        return database.prepare(query).all(...params);
    } catch (err) {
        console.error('Database query error:', err.message);
        return [];
    }
}

/**
 * Detect the error type from an error message string
 */
export function detectErrorType(errorMessage) {
    if (!errorMessage) return null;

    const msg = errorMessage.toLowerCase();

    // JavaScript / Python error types
    const errorTypes = [
        'TypeError', 'SyntaxError', 'ReferenceError', 'RangeError',
        'URIError', 'NameError', 'IndexError', 'KeyError', 'ValueError',
        'AttributeError', 'ZeroDivisionError', 'ImportError', 'RecursionError',
        'FileNotFoundError',
        // Java error types
        'NullPointerException', 'ArrayIndexOutOfBoundsException',
        'StringIndexOutOfBoundsException', 'ClassNotFoundException',
        'NumberFormatException', 'StackOverflowError',
        'ConcurrentModificationException', 'ClassCastException',
        'IllegalArgumentException', 'ArithmeticException',
        'UnsupportedOperationException'
    ];

    for (const type of errorTypes) {
        if (msg.includes(type.toLowerCase())) {
            return type;
        }
    }

    // Fallback keyword detection
    if (msg.includes('undefined')) return 'TypeError';
    if (msg.includes('null') && msg.includes('pointer')) return 'NullPointerException';
    if (msg.includes('null')) return 'TypeError';
    if (msg.includes('not defined')) return 'ReferenceError';
    if (msg.includes('not a function')) return 'TypeError';
    if (msg.includes('unexpected token')) return 'SyntaxError';
    if (msg.includes('index out of')) return 'ArrayIndexOutOfBoundsException';
    if (msg.includes('stack overflow') || msg.includes('maximum call stack')) return 'RangeError';
    if (msg.includes('division by zero') || msg.includes('divide by zero')) return 'ZeroDivisionError';
    if (msg.includes('invalid syntax') || msg.includes('expected')) return 'SyntaxError';

    return null;
}

/**
 * Save a new LLM suggestion
 */
export function saveSuggestion(data) {
    const database = getDB();
    const { code, language, errorMessage, suggestion, suggestionType, errorType, dbMatches } = data;

    const query = `
        INSERT INTO suggestions 
        (code, language, error_message, suggestion, suggestion_type, error_type, db_matches)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    try {
        const result = database.prepare(query).run(
            code,
            language,
            errorMessage || null,
            suggestion,
            suggestionType,
            errorType || null,
            dbMatches || 0
        );
        return result.lastInsertRowid;
    } catch (err) {
        console.error('Error saving suggestion:', err.message);
        return null;
    }
}

/**
 * Get all suggestions with optional filtering and pagination
 */
export function getAllSuggestions(language, limit = 50, offset = 0) {
    const database = getDB();
    
    let query = `SELECT id, language, error_type, suggestion_type, error_message, created_at FROM suggestions`;
    const params = [];

    if (language && language !== 'all') {
        query += ` WHERE language = ?`;
        params.push(language.toLowerCase());
    }

    query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    try {
        return database.prepare(query).all(...params);
    } catch (err) {
        console.error('Error fetching suggestions:', err.message);
        return [];
    }
}

/**
 * Get a single suggestion by ID
 */
export function getSuggestionById(id) {
    const database = getDB();
    
    try {
        return database.prepare(`SELECT * FROM suggestions WHERE id = ?`).get(id) || null;
    } catch (err) {
        console.error('Error fetching suggestion by ID:', err.message);
        return null;
    }
}

/**
 * Get suggestion statistics
 */
export function getSuggestionStats() {
    const database = getDB();

    try {
        const totalCount = database.prepare(`SELECT COUNT(*) as count FROM suggestions`).get().count;
        
        const byLanguage = database.prepare(`
            SELECT language, COUNT(*) as count 
            FROM suggestions GROUP BY language
        `).all();
        
        const byType = database.prepare(`
            SELECT suggestion_type, COUNT(*) as count 
            FROM suggestions GROUP BY suggestion_type
        `).all();

        return { totalCount, byLanguage, byType };
    } catch (err) {
        console.error('Error fetching suggestion stats:', err.message);
        return { totalCount: 0, byLanguage: [], byType: [] };
    }
}
