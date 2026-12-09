import { configureStore } from '@reduxjs/toolkit'
import userReducer from './userSlice'
import conversationReducer from './conversationSlice'
import MessageReducer from './messageSlice'

export const store = configureStore({
  reducer: {
    user: userReducer,
    conversation: conversationReducer,
    message: MessageReducer 
  },
})