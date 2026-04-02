import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import apiRoutes from './routes/api.js';
import { initDatabase } from './database/init.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize the error database
console.log('🔧 Initializing error database...');
initDatabase();

// Middleware
app.use(helmet());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: { success: false, message: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

// Request logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} | ${req.method} ${req.path}`);
    next();
});

// API Routes
app.use('/api', apiRoutes);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        name: 'LLM Code Editor API',
        version: '3.0.0',
        features: ['Error Database', 'LLM Analysis', 'JavaScript', 'Python', 'Java', 'Suggestions History'],
        endpoints: {
            'POST /api/explain-error': 'Get conceptual error explanation (DB + LLM)',
            'POST /api/compile': 'Compile and execute code (JS, Python, Java)',
            'POST /api/debug-advice': 'Get debugging strategies (DB + LLM)',
            'POST /api/analyze-error': 'Full DB + LLM error analysis pipeline',
            'GET /api/error-types/:language': 'List all error types for a language',
            'GET /api/error-types': 'List all error types across languages',
            'GET /api/suggestions': 'List all LLM suggestions',
            'GET /api/suggestions/:id': 'Get specific suggestion by ID',
            'GET /api/suggestions/stats': 'Get suggestion statistics',
            'GET /api/health': 'Health check'
        }
    });
});

// Error handling
app.use((err, req, res, next) => {
    console.error('Server Error:', err);
    res.status(500).json({
        success: false,
        message: 'Internal server error'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════╗
║        🚀 LLM Code Editor Backend v3.0 Started 🚀        ║
╠═══════════════════════════════════════════════════════════╣
║  Server running on: http://localhost:${PORT}                 ║
║  Features:                                                ║
║    📦 SQLite Error Database (40+ error records)           ║
║    🦙 Local Ollama LLM (llama3)                          ║
║    💾 LLM Suggestions History                            ║
║    🟢 JavaScript | 🐍 Python | ☕ Java                    ║
║  API Endpoints:                                           ║
║    POST /api/explain-error   - Error explanation (DB+LLM) ║
║    POST /api/compile         - Code compilation           ║
║    POST /api/debug-advice    - Debugging strategies       ║
║    POST /api/analyze-error   - Full analysis pipeline     ║
║    GET  /api/suggestions     - List LLM suggestions       ║
╚═══════════════════════════════════════════════════════════╝
  `);
});
