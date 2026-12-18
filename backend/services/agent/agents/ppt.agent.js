import { getModel } from "../config/llmModels.js"
import { deductCredits } from "../utils/deductCredits.js"
import { refundCredits } from '../utils/refundCredits.js'
import { generatePpt } from "../utils/generatePpt.js"
import { makeS3Key, toS3Ref } from "../../../shared/s3/s3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"

export const pptAgent = async(state) => {
    let charged = false
    try{
        await deductCredits(state.userId, "ppt")
        charged = true
        const llm = await getModel("ppt")

        const prompt = `
            You are an expert presentation designer.
            Return only valid JSON.

            Format:

            {
                "title": "",
                "subtitle": "",
                "slides": [
                {
                    "title": "",
                    "points": []
                }
                ]
            }

            Generate 4-8 slides.
            Each section should have 3-6 concise bullet points.

            Topic:
            ${state.prompt}
        `

        const res = await llm.invoke(prompt)
        
        const data = JSON.parse(res.content)
        const ppt = await generatePpt(data)

        const buffer = await ppt.write({
            outputType: "nodebuffer"
        })

        const key = makeS3Key(state.userId, "presentations", "pptx")

        await uploadToS3(key, buffer, "application/vnd.openxmlformats-officedocument.presentationml.presentation")

        const ref = toS3Ref(key)

        return {
            ...state,
            aiResponse: [
                "## PPT Generated Successfully",
                "",
                `**${data.title}**`,
                "",
                `[Download PPT](${ref})`,
                ""
            ].join("\n")
        }
    }
    catch(error) {
        if (charged) await refundCredits(state.userId, "ppt")
        console.log("PPT agent error", error)
        return {
            ...state,
            aiResponse: 'Failed to Generate ppt'
        }
    }
}