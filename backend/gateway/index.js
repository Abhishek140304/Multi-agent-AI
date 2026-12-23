import express from "express"
import "dotenv/config"
import proxy from "express-http-proxy"
import cors from "cors"
import cookieParser from "cookie-parser"
import protect from "./middleware/auth.middleware.js"
import getCurrentUser from "./controllers/user.controller.js"
import { proxyWithHeader } from "./utils/proxyWithHeader.js"
import morgan from "morgan"

const port = process.env.PORT 

const app = express()

app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}))
app.use(cookieParser())
app.use(morgan("dev"))

app.use("/api/auth", proxy(process.env.AUTH_SERVICE))
app.use("/api/chat/save-message", (req, res) => res.sendStatus(403))
app.use("/api/chat", protect, proxyWithHeader(process.env.CHAT_SERVICE))
app.use("/api/agent", protect, proxyWithHeader(process.env.AGENT_SERVICE, {parseReqBody: false}))
app.use("/api/billing", protect, proxyWithHeader(process.env.BILLING_SERVICE))

app.get("/api/me", protect, getCurrentUser)
app.get("/", (req, res) => {
    res.json({message: "Hello from gateway"})
})

app.listen(port, (err) => {
    if (err) {
        console.error("Gateway failed to start:", err)
        process.exit(1)
    }
    console.log(`gateway Started at port: ${port}`)
})