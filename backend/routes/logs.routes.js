import express from 'express'
import { protect } from '../middleware/auth.js'
import { getAllStats, getHeatMap, getRange, getToday, habitStats, markComplete, unmarkComplete } from '../controllers/logController.js'


const logsRouter = express.Router()

logsRouter.use(protect)

logsRouter.post('/',markComplete)
logsRouter.delete('/',unmarkComplete)
logsRouter.get('/today', getToday)
logsRouter.get('/range',getRange)
logsRouter.get('/heatmap',getHeatMap)
logsRouter.get('/stats',getAllStats)
logsRouter.get('/stats/:habitId',habitStats)


export default logsRouter