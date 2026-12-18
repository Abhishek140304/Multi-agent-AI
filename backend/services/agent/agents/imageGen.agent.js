import { getModel } from '../config/llmModels.js'
import axios from 'axios'
import { uploadToS3 } from '../utils/uploadToS3.js'
import { makeS3Key, toS3Ref } from '../../../shared/s3/s3.js'
import { deductCredits } from '../utils/deductCredits.js'
import { refundCredits } from '../utils/refundCredits.js'

export const imageGenAgent = async (state) => {
    let charged = false
    try {
        await deductCredits(state.userId, "imageGen")
        charged = true
        const llm = await getModel("imageGen")
        const p1 = `
        You are an elite AI image prompt engineer.
        Convert the user request into a highly detailed image generation prompt.

        Requirements:
        - Cinematic lighting
        - Professional composition
        - Ultra realistic
        - High detail
        - Beautiful color palette
        - Sharp focus
        - 8k quality
        - Photorealistic
        - Depth of field
        - Professional photography

        Return only the image prompt.

        User request:
        ${state.prompt}
    `

        const res = await llm.invoke(p1)

        const prompt = res.text

        const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`

        const imageRes = await axios.get(imageUrl, { responseType: "arraybuffer", timeout: 60000 })

        const contentType = imageRes.headers["content-type"]?.split(";")[0] || "image/jpeg"

        if (!contentType.startsWith("image/")) {
            throw new Error(`Image service returned ${contentType}`)
        }

        const buffer = Buffer.from(imageRes.data)
        const key = makeS3Key(state.userId, "images", contentType === "image/png" ? "png" : "jpg")

        await uploadToS3(key, buffer, contentType)

         const ref = toS3Ref(key)

        return {
            ...state,
            aiResponse: [
                "## Image Generated Successfully",
                "",
                `![Generated Image](${ref})`,
                "",
                `[Download Image](${ref})`,
                "",
                "Link expires in 10 minutes."
            ].join("\n")
        }
    }
    catch (error) {
        if (charged) await refundCredits(state.userId, "imageGen")
        console.error("imageGen error:", error.message)
        return {
            ...state,
            aiResponse: 'Failed to Generate image'
        }
    }
}