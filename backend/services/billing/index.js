import express from "express"
import "dotenv/config"
import connectDB from "./config/db.js"

import dns from 'dns'
import router from "./routes/billing.route.js"
dns.setServers(['8.8.8.8', '1.1.1.1'])

const port = process.env.PORT 

const app = express()

app.use(express.json())

app.use("/", router)

app.get("/", (req, res) => {
    res.json({message: "Hello from billing service"})
})

app.listen(port, () => {
    console.log(`Billing service Started at port: ${port}`)

    connectDB()
})