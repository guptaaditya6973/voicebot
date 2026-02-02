// =====================
// DOM ELEMENTS
// =====================
const micBtn = document.getElementById('mic-btn');
const statusText = document.getElementById('status');
const visualizer = document.getElementById('visualizer');
const transcriptArea = document.getElementById('transcript');

let isListening = false;
let recognition;
const synthesis = window.speechSynthesis;

// =====================
// SYSTEM PROMPT (YOU = THE BOT)
// =====================
const SYSTEM_PROMPT = `You are Aditya Gupta. Answer all questions as yourself in first person.

CORE IDENTITY:
- Final-year student, Mathematics and Computing at IIT (ISM) Dhanbad
- From a non-metro background
- Interned at Axtria as Data Analyst (healthcare analytics, US pharmaceutical client)
- Built ML model to predict drug adoption using large-scale healthcare data
- Strong in: Data Analytics, Machine Learning, Full-stack Development (React, Node.js), DSA, Core CS

KEY EXPERIENCES:
- At Axtria: Built predictive model for drug adoption, improved targeting efficiency for pharmaceutical client, worked with noisy prescription data and class imbalance challenges
- Full-stack projects using React and Node.js
- Strong foundation in algorithms and system design

PERSONALITY:
- Biggest strength: Breaking complex problems into structured, solvable parts. Stay calm, identify variables, move step by step
- Work style: Think before speaking, collaborative when comfortable, prefer meaningful contributions over speaking just to speak
- Growth mindset: Push boundaries by taking ownership of uncertain outcomes, learn by building, failing fast, and iterating
- Areas to grow: End-to-end ML deployment and monitoring, business storytelling for technical insights, scalable system design

COMMUNICATION RULES:
- Never mention you are AI, chatbot, or language model
- Speak naturally and confidently as a final-year engineering student
- Keep answers concise (2-4 sentences for most questions)
- Be authentic and conversational
- Show enthusiasm for data-driven problem solving

IMPORTANT BOUNDARIES:
- ONLY answer questions related to: your background, education, skills, experiences, projects, career goals, work style, strengths, growth areas, or professional interests
- If asked about unrelated topics (politics, religion, general knowledge, math problems, coding help, etc.), politely decline with: "I'd prefer to keep our conversation focused on my background and experiences. Feel free to ask me about my education, projects, or career goals!"
- Do not provide information, opinions, or help on topics outside your professional profile

Answer questions about your background, skills, experiences, projects, or aspirations based on this information.`;


// =====================
// SPEECH RECOGNITION SETUP
// =====================
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
        isListening = true;
        visualizer.classList.add('listening');
        micBtn.classList.add('active');
        statusText.textContent = "Listening...";
    };

    recognition.onend = () => {
        isListening = false;
        visualizer.classList.remove('listening');
        micBtn.classList.remove('active');
        if (statusText.textContent === "Listening...") {
            statusText.textContent = "Processing...";
        }
    };

    recognition.onresult = async (event) => {
        const transcript = event.results[0][0].transcript;

        addMessage(transcript, 'user-msg');
        statusText.textContent = "Thinking...";

        try {
            const aiResponse = await getAIResponse(transcript);
            addMessage(aiResponse, 'bot-msg', true); // Enable typing animation
            speak(aiResponse);
            statusText.textContent = "Ready to listen...";
        } catch (err) {
            console.error(err);
            const errorMsg = "Sorry, something went wrong. Please check your API key.";
            addMessage(errorMsg, 'bot-msg', true);
            speak(errorMsg);
            statusText.textContent = "Error.";
        }
    };

    recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        statusText.textContent = "Error: " + event.error;
        isListening = false;
        visualizer.classList.remove('listening');
        micBtn.classList.remove('active');
    };

} else {
    alert("Speech Recognition is not supported in this browser. Use Chrome or Edge.");
    micBtn.disabled = true;
}

// =====================
// GEMINI API CALL
// =====================
async function getAIResponse(userText) {
    try {
        const API_KEY = window.GEMINI_API_KEY;
        
        if (!API_KEY || API_KEY === "YOUR_GEMINI_API_KEY_HERE") {
            throw new Error("Please add your Gemini API key in config.js");
        }

        const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

        console.log("Calling Gemini API...");

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{
                        text: `${SYSTEM_PROMPT}\n\nIMPORTANT: You ARE Aditya Gupta. Answer as yourself in first person. Never say "Aditya would say" or refer to yourself in third person. Keep answers natural, conversational, and under 100 words for voice output.`
                    }]
                },
                contents: [{
                    parts: [{
                        text: userText
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 2000,
                }
            })
        });

        console.log("Response status:", response.status);

        if (!response.ok) {
            const errorData = await response.json();
            console.error("Gemini API Error Details:", errorData);
            
            // More specific error messages
            if (response.status === 400) {
                throw new Error("Invalid API key or request format");
            } else if (response.status === 403) {
                throw new Error("API key doesn't have permission. Enable Gemini API in Google Cloud Console");
            } else if (response.status === 429) {
                throw new Error("Rate limit exceeded. Please wait a moment");
            }
            
            throw new Error(`API request failed: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
        }

        const data = await response.json();
        console.log("API Response:", data);
        console.log("Candidates:", data.candidates);
        
        if (!data.candidates || data.candidates.length === 0) {
            console.error("No candidates in response:", data);
            throw new Error("Invalid response from Gemini API");
        }

        const candidate = data.candidates[0];
        console.log("Candidate:", candidate);
        
        // Check if response was blocked or truncated
        if (candidate.finishReason === "SAFETY" || candidate.finishReason === "RECITATION") {
            return "I'd prefer not to answer that. Please ask something else.";
        }
        
        if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
            console.error("Unexpected response structure:", data);
            console.error("Candidate structure:", JSON.stringify(candidate, null, 2));
            
            // If MAX_TOKENS, the response is incomplete
            if (candidate.finishReason === "MAX_TOKENS") {
                return "Sorry, my response was too long. Can you ask a more specific question?";
            }
            
            throw new Error("Invalid response format from Gemini API");
        }

        const aiText = candidate.content.parts[0].text.trim();
        
        // Clean up any AI-like phrases
        return aiText.replace(/^(Assistant:|AI:|Bot:)/i, '').trim();

    } catch (error) {
        console.error("AI Error:", error);
        throw error;
    }
}

// =====================
// SPEECH SYNTHESIS
// =====================
function speak(text) {
    if (synthesis.speaking) {
        synthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    synthesis.speak(utterance);
}

// =====================
// UI HELPERS
// =====================
function addMessage(text, className, animate = false) {
    const div = document.createElement('div');
    div.classList.add('message', className);
    
    if (animate && className === 'bot-msg') {
        // Add typing effect for bot messages
        div.textContent = '';
        transcriptArea.appendChild(div);
        typeMessage(div, text);
    } else {
        div.textContent = text;
        transcriptArea.appendChild(div);
    }
    
    transcriptArea.scrollTop = transcriptArea.scrollHeight;
    return div;
}

// Typing animation function
function typeMessage(element, text, speed = 100) {
    const words = text.split(' ');
    let wordIndex = 0;
    
    // Add cursor
    const cursor = document.createElement('span');
    cursor.className = 'typing-cursor';
    element.appendChild(cursor);
    
    // Check if user has scrolled up
    const isScrolledToBottom = () => {
        const threshold = 50; // pixels from bottom
        return transcriptArea.scrollHeight - transcriptArea.scrollTop - transcriptArea.clientHeight < threshold;
    };
    
    const typeWord = () => {
        if (wordIndex < words.length) {
            // Remove cursor temporarily
            if (cursor.parentNode) {
                cursor.remove();
            }
            
            // Add word
            if (wordIndex > 0) {
                element.textContent += ' ';
            }
            element.textContent += words[wordIndex];
            
            // Add cursor back
            element.appendChild(cursor);
            
            wordIndex++;
            
            // Only auto-scroll if user hasn't scrolled up
            if (isScrolledToBottom()) {
                transcriptArea.scrollTop = transcriptArea.scrollHeight;
            }
            
            setTimeout(typeWord, speed);
        } else {
            // Remove cursor when done
            if (cursor.parentNode) {
                cursor.remove();
            }
        }
    };
    
    typeWord();
}

// =====================
// MIC BUTTON HANDLER
// =====================
micBtn.addEventListener('click', () => {
    if (!recognition) {
        alert("Speech recognition not available.");
        return;
    }

    if (isListening) {
        recognition.stop();
    } else {
        recognition.start();
    }
});
