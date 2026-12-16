import { getModel } from "../config/llmModels.js"
import { deductCredits } from "../utils/deductCredits.js"
import { generatePpt } from "../utils/generatePpt.js"
import { getFromS3 } from "../utils/getFromS3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"

export const pptAgent = async(state) => {
    try{
        await deductCredits(state.userId, "ppt")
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

        const filename = `ppt-${Date.now()}.pptx`

        await uploadToS3(filename, buffer, "application/vnd.openxmlformats-officedocument.presentationml.presentation")

        const downloadUrl = await getFromS3(filename)

        return {
            ...state,
            aiResponse: [
                "## PPT Generated Successfully",
                "",
                `**${data.title}**`,
                "",
                `[Download PPT](${downloadUrl})`,
                "",
                "Link expires in 10 minutes."
            ].join("\n")
        }
    }
    catch(error) {
        console.log("PPT agent error", error)
        return {
            ...state,
            aiResponse: 'Failed to Generate ppt'
        }
    }
}