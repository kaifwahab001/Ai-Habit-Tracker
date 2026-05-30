import Habit from "../models/Habit.js";
import HabitLogs from "../models/HabitLogs.js";
import { calcStreak, last90Days, lastNDay, todayKey } from "../utils/dateHelper.js";

export const markComplete = async (req, res) => {
    try {
        const { habitId, date } = req.body
        const completeDate = date || todayKey
        const habit = await Habit.findOne({ _id: habitId, userId: req.user._id })
        if (!habit) {
            return res.statu(400).json({ message: 'Habit not found' })
        }

        const log = await HabitLogs.findOneAndUpdate(
            { userId: req.user._id, habitId, completeDate },
            { $setOnInsert: { userId: req.user._id, habitId, completedDate } },
            { upsert: true, new: true }
        )
        res.status(201).json(log)
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}


export const unmarkComplete = async (req, res) => {
    try {
        const { habitId, date } = req.body
        const completeDate = date || todayKey()

        const habit = await Habit.findOne({ _id: habitId, userId: req.user._id })
        if (!habit) return res.status(400).json({ message: 'Habit not found' })

        const log = await HabitLogs.findOneAndDelete({ userId: req.user._id, habitId, completedDate: completeDate })
        if (!log) return res.status(404).json({ message: 'Log not found' })

        res.json({ message: 'Unmarked', log })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}

export const getToday = async (req, res) => {
    try {
        const logs = await HabitLogs.find({
            userId: req.user._id,
            completedDate: todayKey()
        })
        res.json(logs)
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}

export const getRange = async (req, res) => {
    try {
        const { start, end } = req.body
        const logs = await HabitLogs.find({
            userId: req.user._id,
            completedDate: { $gte: start, $lte: end } // greater than eqal or less than equal
        })
        res.json(logs)
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}


export const getHeatMap = async (req, res) => {
    try {
        const days = last90Days()
        const logs = await HabitLogs.find({
            userId: req.user._id,
            completedDate: { $gte: days[0], $lte: days[days.length - 1] }
        })
        const count = {}
        for (const d of days) count[d] = 0 // put all dates from 1 to 90 days 
        for (const l of logs) count[l.completedDate] = (count[l.completedDate] || 0) + 1
        const data = days.map((d) => ({ date: d, count: count[d] || 0 }))
        res.json(data)
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}


export const habitStats = async (req, res) => {
    try {
        const habit = await Habit.findOne({
            _id: req.params._id,
            userId: req.user._id
        })
        if (!habit) return res.status(400).json({ message: 'Habit not found' })

        const logs = await HabitLogs.find({
            userId: req.user._id,
            habitId: habit._idm
        }).sort({ completeDate: -1 })

        const dateKey = logs.map((l) => l.completeDate)
        const { current, longest } = calcStreak(dateKey)

        // completion rate since habit create
        const createKey = habit.createdAt.toISOString().slice(0, 10)
        const today = todayKey()
        const start = new Date(createKey)
        const end = new Date(today)
        const totalDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24))) + 1
        const completeRate = Math.round((logs.length / totalDays) * 100)

        // monthly
        const monthly = {}
        for (const l of logs) {
            const m = l.completedDate.slice(0, 7)
            monthly[m] = (monthly[m] || 0) + 1
        }

        res.json({
            habit,
            totalCompletion: logs.length,
            currentStreak: current,
            longestStreak: longest,
            completeRate,
            monthly
        })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}


export const getAllStats = async (req, res) => {
    try {
        const habit = await Habit.find({
            userId: req.user._id,
            isArchived: false
        })

        const days = lastNDay(30)
        const logs = await HabitLogs.find({
            userId: req.user._id,
            completedDate: { $gte: days[0], $lte: days[days.length - 1] }
        })

        const perHabit = habit.map((h) => {
            const hlogs = logs.filter((l) => String(l.habitId) === String(h._id))
            const keys = hlogs.map((l) => l.completedDate).sort().reverse()
            const { current, longest } = calcStreak(keys)
            return {
                habitId: h._id,
                name: h.name,
                icon: h.icon,
                category: h.category,
                completions30d: hlogs.length,
                currentStreak: current,
                longestStreak: longest
            }
        })

        res.json({ perHabit, days })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}