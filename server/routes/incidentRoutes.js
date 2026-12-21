import express from "express";
import {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addIncidentNote,
  deleteIncident,
} from "../controllers/incidentController.js";
import { requireDatabase } from "../middleware/requireDatabase.js";

const router = express.Router();

router.use(requireDatabase);

router.route("/").get(getIncidents).post(createIncident);
router.route("/:id").get(getIncidentById).put(updateIncident).delete(deleteIncident);
router.post("/:id/notes", addIncidentNote);

export default router;
