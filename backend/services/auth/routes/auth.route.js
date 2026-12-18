import express from "express"
import { refundCredits, deductCredits, login, logout, updateUserPayment } from "../controllers/auth.controller.js"

const router = express.Router()

router.post("/login", login)
router.get("/logout", logout)
router.post("/update-plan", updateUserPayment)
router.post("/deduct-credits", deductCredits)
router.post("/refund-credits", refundCredits)

export default router