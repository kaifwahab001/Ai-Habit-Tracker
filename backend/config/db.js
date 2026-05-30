import mogoose, { mongo } from 'mongoose'

export const connectDb = async () => {
    try {
        const uri = process.env.MONGO_URI
        if(!uri) throw new Error("MONGO_URI is not defined")
        const conn = await mogoose.connect(uri)
        console.log(`MongoDb Connected ${conn.connection.host}`)
    } catch (error) {
        console.error('MongoDB connection error : ',error.message)
        process.exit(1)
    }
}