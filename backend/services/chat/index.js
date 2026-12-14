import express from "express"
import dotenv from "dotenv"
import connectDB from "./config/db.js"
import router from "./routes/chat.route.js"
import "dotenv/config"

import dns from 'dns'
dns.setServers(['8.8.8.8', '1.1.1.1'])

const port = process.env.PORT 

const app = express()

app.use(express.json())

app.use("/", router)

app.get("/", (req, res) => {
    res.json({message: "Hello from chat service"})
})

app.listen(port, () => {
    console.log(`Chat service Started at port: ${port}`)

    connectDB()
})