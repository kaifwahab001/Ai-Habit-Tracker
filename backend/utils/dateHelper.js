import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns'

export const toDateKey = (date) => format(date, 'yyyy-MM-dd') // convert date into string format

export const todayKey = () => toDateKey(new Date()) // return the today date 

export const last90Days = () => {
    const end = new Date()
    const start = subDays(end, 89)
    return eachDayOfInterval({ start, end }).map(toDateKey) // return in string from from 1 to 90 days 
}

export const curretWeekKey = () => {
    const now = new Date()
    const start = startOfWeek(now, { weekStartsOn: 1 }) // 1 means monday
    const end = endOfWeek(now, { weekStartsOn: 1 })  // 1 means sunday 
    return eachDayOfInterval({ start, end }).map(toDateKey)  // 
}

export const lastNDay = (n) => {
    const end = new Date()
    const start = subDays(end, n - 1)
    return eachDayOfInterval({ start, end }).map(toDateKey)
}


export const calcStreak = (sortedDateKey) => {
    // sortedDateKey newest first, unique
    if (!sortedDateKey.length) return { current: 0, longet: 0 }

    const set = new Set(sortedDateKey)
    const today = todayKey()
    const yesterday = toDateKey(subDays(new Date(), 1))

    let current = 0
    let cursor = new Date()
    if (!set.has(today) && !set.has(yesterday)) {
        current = 0;
    } else {
        if (!set.has(today)) cursor = subDays(cursor, 1)
        while (set.has(toDateKey(cursor))) {
            current += 1
            cursor = subDays(cursor, 1)
        }
    }

    const sortedAsc = [...sortedDateKey].sort()
    let longest = 0
    let run = 0
    let prev = null
    for (const k of sortedAsc) {
        if (prev) {
            const d = new Date(k)
            const p = new Date(prev)
            const diff = Math.round((d - p) / (1000 * 60 * 60 * 24))
            if (diff === 1) run += 1
            else run = 1
        } else {
            run = 1
        }

        if (run > longest) longest = run
        prev = k
    }

    return { current, longest }
}