import { getModel } from "../config/llmModels.js"
import { deductCredits } from "../utils/deductCredits.js"
import { generatePdf } from "../utils/generatePdf.js"
import { makeS3Key, toS3Ref } from "../../../shared/s3/s3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"
import { refundCredits } from '../utils/refundCredits.js'

export const pdfAgent = async(state) => {
    let charged = false
    try{
        await deductCredits(state.userId, "pdf")
        charged = true
        const llm = await getModel("pdf")

        const prompt = `
            You are an expert document writer.
            Return only valid JSON.
            Do not return markdown.
            Do not return explanations.

            Structure:

            {
                "title": "",
                "subtitle": "",
                "sections": [
                {
                    "heading": "",
                    "points": []
                }
                ]
            }

            Generate 4-8 sections.
            Each section should have 3-6 concise bullet points.

            Topic:
            ${state.prompt}
        `

        const res = await llm.invoke(prompt)
        
        const data = JSON.parse(res.content)
        const pdfBuffer = await generatePdf(data)

        const key = makeS3Key(state.userId, "pdfs", "pdf")

        await uploadToS3(key, pdfBuffer, "application/pdf")

        const ref = toS3Ref(key)

        return {
            ...state,
            aiResponse: [
                "## PDF Generated Successfully",
                "",
                `**${data.title}**`,
                "",
                `[Download PDF](${ref})`,
                ""
            ].join("\n")
        }
    }
    catch(error) {
        if (charged) await refundCredits(state.userId, "pdf")
        console.log("Pdf agent error", error)
        return {
            ...state,
            aiResponse: 'Failed to Generate pdf'
        }
    }
}