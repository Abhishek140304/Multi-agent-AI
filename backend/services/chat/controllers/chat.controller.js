import Conversation from "../models/conversation.model.js"
import Message from "../models/message.model.js"
import { signS3Links } from "../../../shared/s3/s3.js"

const uid = (req) => req.headers["x-user-id"]

const owns = async (id, userId) => Boolean(userId && await Conversation.exists({ _id: id, userId }))

const handle = (fn) => async (req, res) => {
    try { await fn(req, res) }
    catch (error) { res.status(500).json({ message: error.message }) }
}

const notFound = (res) => res.status(404).json({ message: "conversation not found" })

export const createConversation = handle(async (req, res) => {
    if (!uid(req)) return res.status(401).json({ message: "unauthorized" })
    res.json(await Conversation.create({ userId: uid(req) }))
})

export const getConversations = handle(async (req, res) => {
    if (!uid(req)) return res.status(401).json({ message: "unauthorized" })
    res.json(await Conversation.find({ userId: uid(req) }).sort({ updatedAt: -1 }))
})

export const updateConversation = handle(async (req, res) => {
    const { id, title } = req.body
    if (!await owns(id, uid(req))) return notFound(res)
    res.json(await Conversation.findByIdAndUpdate(id, { title }, { returnDocument: "after" }))
})

export const saveMessage = handle(async (req, res) => {
    const { conversationId, role, content, images, artifacts, attachment } = req.body
    if (!await owns(conversationId, uid(req))) return notFound(res)
    const message = await Message.create({ conversationId, role, content, images, artifacts, attachment })
    await Conversation.findByIdAndUpdate(conversationId, { updatedAt: new Date() })
    res.json(message)
})

export const getMessages = handle(async (req, res) => {
    const { conversationId } = req.params
    const userId = uid(req)

    if (!await owns(conversationId, userId)) return notFound(res)

    const messages = await Message.find({ conversationId }).sort({ createdAt: 1 }).lean()

    if (req.query.raw === "true") return res.json(messages)

    res.json(await Promise.all(messages.map(async (msg) => {
        if (msg.role !== "assistant") return msg
        try {
            return { ...msg, content: await signS3Links(msg.content, userId) }
        }
        catch (error) {
            console.error(`signS3Links failed for message ${msg._id}:`, error)
            return msg
        }
    })))
})