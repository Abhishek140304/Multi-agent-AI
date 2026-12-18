import api from "../../utils/axios"

const sendMessage = async (payload) => {
    try {
        const {data} = await api.post("/api/agent/chat", payload)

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