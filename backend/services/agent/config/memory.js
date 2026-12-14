import redis from '../../../shared/redis/redis.js'
import { getMessages } from '../utils/getMessages.js'

const save = (id, messages) =>
    redis.set(`messages-${id}`, JSON.stringify(messages.slice(-20)), "EX", 24 * 60 * 60)

export const getMemory = async (conversationId, userId) => {
    const cached = await redis.get(`messages-${conversationId}`)
    if (cached) return JSON.parse(cached)

    const data = await getMessages(conversationId, userId)
    if (!data) return []

    const messages = data.slice(-20).map(({ role, content }) => ({ role, content }))

    await save(conversationId, messages)
    return messages
}

export const addMessage = async (conversationId, userId, role, content) => {
    const messages = await getMemory(conversationId, userId)
    
    messages.push({ role, content })
    await save(conversationId, messages)
}