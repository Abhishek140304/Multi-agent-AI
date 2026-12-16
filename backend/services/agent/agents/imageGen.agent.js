import { getModel } from '../config/llmModels.js'
import axios from 'axios'
import { uploadToS3 } from '../utils/uploadToS3.js'
import { getFromS3 } from '../utils/getFromS3.js'
import { deductCredits } from '../utils/deductCredits.js'

export const imageGenAgent = async (state) => {
    try {
        await deductCredits(state.userId, "imageGen")
        const llm = await getModel("imageGen")
        const p1 = `
        You are an elite AI image prompt engineer.
        Conver the user request into a highly detailed image generation prompt.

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

        const imageRes = await axios.get(imageUrl, { responseType: "arraybuffer" })

        const buffer = Buffer.from(imageRes.data)
        const filename = `image-${Date.now()}.png`

        await uploadToS3(filename, buffer, 'image/png')

        const downloadUrl = await getFromS3(filename)

        return {
            ...state,
            aiResponse: [
                "## Image Generated Successfully",
                "",
                `![Generated Image](${downloadUrl})`,
                "",
                `[Download Image](${downloadUrl})`,
                "",
                "Link expires in 10 minutes."
            ].join("\n")
        }
    }
    catch (error) {
        console.error("imageGen error:", error.message)
        return {
            ...state,
            aiResponse: 'Failed to Generate image'
        }
    }
}