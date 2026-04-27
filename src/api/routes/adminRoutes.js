import { Router } from "express";
import {
  addStream,
  adminListMatches,
  createMatchController,
  deleteMatchController,
  disableStream,
  updateMatchController
} from "../../controllers/adminController.js";
import {
  createAdminItemController,
  deleteAdminItemController,
  listAdminItemsController
} from "../../controllers/adminItemController.js";
import { getAdminSettings, updateAdminSettings } from "../../controllers/settingsController.js";
import { protect, requireAdmin } from "../../middleware/authMiddleware.js";

const router = Router();

router.use(protect, requireAdmin);

router.get("/matches", adminListMatches);
router.post("/matches", createMatchController);
router.put("/matches/:id", updateMatchController);
router.delete("/matches/:id", deleteMatchController);
router.post("/match/:id/stream", addStream);
router.patch("/match/:id/stream/disable", disableStream);
router.get("/settings", getAdminSettings);
router.put("/settings", updateAdminSettings);
router.get("/items/:type", listAdminItemsController);
router.post("/items/:type", createAdminItemController);
router.delete("/items/:type/:id", deleteAdminItemController);

export default router;
