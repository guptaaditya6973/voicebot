# 🎤 AI Voice Bot - Aditya Gupta

An intelligent voice-powered chatbot that answers questions about Aditya Gupta's background, skills, and experiences.

## ✨ Features

- 🎙️ Voice input using Web Speech API
- 🔊 Text-to-speech responses
- ⚡ Real-time typing animation
- 🎨 Modern, beautiful UI
- 🔒 Secure API key management

## 🚀 Local Setup

### Prerequisites
- Node.js (v14 or higher)
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

### Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd voicebot-main1
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**

Create a `.env` file in the root directory:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
PORT=3000
```

4. **Start the server**
```bash
npm start
```

5. **Open in browser**
Navigate to `http://localhost:3000` in Chrome or Edge (required for speech recognition)

## 🌐 Deployment Options

### Option 1: Vercel (Recommended)

1. **Push to GitHub** (make sure `.env` is in `.gitignore`)

2. **Deploy to Vercel:**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Add environment variable: `GEMINI_API_KEY` in project settings
   - Deploy!

3. **Configure for Node.js:**
   Create `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "server.js"
    }
  ]
}
```

### Option 2: Render

1. Push to GitHub
2. Go to [render.com](https://render.com)
3. Create new "Web Service"
4. Connect your repository
5. Add environment variable: `GEMINI_API_KEY`
6. Deploy!

### Option 3: Railway

1. Push to GitHub
2. Go to [railway.app](https://railway.app)
3. Create new project from GitHub repo
4. Add environment variable: `GEMINI_API_KEY`
5. Deploy!

## 🔐 Security

- ✅ API key is stored server-side in `.env` file
- ✅ `.env` is in `.gitignore` (never committed)
- ✅ Frontend calls backend proxy, not Gemini API directly
- ✅ Use GitHub Secrets or platform environment variables for deployment

## 🎯 Usage

1. Click the microphone button
2. Allow microphone permissions
3. Ask questions like:
   - "Tell me about yourself"
   - "What's your biggest strength?"
   - "What are your top 3 areas to grow?"
   - "How do you push your boundaries?"

## 📝 Customization

Edit `app.js` to customize:
- `SYSTEM_PROMPT` - Update the bot's knowledge and personality
- Typing speed in `typeMessage()` function
- UI colors in `styles.css`

## 🛠️ Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express
- **AI:** Google Gemini API
- **Speech:** Web Speech API

## 📄 License

MIT

## 🤝 Contributing

Feel free to open issues or submit pull requests!
