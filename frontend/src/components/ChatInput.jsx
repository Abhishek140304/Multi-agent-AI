import React, { useState, useRef, useEffect, useMemo } from 'react'
import { Code2, FileText, FileTextIcon, Globe, ImageIcon, MessageSquare, Mic, MicOff, Paperclip, Presentation, Send, X, Zap } from 'lucide-react'
import sendMessage from '../features/sendMessage'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { addMessage, setArtifacts, setConversationLoading, setMessages } from '../redux/messageSlice'
import { createConversation } from '../features/createConversation'
import { addConversation, setConvTitle, setSelectedConversation } from '../redux/conversationSlice'
import { updateConversation } from '../features/updateConversation'
import getCurrentUser from '../features/getCurrentUser'
import { setUserdata } from '../redux/userSlice'

const MAX_FILE_SIZE = 10 * 1024 * 1024

function ChatInput() {
    const [value, setValue] = useState("")
    const [selectedAgent, setSelectedAgent] = useState("auto")
    const [selectedFile, setSelectedFile] = useState(null)
    const [fileError, setFileError] = useState("")
    const [listening, setListening] = useState(false)
    const fileRef = useRef(null)
    const recognitionRef = useRef(null)
    const baseTextRef = useRef("")
    const finalRef = useRef("")


    const { selectedConversation } = useSelector(state => state.conversation)
    const { loadingIds } = useSelector(state => state.message)
    const isLoading = Boolean(selectedConversation && loadingIds[selectedConversation._id])

    const dispatch = useDispatch()
    const store = useStore()

    const previewUrl = useMemo(
        () => selectedFile?.type.startsWith("image/") ? URL.createObjectURL(selectedFile) : null,
        [selectedFile]
    )

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!SpeechRecognition) return

        const recognition = new SpeechRecognition()
        recognition.lang = "en-US"
        recognition.interimResults = true
        recognition.continuous = true

        recognition.onresult = (event) => {
            let interim = ""

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const t = event.results[i][0].transcript
                if (event.results[i].isFinal) finalRef.current += t
                else interim += t
            }

            const base = baseTextRef.current
            const sep = base && !/\s$/.test(base) ? " " : ""
            setValue(base + sep + (finalRef.current + interim).trimStart())
        }

        recognition.onerror = (event) => {
            if (event.error === "not-allowed" || event.error === "service-not-allowed") {
                alert("Microphone permission denied")
            } else if (event.error !== "no-speech" && event.error !== "aborted") {
                console.error("Speech recognition error:", event.error)
            }
            setListening(false)
        }

        recognition.onend = () => setListening(false)

        recognitionRef.current = recognition

        return () => recognition.abort()
    }, [])

    const toggleMic = () => {
        const recognition = recognitionRef.current
        if (!recognition) {
            alert("Speech recognition not supported in this browser")
            return
        }

        if (listening) {
            recognition.stop()
        } else {
            baseTextRef.current = value
            finalRef.current = ""
            try {
                recognition.start()
                setListening(true)
            } catch (error) {
                console.error(error)
            }
        }
    }

    useEffect(() => () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl)
    }, [previewUrl])

    const clearFile = () => {
        setSelectedFile(null)
        if (fileRef.current) fileRef.current.value = ""
    }

    const handleFileChange = (e) => {
        const file = e.target.files[0]
        e.target.value = ""
        if (!file) return

        if (file.type !== "application/pdf" && !file.type.startsWith("image/")) {
            return setFileError("Only PDF and image files are allowed")
        }
        if (file.size > MAX_FILE_SIZE) {
            return setFileError("File is too large (max 10MB)")
        }
        setFileError("")
        setSelectedFile(file)
    }

    const canSend = (value.trim() || selectedFile) && !isLoading

    const handleSendMessage = async () => {
        const file = selectedFile
        const text = value.trim() || (file
            ? (file.type === "application/pdf" ? "Summarize this document" : "Describe this image")
            : "")
        if (!text || isLoading) return

        recognitionRef.current?.abort()
        setListening(false)
        finalRef.current = ""
        baseTextRef.current = ""

        let loadingId = null

        try {
            let conversation = selectedConversation

            if (!conversation) {
                conversation = await createConversation()

                if (!conversation) return

                dispatch(setMessages([]))
                dispatch(setSelectedConversation(conversation))
                dispatch(addConversation(conversation))
            }

            loadingId = conversation._id
            dispatch(setConversationLoading({ id: loadingId, loading: true }))

            if (conversation.title === "New Chat") {
                const title = (value.trim() || file?.name || text).slice(0, 40)

                await updateConversation({ id: conversation._id, title })

                dispatch(setConvTitle({ conversationId: conversation._id, title }))
            }


            dispatch(addMessage({
                role: "user",
                content: text,
                attachment: file ? { name: file.name, type: file.type } : null
            }))
            setValue("")
            clearFile()

            const data = await sendMessage({
                prompt: text,
                conversationId: conversation._id,
                agent: selectedAgent,
                file
            })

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
            if (loadingId) dispatch(setConversationLoading({ id: loadingId, loading: false }))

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
                                key={agent.id}
                                onClick={() => setSelectedAgent(agent.id)}
                                className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border transition-all cursor-pointer ${isActive ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-transparent shadow-[0_1px_8px_rgba(99,102,241,0.35)]" : "bg-white/[0.03] text-slate-400 border-white/[0.06] hover:bg-white/[0.07]"}`}>
                                <Icon size={14} className={isActive ? "text-white" : "text-slate-500"} />

                                {agent.label}
                            </div>
                        )
                    })}
                </div>

                {(selectedFile || fileError) && (
                    <div className='my-3'>
                        {fileError && <p className='text-xs text-red-400 mb-2'>{fileError}</p>}
                        {selectedFile && (
                            <div className='inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2'>
                                {previewUrl
                                    ? <img src={previewUrl} className='h-10 w-10 rounded-xl object-cover' />
                                    : <FileTextIcon size={16} className='text-red-400' />}

                                <div>
                                    <p className='text-xs text-white max-w-[200px] truncate'>{selectedFile.name}</p>
                                    <p className='text-[10px] text-slate-500'>{Math.ceil(selectedFile.size / 1024)} KB</p>
                                </div>

                                <button onClick={clearFile} className='ml-2'>
                                    <X size={14} className='text-slate-500 hover:text-white' />
                                </button>
                            </div>
                        )}
                    </div>
                )}

                <textarea
                    placeholder='Ask Anything...'
                    onChange={(e) => {
                        setValue(e.target.value)
                        if (listening) {
                            baseTextRef.current = e.target.value
                            finalRef.current = ""
                        }
                    }}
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

                        <input type='file' accept='.pdf,image/*' hidden ref={fileRef} onChange={handleFileChange} />
                        <button className='flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition-all duration-150 bg-transparent cursor-pointer' onClick={() => fileRef.current.click()}>
                            <Paperclip size={16} />
                        </button>
                        <button
                            onClick={toggleMic}
                            className={`cursor-pointer flex items-center justify-center w-8 h-8 rounded-lg transition-all ${listening
                                ? "bg-red-500/20 text-red-400 animate-pulse"
                                : "text-slate-600 hover:text-slate-400"
                                }`}
                        >
                            {listening ? <MicOff size={16} /> : <Mic size={16} />}
                        </button>
                    </div>

                    <button onClick={handleSendMessage} disabled={!canSend} className={`flex items-center justify-center w-8 h-8 rounded-lg border-none cursor-pointer transition-all duration-150 ${canSend ? "bg-linear-to-br from-indigo-500 to-violet-700 hover:opacity-90 text-white" : "bg-white/[0.05] text-slate-600 cursor-not-allowed"}`}>
                        <Send size={15} />
                    </button>

                </div>

            </div>

        </div>
    )
}

export default ChatInput