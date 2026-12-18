import axios from 'axios'

export const refundCredits = async (userId, agent) => {
    try {
        const { data } = await axios.post(`${process.env.AUTH_SERVICE}/refund-credits/`, {userId, agent})
        return data
    } catch (error) {
        console.log(error.message)
        throw error
    }
}