import { getModel } from "../config/llmModels.js"
import { deductCredits } from "../utils/deductCredits.js"
import { refundCredits } from '../utils/refundCredits.js'

export const codingAgent = async (state) => {
    let charged = false
    try {
        await deductCredits(state.userId, "coding")
        charged = true
        const intentLlm = await getModel("intent")
        const llm = await getModel("coding")

        const intentRes = await intentLlm.invoke(`
        You are an intent classifier.

        Return only one of these values, with no dash, punctuation or explanation:

        CODE_GENERATION - write, create or build new code (e.g. "write code for sum of two numbers")
        CODE_REVIEW - review the user's existing code
        CODE_EXPLANATION - explain code or a concept
        DEBUGGING - fix an error
        OPTIMIZATION - improve existing code
        CONVERSION - convert code to another language
        DOCUMENTATION - document code

        User Request: ${state.prompt}
    `)

        const intent = intentRes.text.trim().toUpperCase()

        if (intent === "CODE_GENERATION") {
            const prompt = `
            You are MultiAgent coding agent.

            Generate the requested project.

            Default stack:
            - HTML
            - CSS
            - JavaScript

            Use React / next.js only if explicitly requested

            IMAGES

            Always use real unsplash images. Never use placeholders

            Return only valid json.

            Schema:

            {
                "files": [
                    {
                        "name": "index.html",
                        "content": "..."
                    },
                    {
                        "name": "style.css",
                        "content": "..."
                    },
                    {
                        "name": "script.js",
                        "content": "..."
                    },
                ]
            }

            Rules:

            - Output must start with {
            - Output must end with }
            - No markdown
            - No explanation
            - No extra text
            - No \'\'\'
            - Never mention intent

            User Request: ${state.prompt}
        `

            const res = await llm.invoke(prompt)
            const data = JSON.parse(res.content)

            return {
                ...state,
                aiResponse: "Code Generated Successfully.",
                artifacts: [
                    {
                        id: Date.now(),
                        type: "Project",
                        title: state.prompt,
                        files: data.files || [],
                    }
                ]
            }
        }

        const res = await llm.invoke(`
        The user's request is:
        ${intent}

        Return markdown only.
        Never generate project files.
        Use heading like:
        - overview
        - explanation
        - problems
        - improvements

        User Request:
        ${state.prompt}
    `)

        const data = res.content
        return {
            ...state,
            aiResponse: data,
            artifacts: []
        }
    }

    catch(error) {
        if (charged) await refundCredits(state.userId, "coding")
        console.log(error)
    }
}