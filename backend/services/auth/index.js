import express from "express"
import "dotenv/config"
import connectDB from "./config/db.js"
import route from "./routes/auth.route.js"
import cookieParser from "cookie-parser"

const port = process.env.PORT 

const app = express()

app.use(express.json())
app.use(cookieParser())
app.use("/" ,route)

app.get("/", (req, res) => {
    res.json({message: "Hello from auth service"})
})

app.listen(port, () => {
    console.log(`Auth service Started at port: ${port}`)

    connectDB()
})