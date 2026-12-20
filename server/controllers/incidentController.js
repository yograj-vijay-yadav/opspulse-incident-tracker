import Incident from "../models/Incident.js";

export const getIncidents = async (req, res, next) => {
  try {
    const { search, severity, status } = req.query;
    const filter = {};

    if (severity && severity !== "ALL") filter.severity = severity;
    if (status && status !== "ALL") filter.status = status;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ title: regex }, { service: regex }, { assignee: regex }];
    }

    const incidents = await Incident.find(filter).sort({ createdAt: -1 });
    const all = await Incident.find({}, "status severity");

    const stats = {
      total: all.length,
      open: all.filter((i) => i.status === "Open").length,
      investigating: all.filter((i) => i.status === "Investigating").length,
      resolved: all.filter((i) => i.status === "Resolved").length,
      critical: all.filter((i) => i.severity === "P1" && i.status !== "Resolved").length,
    };

    res.status(200).json({ success: true, stats, count: incidents.length, data: incidents });
  } catch (error) {
    next(error);
  }
};

export const getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }
    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

export const createIncident = async (req, res, next) => {
  try {
    const { title, service, severity, status, description, assignee } = req.body;
    if (!title || !service || !description) {
      res.status(400);
      throw new Error("Title, service, and description are required");
    }
    const incident = await Incident.create({
      title,
      service,
      severity,
      status,
      description,
      assignee: assignee || "Unassigned",
    });
    res.status(201).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

export const updateIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }
    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

export const addIncidentNote = async (req, res, next) => {
  try {
    const { text, author } = req.body;
    if (!text || !text.trim()) {
      res.status(400);
      throw new Error("Note text is required");
    }
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }
    incident.notes.push({ text: text.trim(), author: author?.trim() || "On-Call Engineer" });
    await incident.save();
    res.status(201).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

export const deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }
    res.status(200).json({ success: true, message: "Incident deleted" });
  } catch (error) {
    next(error);
  }
};