import { Router } from "express";
import {
  getLiveMatches,
  getLiveScores,
  getMatchById,
  getMatches,
  getMatchBySlugController,
  getMatchStreams,
  logWatchEvent
} from "../../controllers/matchController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = Router();

router.get("/matches", getMatches);
router.get("/matches/live", getLiveMatches);
router.get("/live-scores", getLiveScores);
router.get("/matches/slug/:slug", getMatchBySlugController);
router.get("/matches/:id", getMatchById);
router.get("/match/:id/streams", getMatchStreams);
router.post("/matches/:id/watch", protect, logWatchEvent);

export default router;
