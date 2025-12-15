# Trustify – Hallucination Detector in LLMs 🧠🔍

Trustify is an AI-powered system designed to **detect hallucinations in Large Language Model (LLM) responses** by analyzing factual accuracy, completeness, and source grounding.

---

## 🚀 Features
- 🔎 Hallucination detection in AI-generated answers
- 📊 Truthfulness / factuality score (0–100)
- 🧠 AI-based explanation of detected hallucinations
- 🌐 Web-based interface
- 🗂️ Analysis history storage
- 🔐 Secure API-based backend

---

## 🏗️ System Architecture
- **Frontend:** React.js
- **Backend:** Python (FastAPI)
- **AI Models:** OpenAI / LLM APIs
- **External Search:** Tavily API (for fact verification)
- **Database:** Supabase / PostgreSQL

---

## 📌 How It Works
1. User submits a question and AI-generated answer
2. Trustify analyzes the response
3. Verifies facts using AI + web sources
4. Generates:
   - Factuality score
   - Hallucination classification
   - Explanation with sources

---

## 🛠️ Installation

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## 🔑 Environment Variables
- Create a .env file:
```env
OPENAI_API_KEY=your_key_here
TAVILY_API_KEY=your_key_here
```

---

## 🔮 Future Scope
- Multi-model comparison (GPT, Claude, Gemini)
- Chrome extension for hallucination detection
- PDF / document verification
- Enterprise dashboard

---

## 📚 Academic Details
- Project Title: **Trustify – Hallucination Detector in LLMs**
- Student Name: **Nitesh Patil**
- Enrollment No: **EN22CS301661**
- Guide: **Prof. Rajendra Prasad Arakh**
- Department: **Computer Science & Engineering**
- University: **Medicaps University**

---

### ⭐ If you find this useful, please star the repository!
