import { searchTool } from "../config/tavily.js"
import { deductCredits } from "../utils/deductCredits.js"
import { refundCredits } from '../utils/refundCredits.js'

export const searchAgent = async(state) => {
    let charged = false
    try {
        await deductCredits(state.userId, "search")
        charged = true
        const results = await searchTool.invoke({
            query: state.prompt
        })

        console.log(results)

        return {
            ...state,
            searchResults: results,
            images: results.images
        }
    } 
    catch (error) {
        if (charged) await refundCredits(state.userId, "search")
        console.log(error)
        return {
            ...state,
            searchResults: [],
            images: []
        }
    }
}