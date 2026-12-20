import express from "express";
import {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addIncidentNote,
  deleteIncident,
} from "../controllers/incidentController.js";

const router = express.Router();

router.route("/").get(getIncidents).post(createIncident);
router.route("/:id").get(getIncidentById).put(updateIncident).delete(deleteIncident);
router.post("/:id/notes", addIncidentNote);

export default router;