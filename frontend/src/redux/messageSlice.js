import { createSlice } from "@reduxjs/toolkit";

const messageSlice = createSlice({
    name: "message",
    initialState: {
        messages: [],
        artifacts: [],
        loadingIds: {}      // { [conversationId]: true } while that chat awaits a reply
    },
    reducers: {
        setMessages: (state, action) => {
            state.messages = action.payload
        },
        addMessage: (state, action) => {
            state.messages.push(action.payload)
        },
        setArtifacts: (state, action) => {
            state.artifacts = action.payload
        },
        setConversationLoading: (state, action) => {
            const { id, loading } = action.payload
            if (loading) state.loadingIds[id] = true
            else delete state.loadingIds[id]
        },
    }
})

export const { setMessages, addMessage, setArtifacts, setConversationLoading } = messageSlice.actions
export default messageSlice.reducer