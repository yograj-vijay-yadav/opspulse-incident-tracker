import Incident from "../models/Incident.js";
import { HttpError } from "../utils/errors.js";
import {
  parseIncidentQuery,
  validateCreateIncident,
  validateIncidentId,
  validateNote,
  validateUpdateIncident,
} from "../utils/validation.js";
import {
  buildAuditEvent,
  buildCreationEvent,
  buildIncidentFilter,
  getGlobalStats,
} from "../services/incidentService.js";

const findIncidentOr404 = async (id) => {
  const incident = await Incident.findById(id);
  if (!incident) throw new HttpError(404, "Incident not found");
  return incident;
};

export const getIncidents = async (req, res, next) => {
  try {
    const query = parseIncidentQuery(req.query);
    const filter = buildIncidentFilter(query);
    const skip = (query.page - 1) * query.limit;

    const [incidents, totalMatching, stats] = await Promise.all([
      Incident.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(query.limit),
      Incident.countDocuments(filter),
      getGlobalStats(),
    ]);

    res.status(200).json({
      success: true,
      stats,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: totalMatching,
        totalPages: Math.ceil(totalMatching / query.limit),
      },
      data: incidents,
    });
  } catch (error) {
    next(error);
  }
};

export const getIncidentById = async (req, res, next) => {
  try {
    const id = validateIncidentId(req.params.id);
    const incident = await findIncidentOr404(id);
    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

export const createIncident = async (req, res, next) => {
  try {
    const payload = validateCreateIncident(req.body);
    const incident = new Incident({
      ...payload,
      resolvedAt: payload.status === "Resolved" ? new Date() : null,
    });
    incident.notes.push(buildCreationEvent(incident));

    const saved = await incident.save();
    res.status(201).json({ success: true, data: saved });
  } catch (error) {
    next(error);
  }
};

export const updateIncident = async (req, res, next) => {
  try {
    const id = validateIncidentId(req.params.id);
    const updates = validateUpdateIncident(req.body);

    const incident = await findIncidentOr404(id);

    const changes = [];
    for (const field of ["status", "severity", "assignee"]) {
      if (updates[field] !== undefined && updates[field] !== incident[field]) {
        changes.push({ field, from: incident[field], to: updates[field] });
      }
    }

    for (const field of ["title", "service", "description", "severity", "status", "assignee"]) {
      if (updates[field] !== undefined) {
        incident[field] = updates[field];
      }
    }

    if (incident.status === "Resolved") {
      if (!incident.resolvedAt) {
        incident.resolvedAt = new Date();
      }
    } else {
      incident.resolvedAt = null;
    }

    const auditEvent = buildAuditEvent(changes);
    if (auditEvent) {
      incident.notes.push(auditEvent);
    }

    const saved = await incident.save();
    res.status(200).json({ success: true, data: saved });
  } catch (error) {
    next(error);
  }
};

export const addIncidentNote = async (req, res, next) => {
  try {
    const id = validateIncidentId(req.params.id);
    const note = validateNote(req.body);

    const incident = await findIncidentOr404(id);
    incident.notes.push({
      text: note.text,
      author: note.author,
      isSystemEvent: false,
    });

    const saved = await incident.save();
    res.status(201).json({ success: true, data: saved });
  } catch (error) {
    next(error);
  }
};

export const deleteIncident = async (req, res, next) => {
  try {
    const id = validateIncidentId(req.params.id);
    const incident = await Incident.findByIdAndDelete(id);
    if (!incident) throw new HttpError(404, "Incident not found");

    res.status(200).json({ success: true, message: "Incident deleted" });
  } catch (error) {
    next(error);
  }
};
