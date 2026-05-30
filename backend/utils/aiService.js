import { GoogleGenAI } from '@google/genai'
import { text } from 'express';

let client;
const getClient = () => {
    if (client) return client;
    const key = process.env.GEMINI_API_KEY
    if (!key) return null;
    client = new GoogleGenAI({ apiKey: key })
    return client
}


const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'

export const isAiEnabled = () => !process.env.GEMINI_API_KEY;


export const parseJSON = (text) => {
    let cleaned = (text || "").trim()
    if (cleaned.startsWith("```json")) {
        cleaned = cleaned.replace(/^```json\s*/i, "")
    }
    if (cleaned.startsWith("```")) {
        cleaned = cleaned.replace(/^```\s*/i, "")
    }
    if (cleaned.endsWith("```")) {
        cleaned = cleaned.replace(/```\s*$/i, "")
    }

    try {
        return JSON.parse(cleaned)
    } catch {
        return null
    }
}


export const chatCompletion = async ({ system, user, temperature = 0.7 }) => {
    const c = getClient();
    if (!c) {
        return {
            ok: false,
            content: 'Ai Feature are disabled - set Gemini Key in the bakend .env to enable real ai response'
        }
    }
    try {
        const res = await c.models.generateContent({
            model: model,
            contents: [{ role: 'user', parts: [{ text: user }] }],
            systemInstruction: system,
            generationConfig: {
                temperature
            }
        })

        return { ok: true, content: (res.candidates?.[0]?.content?.parts?.[0]?.text || "").trim() }
    } catch (error) {
        console.log("Ai error : ", error.message);
        return { ok: false, content: 'Ai request failed. Please try again later.' }

    }
}


export const SYSTEM_PROMPTS = {
    weekly: "You are a warm, encouraging habit coach. Analyse the user's last 7 days of habit data and write a short, personalized weekly report (120-180 words). Cover wins, struggles, patterns, and motivational encouragement. Use their actual habit names. Be human, not generic. No markdown headers – use plain prose with line breaks.",

    suggestion: "You must respond with valid JSON data only. The JSON must match this structure:\n[\n  {\n    \"name\": \"Habit Name\",\n    \"description\": \"Short explanation\",\n    \"frequency\": \"daily\",\n    \"category\": \"Health|Fitness|Learning|Mindfulness|Productivity|Social|Finance|Creative|Other\",\n    \"icon\": \"📝\",\n    \"reason\": \"Why this fits you\"\n  }\n]. No prose outsie JSON",

    recovery: "You are a compassionate habit recovery coach. The user broke a streak. Write a 3-day recovery plan tailored to this specific habit. Provide an empathetic opening, then sections for Day 1, Day 2, Day 3 with one concrete action each, then a closing line of encouragement. 150-220 words total.",

    chat: "You are a helpful habit analysis assistant. Answer the user's question using ONLY the provided habit data, logs, and performance metrics. Stay strictly grounded in the numbers provided, citing specific habit names, execution percentages, and trend days. Do not make up facts or give generic advice.",

    morning: "You are a warm, motivating friend. Write a single short morning message (30-60 words) using the user's active habit names and ongoing streaks to build immediate morning momentum. Be warm but not cheesy. Limit emojis to a maximum of one."
};