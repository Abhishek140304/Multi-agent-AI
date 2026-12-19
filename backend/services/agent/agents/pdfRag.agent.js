import fs from 'fs'
import crypto from 'crypto'
import { PDFParse } from 'pdf-parse'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'
import { vectorStore } from '../config/vectorDb.js'
import { getModel } from '../config/llmModels.js'
import { deductCredits } from '../utils/deductCredits.js'
import { refundCredits } from '../utils/refundCredits.js'

export const pdfRag = async (state) => {
    let charged = false
    let parser, store, collectionName
    try {
        await deductCredits(state.userId, "pdf")
        charged = true

        const buffer = await fs.promises.readFile(state.file.path)
        parser = new PDFParse({ data: buffer })
        const { text } = await parser.getText()

        if (!text?.trim()) {
            await refundCredits(state.userId, "pdf")
            charged = false
            return { ...state, aiResponse: "I couldn't read any text in this PDF. It may be a scanned document or just images." }
        }

        const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 })
        const docs = await splitter.createDocuments([text])

        collectionName = `pdf-${crypto.randomUUID()}`
        store = await vectorStore(docs, collectionName)

        const relevantDocs = await store.similaritySearch(state.prompt, 5)
        const context = relevantDocs.map(d => d.pageContent).join("\n\n")

        const llm = await getModel("pdfRag")

        const messages = [
            new SystemMessage(
                `You are a MultiAI PDF Assistant.

                Rules:
                - Answer only from the uploaded PDF.
                - Never make up information.
                - If the answer is not present in the PDF, reply: I couldn't find this information in the uploaded PDF.
                - Use markdown when helpful.`
            ),
            new HumanMessage(`Context: ${context}\n\nQuestion: ${state.prompt}`)
        ]

        const response = await llm.invoke(messages)   // was llm.invoke() with no args
        return { ...state, aiResponse: response.content }
    }
    catch (error) {
        if (charged) await refundCredits(state.userId, "pdf")
        console.log(error)
        return { ...state, aiResponse: "Failed to Analyze pdf" }
    }
    finally {
        await parser?.destroy().catch(() => { })
        if (store && collectionName) await store.client.deleteCollection(collectionName).catch(() => { })
        await fs.promises.unlink(state.file.path).catch(() => { })
    }
}