import api from "../../utils/axios"

const sendMessage = async ({ prompt, conversationId, agent, file }) => {
    try {
        const formData = new FormData()
        formData.append("prompt", prompt)
        formData.append("conversationId", conversationId)
        formData.append("agent", agent)
        if (file) formData.append("file", file)

        const { data } = await api.post("/api/agent/chat", formData)
        return data
    }
    catch (error) {
        console.log(error)
        return {
            error: error.response?.data?.message || "Something went wrong. Please try again",
            status: error.response?.status ?? null
        }
    }
}

export default sendMessage