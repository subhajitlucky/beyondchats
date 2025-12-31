# BeyondChats Full Stack Web Developer Intern Assignment

**Status: ✅ COMPLETE**

A production-ready full-stack application that scrapes blog content, enhances it using advanced AI pipelines for SEO mastery, and presents it via a professional, analytics-rich frontend.

## 🚀 Key Features

### Phase 1: Robust Backend & Scraping
- **RESTful API**: Built with Express.js & TypeScript, supporting full CRUD operations.
- **Advanced Scraping**: Resilient scraper (Axios + Cheerio) capable of extracting content from `beyondchats.com`.
- **MongoDB Storage**: Schema-enforced data persistence with Mongoose.

### Phase 2: Intelligent AI Automation
- **Dual-Stage AI Pipeline**:
  - **Stage 1 (Analysis)**: Extracts keywords, search intent (Informational/Commercial), and topic clusters.
  - **Stage 2 (Enhancement)**: Rewrites content focusing on E-E-A-T principles, readability, and structure.
- **Deep Competitor Research**:
  - Investigates top search results using **SerpAPI**.
  - Extracts **SERP Features** (Featured Snippets, People Also Ask) to identify content opportunities.
  - Scrapes competitor content for context-aware enhancement.
- **SEO Optimization Engine**:
  - Generates SEO scores, readability metrics, and estimated read times.
  - Suggests specific meta titles and descriptions.
  - formatting with Table of Contents and FAQ sections.

### Phase 3: Analytics Frontend
- **Interactive Dashboard**: View SEO scores, keyword clouds, and detailed metrics.
- **Comparison View**: Toggle between "Enhanced Content" (Marked down), "SEO Analysis", and "Original Source".
- **Visual Insights**: Color-coded badges for SEO performance and enhancement status.
- **Responsive Design**: Built with React + Vite + TailwindCSS for a seamless mobile/desktop experience.
- **Dark Mode**: Fully integrated dark theme.

---

## 🛠️ Tech Stack

**Backend**
- Node.js, Express.js, TypeScript
- MongoDB (Mongoose)
- Cheerio (Scraping)

**AI & Automation**
- OpenAI GPT-4 (Analysis & Rewriting)
- SerpAPI (Google Search Intelligence)

**Frontend**
- React, Vite, TypeScript
- TailwindCSS
- React Markdown

---

## 🏗️ Architecture

```
beyondchats/
├── backend/              # Express API (CRUD + Scraper)
│   ├── src/models/       # Enhanced Article Schema (SEO metadata, metrics)
│   ├── src/services/     # Scraping logic
│   └── ...
├── ai-script/            # AI Automation Engine
│   ├── src/runner.ts     # Main pipeline orchestrator
│   ├── src/services/     # LLM Service (2-stage), Google Search, Content Scraper
│   └── ...
└── frontend/             # React SPA
    ├── src/components/   # ArticleDetail (Tabs, Charts, SEO/Stats UI)
    └── ...
```

---

## 🔌 API Endpoints

### Articles
- `GET /api/articles` - List all articles (sorted by date)
- `GET /api/articles/:id` - Get detailed article view
- `POST /api/scraper/scrape` - Trigger live scraping from source

---

## 🌐 Live Deployment
<!-- CRITICAL: SUBMISSION REQUIREMENT -->
**Frontend URL:** [INSERT YOUR VERCEL/NETLIFY LINK HERE]

---

## 🚀 Getting Started

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env  # Configure MONGODB_URI and PORT
npm run dev
```

### 2. AI Script Setup
```bash
cd ai-script
npm install
cp .env.example .env  # Configure SERPAPI_KEY and OPENAI_API_KEY
npm start
```
*Note: This script runs sequentially to respect API rate limits.*

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env  # Configure VITE_API_URL
npm run dev
```

---

## 📊 Deployment

- **Frontend**: Ready for Vercel/Netlify.
- **Backend**: Ready for Render/Railway (Node.js environment).
- **Database**: Connects to MongoDB Atlas.

---

*Built for the BeyondChats Full Stack Intern Assignment.*
