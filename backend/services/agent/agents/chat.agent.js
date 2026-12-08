import { getModel } from '../config/llmModels.js'

export const chatAgent = async (params) => {
    const llm = await getModel("chat")

    const prompt = ""

    const response = await llm.invoke([
        {
            "role": "system",
            "content": prompt
        },
        {
            "role": "human",
            "content": state.prompt
        }
    ])

    return {
        ...state, 
        aiResponse: response.content
    }
}