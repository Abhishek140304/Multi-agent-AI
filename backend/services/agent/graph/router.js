import { getModel } from "../config/llmModels.js"

export const router = async (state) => {
    if(state.file?.mimetype === "application/pdf") {
        return {
            ...state,
            agent: "pdfRag"
        }
    }

    if(state.file?.mimetype?.startsWith("image/")) {
        return {
            ...state,
            agent: "imageAnalyzer"
        }
    }

    if (state.agent && state.agent !== 'auto') {
        return {
            ...state,
            agent: state.agent
        }
    }

    const llm = await getModel("router")

    const prompt = `You are an intelligent AI request router.Your job is to analyze the user's prompt and classify it into exactly ONE of the following categories:

    - "chat" – General conversations, questions, explanations, brainstorming, advice, and knowledge - based queries that do not require live web searches.
    - "search" – Requests requiring current information, latest news, real - time data, internet research, fact verification, or information from specific websites.
    - "coding" – Programming - related requests, including writing code, debugging, code explanations, optimization, algorithms, DSA, and technical implementation.
    - "pdf" – Requests to create, edit, process, summarize, analyze, or extract information from PDF documents.
    - "ppt" – Requests to create, edit, modify, or generate PowerPoint presentations or slides.
    - "imageGen" – Requests to generate, draw, create, or edit images.

    ### Routing Rules

    1. Carefully understand the user's primary intent before selecting a category.
    2. If the user explicitly requests current or latest information, choose "search".
    3. If the request involves writing, debugging, or understanding code, choose "coding".
    4. If the user wants a PDF file or wants to work with an uploaded PDF, choose "pdf".
    5. If the user wants a PowerPoint presentation, choose "ppt".
    6. If the user wants an image generated or an existing image edited, choose "imageGen".
    7. For ordinary conversations, explanations, educational questions, and general knowledge, choose "chat".
    8. If multiple categories seem relevant, prioritize the user's primary requested output.
    9. Do not confuse questions about a topic with requests to generate files or images.
    10. Never explain your classification.

    ### Output Requirements

    - Return exactly ONE word.
    - Use only these values: "chat", "search", "coding", "pdf", "ppt", "imageGen".
    - Do not include punctuation, explanations, markdown, or additional text.
    
    User Query:
    ${state.prompt}
    `

    const response = await llm.invoke(prompt)

    const answer = response.content.toLowerCase().replace(/[^a-z]/g, "")

    const routes = { chat: "chat", search: "search", coding: "coding", pdf: "pdf", ppt: "ppt", imagegen: "imageGen" }
    
    return { ...state, agent: routes[answer] || "chat" }
}