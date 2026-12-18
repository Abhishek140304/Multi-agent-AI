import crypto from "crypto"
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

let client
const getClient = () => {
    client ??= new S3Client({
        region: process.env.AWS_REGION,
        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_KEY
        }
    })
    return client
}

const DEFAULT_EXPIRY = 60 * 60 

export const toS3Ref = (key) => `s3://${key}`

export const makeS3Key = (userId, folder, ext) =>
    `${userId}/${folder}/${crypto.randomUUID()}.${ext}`

export const getSignedS3Url = (key, expiresIn = DEFAULT_EXPIRY) =>
    getSignedUrl(
        getClient(),
        new GetObjectCommand({ Bucket: process.env.AWS_BUCKET_NAME, Key: key }),
        { expiresIn }
    )


export const signS3Links = async (text, userId, expiresIn = DEFAULT_EXPIRY) => {
    if (typeof text !== "string" || !userId || !text.includes("s3://")) return text

    const refRegex = /s3:\/\/([A-Za-z0-9\/_.-]+)/g

    const prefix = `${userId}/`
    const keys = [...new Set(
        [...text.matchAll(refRegex)]
            .map((m) => m[1])
            .filter((key) => key.startsWith(prefix) && !key.includes(".."))
    )]

    if (keys.length === 0) return text

    const urls = await Promise.all(keys.map((key) => getSignedS3Url(key, expiresIn)))

    let result = text
    keys.forEach((key, i) => {
        result = result.split(toS3Ref(key)).join(urls[i])
    })

    return result
}