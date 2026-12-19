import React from 'react'
import { useSelector } from 'react-redux'
import MessageBubble from './MessageBubble'
import LoadingAnimation from './LoadingAnimation'

function MessageList() {
    const { selectedConversation } = useSelector(state => state.conversation)
    const { messages, loadingIds } = useSelector(state => state.message)
    const isLoading = Boolean(selectedConversation && loadingIds[selectedConversation._id])

    return (
        <div className='flex-1 overflow-y-auto px-6 py-6 space-y-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>

            {messages.length === 0 || !selectedConversation
                ?
                (<div className='h-full flex flex-col items-center justify-center gap-4 text-center'>

                    <div className='flex flex-col gap-1.5'>

                        <h1 className='text-[20px] font-semibold text-slate-200 tracking-tight'>MultiAI</h1>
                        <p className='text-[15px] font-semibold text-slate-400 tracking-tight'>How can I help you?</p>
                        <p className='text-[13px] text-slate-600 max-w-[260px] leading-relaxed'>Ask me anything - code, ideas, explanation, or just a quick question</p>

                    </div>

                </div>)
                :
                <div className='space-y-5'>
                    {messages.map((msg, i) => (
                        <div key={msg._id || i}>
                            <MessageBubble role={msg?.role} content={msg?.content} images={msg?.images || []} attachment={msg?.attachment} />
                        </div>
                    ))}

                    {isLoading && <LoadingAnimation />}
                </div>
            }

        </div>
    )
}

export default MessageList