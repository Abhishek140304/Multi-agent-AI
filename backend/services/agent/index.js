import express from "express"
import "dotenv/config"
import connectDB from "./config/db.js"
import router from "./routes/agent.route.js"

import dns from 'dns'
dns.setServers(['8.8.8.8', '1.1.1.1'])


const port = process.env.PORT

const app = express()

app.use(express.json())

app.use("/", router)
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "File too large. Max size is 10MB." })
    }
    console.error(err)
    res.status(err.status || 500).json({ message: err.message })
})

app.listen(port, () => {
    console.log(`Agent service Started at port: ${port}`)

    connectDB()
})