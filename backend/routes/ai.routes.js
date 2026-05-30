import express from "express";
import {
  weeklyReport,
  suggestHabits,
  recoveryPlan,
  chatAnalysis,
  morningMotivation,
} from "../controllers/aiController.js";
import { protect } from "../middleware/auth.js";

const aiRouter = express.Router();

// Apply the authentication middleware guard globally to secure all AI features
aiRouter.use(protect);

aiRouter.post("/weekly-report", weeklyReport);
aiRouter.post("/suggest-habits", suggestHabits);
aiRouter.post("/recovery-plan", recoveryPlan);
aiRouter.post("/chat", chatAnalysis);
aiRouter.get("/morning", morningMotivation);

export default aiRouter;