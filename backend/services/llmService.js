import dotenv from 'dotenv';
import { searchErrors, detectErrorType, saveSuggestion } from './databaseService.js';

dotenv.config();

const OLLAMA_API_URL = 'http://127.0.0.1:11434/api/generate';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3';

/**
 * Sleep utility
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Call Ollama API with retry logic
 */
async function callOllama(prompt, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            const response = await fetch(OLLAMA_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: OLLAMA_MODEL,
                    prompt: prompt,
                    stream: false,
                    options: {
                        temperature: 0.7
                    }
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error || 'Ollama API error');
            }

            return data.response || 'No response generated';
        } catch (err) {
            if (attempt === retries) {
                throw new Error(`Ollama API error: ${err.message}`);
            }
            await sleep(3000); // Wait 3 seconds before retry
        }
    }
}

/**
 * Format database context into a readable string for the LLM prompt
 */
function formatDBContext(dbResults) {
    if (!dbResults || dbResults.length === 0) return '';

    let context = '\n\n--- DATABASE KNOWLEDGE BASE CONTEXT ---\n';
    context += 'The following information was found in our error database:\n\n';

    for (const result of dbResults) {
        context += `Error Type: ${result.error_type}\n`;
        context += `Keyword: ${result.error_keyword}\n`;
        context += `Description: ${result.description}\n`;
        context += `Common Causes:\n`;
        for (const cause of result.common_causes) {
            context += `  - ${cause}\n`;
        }
        context += `Known Hints:\n`;
        for (const hint of result.hints) {
            context += `  - ${hint}\n`;
        }
        context += '\n';
    }

    context += '--- END DATABASE CONTEXT ---\n';
    return context;
}

/**
 * Explain error conceptually — guides developer to understand WHY, not the fix
 * Now enhanced with database context
 */
export async function explainError(code, error, language) {
    // Search the database for matching errors
    const errorType = detectErrorType(error);
    const dbResults = searchErrors(error || code, language);

    const dbContext = formatDBContext(dbResults);

    const prompt = `You are a programming mentor helping a student understand their error in ${language}.

IMPORTANT RULES:
1. Identify the specific LINE NUMBERS where changes are needed and provide conceptual guidance.
2. DO NOT provide the exact code fix. NEVER provide code snippets.
3. Provide your ENTIRE response in EXACTLY ONE SHORT PARAGRAPH. No bullet points, no lists, no line breaks.
4. If database context is provided below, use it to enrich your explanation.

${errorType ? `Detected Error Type: ${errorType}` : ''}
${dbContext}

Code:
\`\`\`${language}
${code}
\`\`\`

Error Message: ${error || 'No specific error provided - analyze the code for potential issues'}`;

    try {
        const explanation = await callOllama(prompt);
        
        const suggestionId = saveSuggestion({
            code,
            language,
            errorMessage: error,
            suggestion: explanation,
            suggestionType: 'explain',
            errorType: errorType || null,
            dbMatches: dbResults.length
        });

        return {
            success: true,
            suggestionId,
            explanation: explanation,
            errorType: errorType,
            dbMatches: dbResults.length,
            dbContext: dbResults.map(r => ({
                error_type: r.error_type,
                keyword: r.error_keyword,
                description: r.description,
                hints: r.hints
            }))
        };
    } catch (err) {
        return {
            success: false,
            explanation: `Error connecting to AI service: ${err.message}`,
            errorType: errorType,
            dbMatches: dbResults.length,
            dbContext: dbResults.map(r => ({
                error_type: r.error_type,
                keyword: r.error_keyword,
                description: r.description,
                hints: r.hints
            }))
        };
    }
}

/**
 * Provide debugging strategies — helps developer think through the problem
 * Now enhanced with database context
 */
export async function getDebugAdvice(code, language, issueDescription) {
    // Search the database for matching errors
    const dbResults = searchErrors(issueDescription || code, language);
    const dbContext = formatDBContext(dbResults);

    const prompt = `You are a debugging coach helping a developer improve their debugging skills in ${language}.

IMPORTANT RULES:
1. Identify the specific LINE NUMBERS where potential issues exist based on the symptoms.
2. DO NOT provide the fixed code. NEVER provide code snippets.
3. Provide a conceptual debugging approach.
4. Provide your ENTIRE response in EXACTLY ONE SHORT PARAGRAPH. No bullet points, no lists, no line breaks.
5. If database context is provided below, incorporate it into your advice.

${dbContext}

Code:
\`\`\`${language}
${code}
\`\`\`

Issue/Symptoms: ${issueDescription || 'Code is not working as expected'}`;

    try {
        const advice = await callOllama(prompt);
        
        const suggestionId = saveSuggestion({
            code,
            language,
            errorMessage: issueDescription,
            suggestion: advice,
            suggestionType: 'debug',
            errorType: null,
            dbMatches: dbResults.length
        });

        return {
            success: true,
            suggestionId,
            advice: advice
        };
    } catch (err) {
        return {
            success: false,
            advice: `Error connecting to AI service: ${err.message}`
        };
    }
}

/**
 * Analyze error with full database + LLM pipeline
 * This is the enhanced function that combines DB search with LLM analysis
 */
export async function analyzeErrorWithDB(code, error, language) {
    const errorType = detectErrorType(error);
    const dbResults = searchErrors(error, language);
    const dbContext = formatDBContext(dbResults);

    const prompt = `You are an expert programming mentor in ${language}. A student encountered an error and we found relevant information in our error knowledge database.

YOUR ROLE: Using the database knowledge and your expertise, identify the specific LINE NUMBERS where changes are needed.
DO NOT provide the direct code fix. NEVER provide code snippets.
Provide your ENTIRE response in EXACTLY ONE SHORT PARAGRAPH. No bullet points, no lists, no line breaks.

${errorType ? `Detected Error Type: ${errorType}` : ''}
${dbContext}

Student's Code:
\`\`\`${language}
${code}
\`\`\`

Error: ${error}`;

    try {
        const analysis = await callOllama(prompt);
        
        const suggestionId = saveSuggestion({
            code,
            language,
            errorMessage: error,
            suggestion: analysis,
            suggestionType: 'analyze',
            errorType: errorType || null,
            dbMatches: dbResults.length
        });

        return {
            success: true,
            suggestionId,
            analysis: analysis,
            errorType: errorType,
            dbMatches: dbResults.length,
            dbHints: dbResults.map(r => ({
                error_type: r.error_type,
                keyword: r.error_keyword,
                description: r.description,
                hints: r.hints
            }))
        };
    } catch (err) {
        // Even if LLM fails, return DB results
        return {
            success: dbResults.length > 0,
            analysis: dbResults.length > 0
                ? `LLM unavailable, but here is what our database knows:\n\n${dbResults.map(r =>
                    `**${r.error_type}** (${r.error_keyword}):\n${r.description}\n\nHints:\n${r.hints.map(h => `• ${h}`).join('\n')}`
                ).join('\n\n---\n\n')}`
                : `Error connecting to AI service: ${err.message}`,
            errorType: errorType,
            dbMatches: dbResults.length,
            dbHints: dbResults.map(r => ({
                error_type: r.error_type,
                keyword: r.error_keyword,
                description: r.description,
                hints: r.hints
            }))
        };
    }
}
