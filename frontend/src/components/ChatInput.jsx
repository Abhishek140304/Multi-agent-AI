import React, { useState } from 'react'
import { Code2, FileText, Globe, ImageIcon, MessageSquare, Mic, Paperclip, Presentation, Send, Zap } from 'lucide-react'
import sendMessage from '../features/sendMessage'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { addMessage, setArtifacts, setIsLoading, setMessages } from '../redux/messageSlice'
import { createConversation } from '../features/createConversation'
import { addConversation, setConvTitle, setSelectedConversation } from '../redux/conversationSlice'
import { updateConversation } from '../features/updateConversation'
import getCurrentUser from '../features/getCurrentUser'
import { setUserdata } from '../redux/userSlice'

function ChatInput() {
    const [value, setValue] = useState("")
    const [selectedAgent, setSelectedAgent] = useState("auto")
    
    const { selectedConversation } = useSelector(state => state.conversation)
    const { isLoading } = useSelector(state => state.message)

    const dispatch = useDispatch()
    const store = useStore()

    const handleSendMessage = async () => {
        dispatch(setIsLoading(true))

        const text = value.trim()
        if (!text || isLoading) return

        try {
            let conversation = selectedConversation

            if (!conversation) {
                conversation = await createConversation()

                if (!conversation) return

                dispatch(setMessages([]))
                dispatch(setSelectedConversation(conversation))
                dispatch(addConversation(conversation))
            }

            if (conversation.title === "New Chat") {
                const title = text.slice(0, 40)

                await updateConversation({ id: conversation._id, title })

                dispatch(setConvTitle({ conversationId: conversation._id, title }))
            }

            dispatch(addMessage({ role: "user", content: text }))
            setValue("")

            const data = await sendMessage({ prompt: text, conversationId: conversation._id, agent: selectedAgent })

            // Only touch the UI if the user is still looking at the conversation they sent from
            if (store.getState().conversation.selectedConversation?._id === conversation._id) {
                dispatch(setArtifacts(data?.artifacts || []))

                dispatch(addMessage({
                    role: "assistant",
                    content: data?.answer || data?.error || "Something went wrong. Please try again",
                    images: data?.images || [],
                    artifacts: data?.artifacts || []
                }))
            }

        } finally {
            dispatch(setIsLoading(false))

            // Credits were deducted (or refunded) on the server, so pull the fresh balance
            const user = await getCurrentUser()
            if (user) dispatch(setUserdata(user))
        }
    }

    const agents = [
        {
            id: "auto",
            icon: Zap,
            label: "Auto"
        },
        {
            id: "chat",
            icon: MessageSquare,
            label: "Chat"
        },
        {
            id: "coding",
            icon: Code2,
            label: "Coding"
        },
        {
            id: "pdf",
            icon: FileText,
            label: "PDF"
        },
        {
            id: "ppt",
            icon: Presentation,
            label: "PPT"
        },
        {
            id: "imageGen",
            icon: ImageIcon,
            label: "Image"
        },
        {
            id: "search",
            icon: Globe,
            label: "Search"
        },
    ]

    return (
        <div className='w-full overflow-hidden px-3 md:px-5 py-4 border-t border-white/[0.06] bg-[#0d0f14]'>

            <div className='flex flex-col gap-2 bg-white/[0.03] border border-white/[0.07] rounded-2xl px-4 pt-3.5 pb-3'>

                <div className='flex w-[80%] gap-2 pr-2 flex-wrap'>
                    {agents.map((agent) => {
                        const isActive = selectedAgent === agent.id
                        const Icon = agent.icon

                        return (
                            <div
                                onClick={() => setSelectedAgent(agent.id)}
                                className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border transition-all cursor-pointer ${isActive ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-transparent shadow-[0_1px_8px_rgba(99,102,241,0.35)]" : "bg-white/[0.03] text-slate-400 border-white/[0.06] hover:bg-white/[0.07]"}`}>
                                <Icon size={14} className={isActive ? "text-white" : "text-slate-500"} />

                                {agent.label}
                            </div>
                        )
                    })}
                </div>

                <textarea
                    placeholder='Ask Anything...'
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault()
                            handleSendMessage()
                        }
                    }}
                    value={value}
                    className='w-full bg-transparent outline-none resize-none text-[14px] text-slate-200 placeholder:text-slate-600 leading-relaxed [scrollbar-width:none] [&::-webkit-scrollbar]:hidden disabled:opacity-50'
                    rows={2} />

                <div className='flex items-center justify-between'>
                    <div className='flex items-center gap-1'>
                        <button className='flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition-all duration-150 bg-transparent cursor-pointer'>
                            <Paperclip size={16} />
                        </button>
                        <button className='flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition-all duration-150 bg-transparent cursor-pointer'>
                            <Mic size={16} />
                        </button>
                    </div>

                    <button onClick={handleSendMessage} disabled={!value.trim() || isLoading} className={`flex items-center justify-center w-8 h-8 rounded-lg border-none cursor-pointer transition-all duration-150 ${value.trim() ? "bg-linear-to-br from-indigo-500 to-violet-700 hover:opacity-90 text-white" : "bg-white/[0.05] text-slate-600 cursor-not-allowed"}`}>
                        <Send size={15} />
                    </button>

                </div>

            </div>

        </div>
    )
}

export default ChatInput