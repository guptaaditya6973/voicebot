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
// GEMINI API CALL (via backend proxy)
// =====================
async function getAIResponse(userText) {
    try {
        console.log("Calling backend API...");

        const response = await fetch('/api/chat', {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: userText,
                systemPrompt: `${SYSTEM_PROMPT}\n\nIMPORTANT: You ARE Aditya Gupta. Answer as yourself in first person. Never say "Aditya would say" or refer to yourself in third person. Keep answers natural, conversational, and under 100 words for voice output.`
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error("Backend API Error:", errorData);
            throw new Error(errorData.error || 'Backend API request failed');
        }

        const data = await response.json();
        return data.response;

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
