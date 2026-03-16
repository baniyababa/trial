# GeoPilot — GEO Analyzer

Analyze any website for AI search visibility (Generative Engine Optimization) and get a scored report with actionable recommendations.

## Setup

### Backend
```bash
cd backend
cp .env.example .env
# Add your OPENAI_API_KEY to .env
npm install
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Stack
- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **Scraping**: Cheerio
- **Analysis**: OpenAI GPT-4o
