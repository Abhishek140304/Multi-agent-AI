import Conversation from "../models/conversation.model.js"
import Message from "../models/message.model.js"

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
    const { conversationId, role, content, images, artifacts } = req.body
    if (!await owns(conversationId, uid(req))) return notFound(res)
    const message = await Message.create({ conversationId, role, content, images, artifacts })
    await Conversation.findByIdAndUpdate(conversationId, { updatedAt: new Date() })
    res.json(message)
})

export const getMessages = handle(async (req, res) => {
    const { conversationId } = req.params
    if (!await owns(conversationId, uid(req))) return notFound(res)
    res.json(await Message.find({ conversationId }).sort({ createdAt: 1 }))
})