import Habit from '../models/Habit.js'
import HabitLogs from '../models/HabitLogs.js'
import AiInsights from '../models/Allnsights.js'
import { chatCompletion, SYSTEM_PROMPTS, parseJSON } from '../utils/aiService.js'
import { lastNDay, calcStreak, todayKey, toDateKey } from '../utils/dateHelper.js'

const buildWeeklyContext = async (userId) => {
    const habits = await Habit.find({ userId, isArchived: false })
    const days = lastNDay(7)
    
    // Convert date strings to Date objects for MongoDB query
    const startDate = new Date(days[0]);
    const endDate = new Date(days[days.length - 1]);
    endDate.setHours(23, 59, 59, 999); // Include the entire last day
    
    const logs = await HabitLogs.find({
        userId,
        completedDate: { $gte: startDate, $lte: endDate }
    })
    
    const perHabit = habits.map((h) => {
        const completedCount = logs.filter((i) => String(i.habitId) === String(h._id)).length
        return {
            name: h.name,
            category: h.category,
            frequency: h.frequency,
            completedDays: completedCount,
            targetDays: h.targetDays || 7,
        }
    })
    return { days, perHabit }
}

export const weeklyReport = async (req, res) => {
    try {
        const userId = req.user._id; // Populated by your auth middleware
        const ctx = await buildWeeklyContext(userId);

        if (!ctx.perHabit || ctx.perHabit.length === 0) {
            return res.json({
                content: "You don't have any active habits yet. Create your first habit to start tracking – I'll generate a personalized report for you next week!"
            });
        }

        // Format user habit data into a readable string for the prompt
        let userMsg = `Here is the user's habit data for the past 7 days (${ctx.days[0]} to ${ctx.days[6]}):\n`;
        ctx.perHabit.forEach(h => {
            userMsg += `- ${h.name} (${h.category}, ${h.frequency}): completed ${h.completedDays} days of the past 7 days, target is ${h.targetDays} days.\n`;
        });
        userMsg += '\nPlease write the personalized weekly report now.';

        // Send context data + system prompt rules to Gemini
        const response = await chatCompletion({
            system: SYSTEM_PROMPTS.weekly,
            user: userMsg
        });

        if (!response.ok) {
            return res.status(500).json({ message: response.content });
        }

        const content = response.content;

        // Cache/Save the insight to MongoDB so you don't burn API calls re-visiting the page
        await AiInsights.create({
            userId,
            type: 'weekly',
            content,
            meta: { startOfWeek: ctx.days[0], endOfWeek: ctx.days[6] }
        });

        res.json({ content });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const suggestHabits = async (req, res, next) => {
    try {
        const { goals, productiveTime, struggles } = req.body;

        // Build the user context message for Gemini
        const userMessage = `
      Please suggest habits for a user with the following profile:
      - Goals right now: ${goals || "not provided"}
      - Most productive time of day: ${productiveTime || "not provided"}
      - Habits struggled with in the past: ${struggles || "not provided"}
    `;

        // Call the Gemini API via the wrapper service
        const aiResponse = await chatCompletion({
            system: SYSTEM_PROMPTS.suggestion,
            user: userMessage,
            temperature: 0.6
        });

        if (!aiResponse.ok) {
            return res.status(500).json({ message: aiResponse.content });
        }

        let suggestions;
        try {
            // Parse out markdown fences if Gemini returns them wrapped in ```json
            suggestions = parseJSON(aiResponse.content);
            
            // If parsing returns null, use fallback
            if (!suggestions || !Array.isArray(suggestions)) {
                throw new Error("Invalid JSON format from AI");
            }
        } catch (parseError) {
            console.error("Failed to parse Gemini JSON output, falling back to defaults:", parseError);
            // Graceful degradation fallback array
            suggestions = [
                {
                    name: "10-minute morning walk",
                    description: "Start the day with light movement and fresh air.",
                    frequency: "daily",
                    category: "fitness",
                    icon: "🚶",
                    reason: "Fits your goal to get fitter and aligns with your productive early mornings."
                },
                {
                    name: "Read 5 pages",
                    description: "Keep it small to build consistency without overwhelm.",
                    frequency: "daily",
                    category: "learning",
                    icon: "📚",
                    reason: "Addresses your goal to read more while bypassing late-night fatigue."
                },
                {
                    name: "Wind-down routine",
                    description: "Disconnect from screens 30 minutes before bed.",
                    frequency: "daily",
                    category: "mindfulness",
                    icon: "🌙",
                    reason: "Helps alleviate your struggles with staying up too late or restless sleep."
                }
            ];
        }

        // Persist the generated suggestions in MongoDB for reference logging
        await AiInsights.create({
            userId: req.user._id,
            type: 'suggestion',
            content: JSON.stringify(suggestions),
            meta: { goals, productiveTime, struggles }
        });

        return res.status(200).json({ suggestions });

    } catch (err) {
        next(err);
    }
};


export const chatAnalysis = async (req, res) => {
    try {
        const { question } = req.body;
        if (!question) {
            return res.status(400).json({ message: "Question is required" });
        }

        const userId = req.user._id;

        // 1. Fetch the user's active, non-archived habits
        const habits = await Habit.find({ userId, isArchived: false });

        // 2. Fetch completion log history restricted to the last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const logs = await HabitLogs.find({
            userId,
            completedDate: { $gte: thirtyDaysAgo }
        });

        // 3. Map out a structured context matrix for Gemini to accurately reason against
        const habitContextData = habits.map(habit => {
            const habitLogs = logs.filter(log => String(log.habitId) === String(habit._id));

            // Initialize zeroed counts for week breakdown mapping (Sun=0, Sat=6)
            const dayOfWeekBreakdown = { Sun: 0, Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 };
            const daysMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

            habitLogs.forEach(log => {
                const dayIndex = new Date(log.completedDate).getDay();
                dayOfWeekBreakdown[daysMap[dayIndex]]++;
            });

            return {
                name: habit.name,
                category: habit.category,
                totalCompletions30Days: habitLogs.length,
                weeklyConsistencyMap: dayOfWeekBreakdown
            };
        });

        // 4. Construct user payload text injecting the dynamic data array stringified
        const userMsg = `User Question: "${question}"\n\nContext Data (Last 30 Days Breakdown):\n${JSON.stringify(habitContextData, null, 2)}`;

        // 5. Run the completion utility function using the matching strict prompt context config
        const chatResponse = await chatCompletion({
            system: SYSTEM_PROMPTS.chat,
            user: userMsg,
            temperature: 0.2,
        });

        if (!chatResponse.ok) {
            return res.status(500).json({ message: chatResponse.content });
        }

        res.json({ content: chatResponse.content });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};





export const recoveryPlan = async (req, res, next) => {
    try {
        const { habitId } = req.body;
        if (!habitId) {
            return res.status(400).json({ message: "habitId is required" });
        }

        const userId = req.user._id;

        // 1. Fetch the specific habit
        const habit = await Habit.findOne({ _id: habitId, userId });
        if (!habit) {
            return res.status(404).json({ message: "Habit not found" });
        }

        // 2. Fetch the last 30 days of logs for this habit
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const logs = await HabitLogs.find({
            userId,
            habitId,
            completedDate: { $gte: thirtyDaysAgo }
        });

        // 3. Calculate performance metrics
        const totalDays = 30;
        const completedDays = logs.length;
        const completionRate = ((completedDays / totalDays) * 100).toFixed(1);

        // Calculate the streak (how many consecutive days from today backwards)
        let currentStreak = 0;
        let checkDate = new Date();
        checkDate.setHours(0, 0, 0, 0);
        
        for (let i = 0; i < 30; i++) {
            const testDate = new Date(checkDate);
            testDate.setDate(testDate.getDate() - i);
            const nextDay = new Date(testDate);
            nextDay.setDate(nextDay.getDate() + 1);
            
            const hasLog = logs.some(l => {
                const logDate = new Date(l.completedDate);
                logDate.setHours(0, 0, 0, 0);
                return logDate.getTime() === testDate.getTime();
            });
            
            if (hasLog) currentStreak++;
            else break;
        }

        // 4. Build the recovery context message
        const userMsg = `
Habit: ${habit.name} (Category: ${habit.category}, Target: ${habit.frequency})
Completion Rate (Last 30 Days): ${completedDays}/${totalDays} days (${completionRate}%)
Current Streak: ${currentStreak} days
Habit Description: ${habit.description || "No description provided"}

Please write a personalized 3-day recovery plan to help me get back on track with this habit.
`;

        // 5. Call the AI service with the recovery system prompt
        const recoveryResponse = await chatCompletion({
            system: SYSTEM_PROMPTS.recovery,
            user: userMsg,
            temperature: 0.7,
        });

        if (!recoveryResponse.ok) {
            return res.status(500).json({ message: recoveryResponse.content });
        }

        const content = recoveryResponse.content;

        // 6. Save the recovery plan insight to MongoDB
        await AiInsights.create({
            userId,
            type: 'recovery',
            content,
            meta: {
                habitId,
                habitName: habit.name,
                completionRate: parseFloat(completionRate),
                currentStreak,
                daysTracked: completedDays
            }
        });

        res.status(200).json({ content, meta: { habitName: habit.name, currentStreak, completionRate } });

    } catch (err) {
        next(err);
    }
};

export const morningMotivation = async (req, res) => {
    try {
        const userId = req.user._id;

        // Fetch all active habits for the user
        const habits = await Habit.find({ userId, isArchived: false });

        if (!habits.length) {
            return res.json({
                content: "You haven't set up any habits yet. Create your first habit to get personalized morning motivation!"
            });
        }

        // Fetch today's logs
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const todayLogs = await HabitLogs.find({
            userId,
            completedDate: { $gte: today, $lt: tomorrow }
        });

        // Collect active habit names and current streaks into a clean string context
        const ctx = habits
            .map((h) => `${h.name}: ${h.currentStreak || 0} day streak`)
            .join("\n");

        const done = todayLogs.length;
        const total = habits.length;

        // Structure the exact user context message shown in the video editor
        const userMsg = `Today's habits and streaks:\n${ctx}\n\nDone today: ${done}/${total}. Write the morning motivation.`;

        const morningResponse = await chatCompletion({
            system: SYSTEM_PROMPTS.morning,
            user: userMsg,
            temperature: 0.8,
        });

        if (!morningResponse.ok) {
            return res.status(500).json({ message: morningResponse.content });
        }

        // Save the insight history to MongoDB
        await AiInsights.create({
            userId,
            type: "morning",
            content: morningResponse.content,
        });

        res.json({ content: morningResponse.content });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};