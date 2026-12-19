import fs from 'fs'
import axios from "axios"
import { graph } from "../graph/graph.js"
import { addMessage } from "../config/memory.js"
import { getMessages } from "../utils/getMessages.js"
import { signS3Links } from "../../../shared/s3/s3.js"

export const agent = async (req, res) => {
    const file = req.file
    try {
        const userId = req.headers["x-user-id"]
        const { prompt, conversationId, agent } = req.body

        if (!await getMessages(conversationId, userId)) {
            return res.status(404).json({ message: "conversation not found" })
        }

        const result = await graph.invoke({
            prompt,
            conversationId,
            agent,
            userId,
            file
        })

        const response = result.aiResponse

        await addMessage(conversationId, userId, "user", prompt)
        await addMessage(conversationId, userId, "assistant", response)

        await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
            conversationId,
            role: "user",
            content: prompt,
            attachment: file ? { name: file.originalname, type: file.mimetype } : undefined
        }, { headers: { "x-user-id": userId } })

        await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
            conversationId,
            role: "assistant",
            content: response,
            images: result?.images,
            artifacts: result?.artifacts
        }, { headers: { "x-user-id": userId } })

        return res.status(200).json({
            answer: await signS3Links(response, userId),
            images: result?.images,
            artifacts: result?.artifacts
        })
    }
    catch (error) {
        console.error("agent error:", error?.response?.data || error)
        return res.status(500).json({ message: `agent error ${error.message}` })
    }
    finally {
        if (file?.path) fs.promises.unlink(file.path).catch(() => {})
    }
}