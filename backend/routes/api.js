import express from 'express';
import { explainError, getDebugAdvice, analyzeErrorWithDB } from '../services/llmService.js';
import { executeJavaScript, executePython, executeJava } from '../services/executorService.js';
import { searchErrors, getErrorsByType, getAllErrorTypes, getAllSuggestions, getSuggestionById, getSuggestionStats } from '../services/databaseService.js';

const router = express.Router();

/**
 * POST /api/explain-error
 * Explains errors conceptually — now enhanced with DB context
 */
router.post('/explain-error', async (req, res) => {
    try {
        const { code, error, language } = req.body;

        if (!code) {
            return res.status(400).json({
                success: false,
                message: 'Code is required'
            });
        }

        const result = await explainError(
            code,
            error || '',
            language || 'javascript'
        );

        res.json(result);
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * POST /api/compile
 * Compiles/executes code and returns output or errors
 */
router.post('/compile', async (req, res) => {
    try {
        const { code, language } = req.body;

        if (!code) {
            return res.status(400).json({
                success: false,
                message: 'Code is required'
            });
        }

        let result;
        switch (language?.toLowerCase()) {
            case 'python':
                result = await executePython(code);
                break;
            case 'java':
                result = await executeJava(code);
                break;
            case 'javascript':
            default:
                result = await executeJavaScript(code);
                break;
        }

        res.json(result);
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * POST /api/debug-advice
 * Provides debugging strategies — enhanced with DB context
 */
router.post('/debug-advice', async (req, res) => {
    try {
        const { code, language, issue } = req.body;

        if (!code) {
            return res.status(400).json({
                success: false,
                message: 'Code is required'
            });
        }

        const result = await getDebugAdvice(
            code,
            language || 'javascript',
            issue || ''
        );

        res.json(result);
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * POST /api/search-error
 * Search the error database directly
 */
router.post('/search-error', async (req, res) => {
    try {
        const { query, language } = req.body;

        if (!query) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required'
            });
        }

        const results = searchErrors(query, language || null);

        res.json({
            success: true,
            query: query,
            language: language || 'all',
            count: results.length,
            results: results
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * GET /api/error-types/:language
 * Get all error types for a given language
 */
router.get('/error-types/:language', (req, res) => {
    try {
        const { language } = req.params;
        const types = getAllErrorTypes(language);

        res.json({
            success: true,
            language: language,
            types: types
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * GET /api/error-types
 * Get all error types across all languages
 */
router.get('/error-types', (req, res) => {
    try {
        const types = getAllErrorTypes(null);

        res.json({
            success: true,
            types: types
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * POST /api/analyze-error
 * Full DB + LLM error analysis pipeline
 */
router.post('/analyze-error', async (req, res) => {
    try {
        const { code, error, language } = req.body;

        if (!code || !error) {
            return res.status(400).json({
                success: false,
                message: 'Code and error message are required'
            });
        }

        const result = await analyzeErrorWithDB(
            code,
            error,
            language || 'javascript'
        );

        res.json(result);
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * GET /api/suggestions/stats
 * Get suggestion statistics
 */
router.get('/suggestions/stats', (req, res) => {
    try {
        const stats = getSuggestionStats();
        res.json({
            success: true,
            stats: stats
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * GET /api/suggestions
 * List all saved suggestions
 */
router.get('/suggestions', (req, res) => {
    try {
        const { language, limit, offset } = req.query;
        const suggestions = getAllSuggestions(language, limit, offset);

        res.json({
            success: true,
            count: suggestions.length,
            suggestions: suggestions
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * GET /api/suggestions/:id
 * Get a specific suggestion by ID
 */
router.get('/suggestions/:id', (req, res) => {
    try {
        const { id } = req.params;
        const suggestion = getSuggestionById(id);

        if (!suggestion) {
            return res.status(404).json({
                success: false,
                message: 'Suggestion not found'
            });
        }

        res.json({
            success: true,
            suggestion: suggestion
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error: ' + err.message
        });
    }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        features: ['database', 'llm', 'javascript', 'python', 'java']
    });
});

export default router;
