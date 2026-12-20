<div align="center">

# 🤖 MultiAI

### One chat. Many specialised AI agents.

*Chat, search the live web, write code, generate images, create PDFs and PowerPoints, and talk to your own documents, all from a single interface.*

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-Visit-6366f1?style=for-the-badge)](https://your-live-demo-link.com)
[![Frontend](https://img.shields.io/badge/Frontend-React_19-61dafb?style=for-the-badge&logo=react&logoColor=white)](#-tech-stack)
[![Backend](https://img.shields.io/badge/Backend-Node.js_+_Express-3c873a?style=for-the-badge&logo=node.js&logoColor=white)](#-tech-stack)
[![Database](https://img.shields.io/badge/Database-MongoDB-47a248?style=for-the-badge&logo=mongodb&logoColor=white)](#-tech-stack)
[![Orchestration](https://img.shields.io/badge/Agents-LangGraph-8b5cf6?style=for-the-badge)](#-how-it-works)

</div>

---

## 📑 Table of Contents

- [🎯 Objective](#-objective)
- [🌐 Live Demo](#-live-demo)
- [✨ Features](#-features)
- [🧠 Agents and Functionalities](#-agents-and-functionalities)
- [🔄 Workflow](#-workflow)
- [🏗️ System Architecture](#️-system-architecture)
- [🛠️ Tech Stack](#️-tech-stack)
- [📂 Project Structure](#-project-structure)
- [⚙️ Installation and Setup](#️-installation-and-setup)
- [🔐 Environment Variables](#-environment-variables)
- [▶️ Running the Project](#️-running-the-project)
- [🔌 API Reference](#-api-reference)
- [💳 Credits and Plans](#-credits-and-plans)
- [🧯 Troubleshooting](#-troubleshooting)
- [🗺️ Roadmap](#️-roadmap)
- [🤝 Contributing](#-contributing)
- [👨‍💻 Author](#-author)

---

## 🎯 Objective

Most AI tools do one thing well and force you to jump between apps for everything else. **MultiAI** brings the most useful AI capabilities into **one conversational workspace**.

You describe what you need in plain language. MultiAI decides which specialised agent should handle it (or you pick one yourself), runs it, and returns the result as text, code, an image, a PDF or a slide deck.

**Goals of the project**

- 🧩 Show how a multi-agent system can be built with **LangGraph** and a clean routing layer
- 🏗️ Demonstrate a production-style **microservice architecture** behind a single API gateway
- 📄 Give users a **RAG pipeline** to ask questions about their own PDFs
- 💰 Provide a complete **credit-based billing flow** with real payments

---

## 🌐 Live Demo

| | Link |
|---|---|
| 🚀 **Live App** | [https://your-live-demo-link.com](https://your-live-demo-link.com) |

---

## ✨ Features

- 🔀 **Smart auto-routing**: an LLM classifies each prompt and sends it to the right agent
- 🎛️ **Manual agent selection**: pick Chat, Coding, PDF, PPT, Image or Search directly
- 📎 **File upload**: attach a **PDF** or an **image** and ask questions about it
- 🌍 **Live web search** with Tavily for current information
- 💻 **Code artifacts**: generated projects open in a side panel with a **Monaco editor** and a **live HTML preview**
- 🖼️ **AI image generation** stored securely in S3
- 📄 **PDF and PowerPoint generation** delivered as downloadable files
- 🧠 **PDF question answering (RAG)** using embeddings and a vector database
- 👁️ **Image understanding** with a vision model
- 🗂️ **Conversation history**: multiple chats, auto-titles, and persistent messages
- 🔐 **Google sign-in** with Firebase and Redis-backed sessions
- 💳 **Credit system** with plans and **Razorpay** payments
- ♻️ **Automatic credit refunds** when an agent fails
- 🔒 **Signed S3 links** so generated files stay private
- ⏳ **Per-chat loading state**, so a slow reply in one chat never affects another
- 🌙 **Modern dark UI** with smooth animations and Markdown rendering with syntax highlighting

---

## 🧠 Agents and Functionalities

| Agent | What it does | Model / Tool | Credits |
|---|:---|---|:---:|
| **Chat** | General conversation, explanations, brainstorming, advice | Groq `gpt-oss-120b` | 1 |
| **Search** | Fetches current information from the web, then summarises it through Chat | Tavily + Groq | 5 |
| **Coding** | Writes, debugs and explains code, and returns full projects as artifacts | Groq | 10 |
| **PDF** | Creates a formatted PDF from your request | PDFKit + S3 | 10 |
| **PPT**  | Creates a PowerPoint presentation | PptxGenJS + S3 | 10 |
| **Image Generation** | Turns your idea into a detailed prompt, then generates and stores the image | Pollinations + S3 | 10 |
| **PDF Q&A (RAG)** | Reads an uploaded PDF and answers questions from its content only | `pdf-parse` + Gemini embeddings + Qdrant | 10 |
| **Image Analyzer** | Describes and analyses an uploaded image | Gemini vision | 10 |

> 💡 When you attach a file, the router automatically picks **PDF Q&A** for PDFs and **Image Analyzer** for images, whichever agent is selected.

### 🧭 What you can do

1. Sign in with Google
2. Start a new chat or continue an old one
3. Type a prompt, or attach a PDF or image (up to 10 MB)
4. Leave it on **Auto**, or choose a specific agent
5. Read the answer, open code in the artifact panel, or download generated files
6. Track and top up your credits from the billing drawer

---

## 🔄 Workflow

### 1️⃣ End-to-end request flow

```mermaid
sequenceDiagram
    autonumber
    participant U as 👤 User
    participant F as ⚛️ React Frontend
    participant G as 🚪 API Gateway :8000
    participant A as 🧠 Agent Service :8003
    participant AU as 🔐 Auth Service :8001
    participant C as 💬 Chat Service :8002
    participant L as 🤖 LLM / Tools

    U->>F: Type prompt (+ optional PDF or image)
    F->>G: POST /api/agent/chat (multipart form)
    G->>G: Verify session cookie (Redis)
    G->>A: Forward request with x-user-id
    A->>C: Save the user message
    A->>A: LangGraph router picks an agent
    A->>AU: Deduct credits
    A->>L: Run the agent (LLM, search, RAG, vision...)
    L-->>A: Result
    alt Agent fails
        A->>AU: Refund credits
    end
    A->>C: Save the assistant message
    A-->>F: Answer, images and artifacts
    F-->>U: Render the response
```

### 2️⃣ Agent routing graph

```mermaid
flowchart TD
    S([▶ Start]) --> R{🧭 Router}
    R -->|file is PDF| RAG[🧠 PDF Q&A]
    R -->|file is image| IMG[👁️ Image Analyzer]
    R -->|manual choice or LLM classify| CH[💬 Chat]
    R --> SE[🔎 Search]
    R --> CO[👨‍💻 Coding]
    R --> PD[📄 PDF]
    R --> PP[📊 PPT]
    R --> IG[🎨 Image Gen]
    SE --> CH
    CH --> E([⏹ End])
    CO --> E
    PD --> E
    PP --> E
    IG --> E
    RAG --> E
    IMG --> E
```

### 3️⃣ PDF Q&A (RAG) pipeline

```mermaid
flowchart LR
    A[📎 Upload PDF] --> B[📖 Extract text]
    B --> C[✂️ Split into chunks]
    C --> D[🔢 Create embeddings]
    D --> E[(🗄️ Qdrant temp collection)]
    F[❓ User question] --> G[🔍 Similarity search]
    E --> G
    G --> H[🤖 LLM answers from context only]
    H --> I[💬 Response]
    I --> J[🧹 Delete collection and temp file]
```

### 4️⃣ Payment flow

```mermaid
flowchart LR
    A[Choose plan] --> B[Create Razorpay order]
    B --> C[Pay in Razorpay checkout]
    C --> D[Verify signature]
    D --> E[Add credits to user]
    E --> F[✅ Updated balance in UI]
```

---

## 🏗️ System Architecture

MultiAI is split into small services behind one gateway.

```
                         ┌──────────────────────┐
                         │   ⚛️  React (Vite)    │
                         │    localhost:5173     │
                         └──────────┬───────────┘
                                    │  HTTP + cookies
                         ┌──────────▼───────────┐
                         │  🚪 API Gateway :8000 │  ← session check (Redis)
                         └──┬─────┬─────┬─────┬──┘
              ┌─────────────┘     │     │     └──────────────┐
      ┌───────▼──────┐   ┌────────▼───┐ │   ┌────────────────▼──┐
      │ 🔐 Auth :8001 │   │ 💬 Chat    │ │   │ 💳 Billing :8004   │
      │ login, credits│   │ :8002      │ │   │ Razorpay           │
      └───────────────┘   └────────────┘ │   └────────────────────┘
                                 ┌───────▼────────┐
                                 │ 🧠 Agent :8003  │
                                 │ LangGraph       │
                                 └──┬───┬───┬───┬──┘
                           Groq ◄───┘   │   │   └──► Tavily
                           Gemini ◄─────┘   └──────► Qdrant
                                        S3 (files and images)
```

| Service | Port | Responsibility |
|---|:---:|---|
| 🚪 **Gateway** | 8000 | Single entry point, CORS, session auth, request proxying |
| 🔐 **Auth** | 8001 | Google login, sessions, credit deduction and refunds |
| 💬 **Chat** | 8002 | Conversations, messages, signed S3 links |
| 🧠 **Agent** | 8003 | LangGraph router and all AI agents, file uploads |
| 💳 **Billing** | 8004 | Razorpay orders and payment verification |

---

## 🛠️ Tech Stack

**Frontend**

![React](https://img.shields.io/badge/React_19-20232a?style=flat&logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-646cff?style=flat&logo=vite&logoColor=white)
![Redux](https://img.shields.io/badge/Redux_Toolkit-764abc?style=flat&logo=redux&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS_4-38bdf8?style=flat&logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase_Auth-ffca28?style=flat&logo=firebase&logoColor=black)

Axios, Motion (animations), Monaco Editor, React Markdown, remark-gfm, React Syntax Highlighter, Lucide and React Icons

**Backend**

![Node](https://img.shields.io/badge/Node.js-3c873a?style=flat&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47a248?style=flat&logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-dc382d?style=flat&logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ed?style=flat&logo=docker&logoColor=white)

Mongoose, Multer, express-http-proxy, Morgan, cookie-parser

**AI and Tools**

LangChain and **LangGraph**, Groq (`gpt-oss-120b`), Google Gemini (chat vision and embeddings), Tavily Search, Qdrant vector DB, `pdf-parse`, PDFKit, PptxGenJS

**Cloud and Payments**

AWS S3 with presigned URLs, Razorpay

---

## 📂 Project Structure

```
multi_ai/
├── 📁 frontend/                     # React + Vite client
│   ├── src/
│   │   ├── components/              # ChatInput, ChatArea, MessageList, Artifact, BillingDrawer...
│   │   ├── features/                # API calls (sendMessage, getMessages...)
│   │   ├── redux/                   # Slices for user, conversation and messages
│   │   └── pages/                   # Home (login) page
│   └── utils/                       # axios instance, firebase config
│
└── 📁 backend/
    ├── docker-compose.yml           # Redis
    ├── 📁 gateway/                  # API gateway (port 8000)
    ├── 📁 shared/                   # Redis and S3 helpers used by services
    └── 📁 services/
        ├── auth/                    # Login, sessions, credits (8001)
        ├── chat/                    # Conversations and messages (8002)
        ├── agent/                   # LangGraph agents (8003)
        │   ├── agents/              # chat, search, coding, pdf, ppt, imageGen, pdfRag, imageAnalyzer
        │   ├── graph/               # state, router, graph
        │   └── config/              # models, embeddings, vector DB, multer
        └── billing/                 # Razorpay payments (8004)
```

---

## ⚙️ Installation and Setup

### ✅ Prerequisites

| Requirement | Notes |
|---|---|
| 🟢 **Node.js** | v20 or newer recommended |
| 🍃 **MongoDB** | Local or [MongoDB Atlas](https://www.mongodb.com/atlas) |
| 🐳 **Docker** | Used to run Redis (or install Redis yourself) |
| 🔥 **Firebase project** | Enable **Google** sign-in |
| 🧠 **Groq API key** | [console.groq.com](https://console.groq.com) |
| ✨ **Google AI API key** | [aistudio.google.com](https://aistudio.google.com) |
| 🔎 **Tavily API key** | [tavily.com](https://tavily.com) |
| 🗄️ **Qdrant** | [Qdrant Cloud](https://cloud.qdrant.io) free cluster or local Docker |
| ☁️ **AWS S3 bucket** | With an IAM user that can read and write it |
| 💳 **Razorpay account** | Test mode keys are enough |

### 1️⃣ Clone the repository

```bash
git clone https://github.com/Abhishek140304/Multi-agent-AI
cd multi_ai
```

### 2️⃣ Install dependencies

Each service has its own `package.json`. Install them all:

```bash
# Frontend
cd frontend && npm install && cd ..

# Backend shared dependencies
cd backend && npm install && cd ..

# Gateway and services
cd backend/gateway && npm install && cd ../..
cd backend/services/auth && npm install && cd ../../..
cd backend/services/chat && npm install && cd ../../..
cd backend/services/agent && npm install && cd ../../..
cd backend/services/billing && npm install && cd ../../..
```

### 3️⃣ Create the `.env` files

Every folder has a `.env.example`. Copy it to `.env` and fill in the values (see [Environment Variables](#-environment-variables)):

```bash
cp frontend/.env.example frontend/.env
cp backend/gateway/.env.example backend/gateway/.env
cp backend/services/auth/.env.example backend/services/auth/.env
cp backend/services/chat/.env.example backend/services/chat/.env
cp backend/services/agent/.env.example backend/services/agent/.env
cp backend/services/billing/.env.example backend/services/billing/.env
```

> 🪟 On Windows (Command Prompt) use `copy` instead of `cp`.

### 4️⃣ Start Redis

```bash
cd backend
docker compose up -d
```

---

## 🔐 Environment Variables

<details>
<summary><b>⚛️ frontend/.env</b></summary>

```env
VITE_FIREBASE_API_KEY=your_firebase_web_api_key
VITE_SERVER_URL="http://localhost:8000"
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```
</details>

<details>
<summary><b>🚪 backend/gateway/.env</b></summary>

```env
PORT=8000
AUTH_SERVICE="http://localhost:8001"
CHAT_SERVICE="http://localhost:8002"
AGENT_SERVICE="http://localhost:8003"
BILLING_SERVICE="http://localhost:8004"
FRONTEND_URL="http://localhost:5173"
REDIS_URL="redis://localhost:6379"
```
</details>

<details>
<summary><b>🔐 backend/services/auth/.env</b></summary>

```env
PORT=8001
MONGODB_URL=your_mongodb_connection_string
REDIS_URL="redis://localhost:6379"
```
</details>

<details>
<summary><b>💬 backend/services/chat/.env</b></summary>

```env
PORT=8002
MONGODB_URL=your_mongodb_connection_string
AWS_REGION=your_region
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_KEY=your_secret
AWS_BUCKET_NAME=your_bucket
```
</details>

<details>
<summary><b>🧠 backend/services/agent/.env</b></summary>

```env
PORT=8003
MONGODB_URL=your_mongodb_connection_string
GROQ_API_KEY=your_groq_key
GOOGLE_API_KEY=your_google_ai_key
TAVILY_API_KEY=your_tavily_key
CHAT_SERVICE="http://localhost:8002"
AUTH_SERVICE="http://localhost:8001"
REDIS_URL="redis://localhost:6379"
AWS_REGION=your_region
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_KEY=your_secret
AWS_BUCKET_NAME=your_bucket
QDRANT_URL=your_qdrant_url
QDRANT_API_KEY=your_qdrant_key
```
</details>

<details>
<summary><b>💳 backend/services/billing/.env</b></summary>

```env
PORT=8004
MONGODB_URL=your_mongodb_connection_string
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_secret
AUTH_SERVICE="http://localhost:8001"
```
</details>


---

## ▶️ Running the Project

Open **six terminals** (Redis is already running from step 4):

| # | Folder | Command | Port |
|:-:|---|---|:-:|
| 1 | `backend/services/auth` | `npm run dev` | 8001 |
| 2 | `backend/services/chat` | `npm run dev` | 8002 |
| 3 | `backend/services/agent` | `npm run dev` | 8003 |
| 4 | `backend/services/billing` | `npm run dev` | 8004 |
| 5 | `backend/gateway` | `npm run dev` | 8000 |
| 6 | `frontend` | `npm run dev` | 5173 |

Then open **http://localhost:5173** 🎉

**Quick health check**

```bash
curl http://localhost:8000/
# {"message":"Hello from gateway"}
```

### 🏭 Production build (frontend)

```bash
cd frontend
npm run build
npm run preview
```

---

## 🔌 API Reference

All requests go through the gateway at `http://localhost:8000`. Routes other than `/api/auth` require a valid session cookie.

| Method | Endpoint | Description |
|:-:|---|---|
| `POST` | `/api/auth/login` | Sign in with a Google token |
| `GET` | `/api/auth/logout` | End the session |
| `GET` | `/api/me` | Get the current user and credits |
| `GET` | `/api/chat/create-conversation` | Start a new conversation |
| `GET` | `/api/chat/get-conversations` | List all conversations |
| `POST` | `/api/chat/update-conversation` | Rename a conversation |
| `GET` | `/api/chat/get-messages/:conversationId` | Load a conversation's messages |
| `POST` | `/api/agent/chat` | Send a prompt, optionally with a file (`multipart/form-data`) |
| `POST` | `/api/billing/create` | Create a Razorpay order for a plan |
| `POST` | `/api/billing/verify` | Verify a payment and add credits |

**`POST /api/agent/chat` fields**

| Field | Type | Description |
|---|---|---|
| `prompt` | text | The user message |
| `conversationId` | text | Target conversation |
| `agent` | text | `auto`, `chat`, `search`, `coding`, `pdf`, `ppt` or `imageGen` |
| `file` | file | Optional PDF or image, up to 10 MB |

---

## 💳 Credits and Plans

Every agent call costs credits. If an agent fails, the credits are **refunded automatically**.

| Plan | Price | Credits | Validity |
|---|:-:|:-:|:-:|
| 🆓 Free | ₹0 | 100 | 30 days |
| 🚀 Starter | ₹199 | 500 | 30 days |
| 💎 Pro | ₹499 | 1000 | 30 days |

---

<div align="center">

⭐ **If you found this project useful, please give it a star!** ⭐

Made with ❤️ using React, Node.js and LangGraph

</div>