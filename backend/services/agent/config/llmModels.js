import { ChatGroq } from "@langchain/groq"
import { ChatGoogleGenerativeAI } from "@langchain/google-genai"

const groq = new ChatGroq({
    model: "openai/gpt-oss-120b",
})

const gemini = new ChatGoogleGenerativeAI({
    model: "gemini-3.6-flash",
    apiKey: process.env.GEMINI_API_KEY,
    maxRetries: 1
})

export const getModel = async (agent) => {
    switch (agent) {
        case "chat":
            return groq
        case "search":
            return groq 
        case "coding":
            return groq
        case "pdf":
            return groq
        case "ppt":
            return groq
        case "imageGen":
            return groq
        case "imageAnalyzer":
            return gemini
        default:
            return groq
    }
}