// Simple Express server to proxy Gemini API requests
// This keeps your API key secure on the server side

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve static files

// API endpoint to handle chat requests
app.post('/api/chat', async (req, res) => {
    try {
        const { message, systemPrompt } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        const API_KEY = process.env.GEMINI_API_KEY;

        if (!API_KEY) {
            return res.status(500).json({ 
                error: 'API key not configured. Set GEMINI_API_KEY in .env file' 
            });
        }

        const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{
                        text: systemPrompt
                    }]
                },
                contents: [{
                    parts: [{
                        text: message
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 2000,
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('Gemini API Error:', errorData);
            return res.status(response.status).json({ 
                error: 'AI service error', 
                details: errorData 
            });
        }

        const data = await response.json();

        if (!data.candidates || data.candidates.length === 0) {
            return res.status(500).json({ error: 'No response from AI' });
        }

        const candidate = data.candidates[0];

        if (candidate.finishReason === "SAFETY" || candidate.finishReason === "RECITATION") {
            return res.json({ response: "I'd prefer not to answer that. Please ask something else." });
        }

        if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
            if (candidate.finishReason === "MAX_TOKENS") {
                return res.json({ response: "Sorry, my response was too long. Can you ask a more specific question?" });
            }
            return res.status(500).json({ error: 'Invalid response format' });
        }

        const aiResponse = candidate.content.parts[0].text.trim();
        res.json({ response: aiResponse });

    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ 
            error: 'Internal server error', 
            message: error.message 
        });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
