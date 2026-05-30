# AI Habit Tracker

A full-stack web application that leverages AI to help users build better habits with personalized insights, recovery plans, and daily motivation.

## 📋 Project Overview

**AI Habit Tracker** is an intelligent habit management system that combines habit tracking functionality with AI-powered insights. It helps users monitor their habits, understand patterns, and receive personalized guidance to improve consistency and overcome challenges.

### Live Features
- **Weekly Reports**: AI-generated analysis of habit completion across 7 days
- **Habit Suggestions**: AI recommends habits based on user goals, productivity patterns, and past struggles
- **Smart Chat Analysis**: Ask questions about your habits and get AI-powered insights from 30-day history
- **Recovery Plans**: Get a personalized 3-day recovery plan when struggling with a habit
- **Morning Motivation**: Receive daily AI-generated motivation based on your habit streaks

---

## 🏗️ Architecture

### Backend (Node.js + Express)
- **Framework**: Express.js REST API
- **Database**: MongoDB (Atlas)
- **AI Integration**: Google Gemini API for intelligent insights
- **Authentication**: JWT-based auth middleware
- **Key Modules**:
  - `controllers/aiController.js` - AI insight generation (5 endpoints)
  - `models/` - Habit, HabitLogs, User, AiInsights schemas
  - `routes/` - RESTful endpoints for habits, logs, AI features
  - `utils/` - AI service wrapper, date utilities, API calls
  - `middleware/` - Authentication & error handling

### Frontend (React + Vite)
- Modern React with Vite build tool
- Component-based UI architecture
- ESLint configuration for code quality

---

## 🤖 AI Features (Technical Details)

### 1. **Weekly Report** (`weeklyReport`)
- Aggregates 7 days of habit completion data
- Formats user context with habit names, categories, frequency, and completion rates
- Sends structured data to Gemini with system prompt for personalized analysis
- Caches results in MongoDB to optimize API usage

### 2. **Habit Suggestions** (`suggestHabits`)
- Takes user profile inputs (goals, productive time, past struggles)
- Generates 3-5 habit recommendations via Gemini
- Implements JSON parsing with fallback graceful degradation
- Returns structured habit objects with descriptions, icons, and reasoning

### 3. **Chat Analysis** (`chatAnalysis`)
- Analyzes last 30 days of habit data
- Builds day-of-week breakdown for each habit (Sun-Sat frequency mapping)
- Sends structured JSON context to AI along with user question
- Uses lower temperature (0.2) for factual, consistent responses

### 4. **Recovery Plan** (`recoveryPlan`)
- Calculates completion rate and current streak for a specific habit
- Implements streak calculation logic (consecutive days from today backwards)
- Generates personalized 3-day recovery guidance
- Saves plan metadata (completion rate, streak, habit details) for tracking

### 5. **Morning Motivation** (`morningMotivation`)
- Checks daily habit completion status
- Retrieves current streaks for all active habits
- Generates personalized motivational message
- Optimizes with higher temperature (0.8) for varied, engaging responses

---

## 💡 Key Technical Skills Demonstrated

### Backend Development
- RESTful API design with proper HTTP status codes
- MongoDB schema design and complex queries
- Asynchronous JavaScript (async/await)
- Error handling and middleware patterns
- Authentication & authorization
- Database aggregation and filtering

### AI/ML Integration
- LLM API integration (Google Gemini)
- System prompts and user message structuring
- JSON parsing with error recovery
- Temperature tuning for different response types (analytical vs creative)
- Prompt engineering for task-specific outputs

### Data Processing
- Time-based calculations (streak detection, 30-day windows)
- Date manipulation and formatting
- Data aggregation and structured context building
- Caching strategies to reduce API calls

### Software Engineering Practices
- Modular code organization
- Error handling with try-catch blocks
- Input validation
- Graceful degradation
- Code reusability (helper functions)

---

## 📊 Database Models

| Model | Purpose |
|-------|---------|
| **User** | Authentication and user profile |
| **Habit** | Habit definitions (name, category, frequency, target days) |
| **HabitLogs** | Daily completion records (userId, habitId, completedDate) |
| **AiInsights** | Cached AI responses (type, content, metadata, timestamps) |

---

## 🚀 Technologies Used

**Backend:**
- Node.js + Express.js
- MongoDB Atlas (NoSQL Database)
- Google Gemini API (AI/LLM)
- JWT (Authentication)

**Frontend:**
- React 18+
- Vite (Build Tool)
- CSS3

**DevTools:**
- ESLint (Code Quality)
- Git Version Control

---

## 🎯 Resume Talking Points

1. **Full-Stack Development**: Built a complete MERN-style application (Node/Express + React + MongoDB)
2. **AI Integration**: Implemented 5 distinct AI-powered features using Google Gemini API
3. **Data Analytics**: Created habit tracking system with streak calculation, completion analysis, and trend detection
4. **Backend Architecture**: Designed modular controllers, services, and middleware with proper separation of concerns
5. **Problem Solving**: 
   - Implemented streak calculation algorithm for consecutive day tracking
   - Built graceful fallback for JSON parsing from AI responses
   - Optimized API usage through intelligent caching in MongoDB
6. **Database Design**: Structured MongoDB schemas for user authentication, habit tracking, and insight caching
7. **API Development**: Built RESTful endpoints with proper error handling and input validation
8. **Prompt Engineering**: Crafted specialized system prompts for different AI tasks (analysis, motivation, recovery planning)

---

## 📈 What Makes This Project Impressive

- **Real-world Application**: Solves actual user problem (habit formation is critical for personal development)
- **AI-First Design**: Goes beyond simple CRUD; leverages modern LLMs creatively
- **Production-Ready Patterns**: Includes authentication, caching, error handling, input validation
- **Scalable Architecture**: Modular design allows easy addition of new AI features or habit types
- **User-Centric Features**: Each AI feature serves a specific user need (motivation, accountability, planning)

---

## 🔧 Getting Started (Optional)

```bash
# Backend
cd backend
npm install
# Add .env with MongoDB URI and Gemini API key
node server.js

# Frontend
cd frontend
npm install
npm run dev
```

---

## 📝 Summary

The **AI Habit Tracker** demonstrates full-stack development proficiency, modern AI integration skills, and thoughtful product design. It showcases the ability to build scalable backend systems, implement complex feature logic, and integrate cutting-edge AI APIs to create meaningful user experiences.

**Best for Resume**: Highlight this as a showcase of full-stack capabilities + AI integration expertise + system design thinking.
