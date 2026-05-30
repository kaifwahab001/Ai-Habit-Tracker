import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { connectDb } from './config/db.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import authRouter from './routes/auth.routes.js';
import habitRouter from './routes/habits.route.js';
import logsRouter from './routes/logs.routes.js';
import aiRouter from './routes/ai.routes.js';

const app = express()

//  cors apply 
const allowOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const corsOptions = {
    origin(origin, cb) {
        // broweser send the origin with header like = localhost:3000 
        // if header not have origin url = postman, mobile app, curl, backend-to-backend 
        if (!origin) return cb(null, true);

        // for local host allow all ports 
        if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);

        // check the url in allowOrigins
        if (allowOrigins.includes(origin)) return cb(null, true);

        //  anther will  block
        return cb(new Error(`Origin ${origin} not allowed by cors`))

        // cb(error, success)
    },
    credentials: true,
    methods: ['GET', 'POST', 'DELETE', 'PUT', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}

dotenv.config()
app.use(cors(corsOptions))
app.options("/{*path}", cors(corsOptions)) // this means browser send preflights first for header allow post allow everthing for access
app.use(express.json({ limit: '1mb' }))


app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toDateString() })
})


// all routes 
app.use('/api/auth', authRouter)
app.use('/api/habits', habitRouter)
app.use('/api/logs', logsRouter)
app.use('/api/ai', aiRouter)

app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 5000;

connectDb().then(() => {
    app.listen(PORT, () =>
        console.log(`Server is running  on http://localhost:${PORT}`)
    )
})
