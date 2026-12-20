import { getAuth } from "firebase-admin/auth"
import { app } from "../config/firebase.js"
import User from "../models/user.model.js"
import crypto from "crypto"
import mongoose from "mongoose"
import redis from "../../../shared/redis/redis.js"

const SESSION_TTL = 7 * 24 * 60 * 60

const COST = {
    chat: 1,
    search: 5,
    coding: 10,
    pdf: 10,
    ppt: 10,
    imageGen: 10
}

const costOf = (agent) => COST[agent] ?? 1

const toSession = (user) => ({
    userId: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    plan: user.plan,
    credits: user.credits,
    totalCredits: user.totalCredits,
    planExpiresAt: user.planExpiresAt
})

const syncSession = async (user) => {
    const sessionId = await redis.get(`user-session-${user._id}`)
    if (!sessionId) return

    await redis.set(`session-${sessionId}`, JSON.stringify(toSession(user)), "EX", SESSION_TTL)
}

export const login = async (req, res) => {
    try {
        const { token } = req.body

        if (!token || typeof token !== "string") {
            return res.status(400).json({ message: "token is required" })
        }

        const decoded = await getAuth(app).verifyIdToken(token)

        let user = await User.findOne({
            firebaseUid: decoded.uid
        })

        if (!user) {
            user = await User.create({
                firebaseUid: decoded.uid,
                name: decoded.name,
                email: decoded.email,
                avatar: decoded.picture
            })
        }

        const sessionId = crypto.randomUUID()
        await redis.set(`user-session-${user._id}`, sessionId, "EX", SESSION_TTL)
        await redis.set(`session-${sessionId}`, JSON.stringify(toSession(user)), "EX", SESSION_TTL)

        res.cookie("session", sessionId, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            maxAge: SESSION_TTL * 1000
        })

        return res.status(200).json(user)
    }
    catch (error) {
        return res.status(500).json({ message: `login error ${error.message}` })
    }
}

export const logout = async (req, res) => {
    try {
        const sessionId = req.cookies?.session
        if (sessionId) await redis.del(`session-${sessionId}`)

        res.clearCookie("session")

        return res.status(200).json({ message: "logout successfully" })
    }
    catch (error) {
        return res.status(500).json({ message: `logout error ${error.message}` })
    }
}

export const updateUserPayment = async (req, res) => {
    try {
        const { plan, credits, userId } = req.body

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({ message: "Invalid userId" })
        }

        if (typeof plan !== "string" || !Number.isFinite(credits) || credits <= 0) {
            return res.status(400).json({ message: "Invalid plan or credits" })
        }

        const user = await User.findByIdAndUpdate(
            userId,
            {
                $set: {
                    plan,
                    planExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                },
                $inc: { credits, totalCredits: credits }
            },
            { new: true }
        )

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        await syncSession(user)

        return res.status(200).json({ success: true })
    }
    catch (error) {
        console.log(`update user payment error ${error}`)
        return res.status(500).json({ message: `update user payment error ${error.message}` })
    }
}

export const deductCredits = async (req, res) => {
    try {
        const { userId, agent } = req.body

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({ message: "Invalid userId" })
        }

        const cost = costOf(agent)

        const user = await User.findOneAndUpdate(
            { _id: userId, credits: { $gte: cost } },
            { $inc: { credits: -cost } },
            { new: true }
        )

        if (!user) {
            const exists = await User.exists({ _id: userId })
            return exists
                ? res.status(402).json({ message: "Not enough credits." })
                : res.status(404).json({ message: "User not found" })
        }

        await syncSession(user)

        return res.status(200).json({ credits: user.credits })
    }
    catch (error) {
        console.log(`Deduct credit error: ${error}`)
        return res.status(500).json({ message: `deduct credits error ${error.message}` })
    }
}

export const refundCredits = async (req, res) => {
    try {
        const { userId, agent } = req.body

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({ message: "Invalid userId" })
        }

        const user = await User.findByIdAndUpdate(
            userId,
            { $inc: { credits: costOf(agent) } },
            { new: true }
        )

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        await syncSession(user)

        return res.status(200).json({ credits: user.credits })
    }
    catch (error) {
        console.log(`Refund credit error: ${error}`)
        return res.status(500).json({ message: `refund credits error ${error.message}` })
    }
}