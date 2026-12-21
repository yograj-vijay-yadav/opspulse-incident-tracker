import Incident from "../models/Incident.js";
import { escapeRegex } from "../utils/validation.js";

export const buildIncidentFilter = ({ search, severity, status } = {}) => {
  const filter = {};

  if (severity && severity !== "ALL") filter.severity = severity;
  if (status && status !== "ALL") filter.status = status;

  if (search) {
    // Escape regex characters so user input is matched literally.
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: regex }, { service: regex }, { assignee: regex }];
  }

  return filter;
};

/**
 * Global dashboard statistics. These always cover the whole collection and
 * do not depend on search, filters or pagination.
 */
export const getGlobalStats = async () => {
  const [statusAggregation, mttrAggregation] = await Promise.all([
    Incident.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          open: { $sum: { $cond: [{ $eq: ["$status", "Open"] }, 1, 0] } },
          investigating: { $sum: { $cond: [{ $eq: ["$status", "Investigating"] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] } },
          critical: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ["$severity", "P1"] }, { $ne: ["$status", "Resolved"] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Incident.aggregate([
      {
        $match: {
          status: "Resolved",
          resolvedAt: { $type: "date" },
        },
      },
      {
        $project: {
          resolutionMs: { $subtract: ["$resolvedAt", "$createdAt"] },
        },
      },
      { $match: { resolutionMs: { $gte: 0 } } },
      {
        $group: {
          _id: null,
          avgResolutionMs: { $avg: "$resolutionMs" },
        },
      },
    ]),
  ]);

  const summary = statusAggregation[0] || {
    total: 0,
    open: 0,
    investigating: 0,
    resolved: 0,
    critical: 0,
  };
  const avgResolutionMs = mttrAggregation[0]?.avgResolutionMs ?? 0;

  return {
    total: summary.total,
    open: summary.open,
    investigating: summary.investigating,
    resolved: summary.resolved,
    critical: summary.critical,
    avgMttrMinutes: avgResolutionMs > 0 ? Math.round(avgResolutionMs / 60000) : 0,
  };
};

export const buildCreationEvent = (incident) => ({
  text: `Incident created with severity ${incident.severity}, status ${incident.status}, assigned to ${incident.assignee}.`,
  author: "OpsPulse System",
  isSystemEvent: true,
});

const TRACKED_FIELD_LABELS = {
  status: "Status",
  severity: "Severity",
  assignee: "Assignee",
};

/**
 * Builds one audit entry for all tracked field changes in a request.
 */
export const buildAuditEvent = (changes) => {
  if (!changes || changes.length === 0) return null;

  const text = changes
    .map(({ field, from, to }) => {
      const label = TRACKED_FIELD_LABELS[field] || field;
      return `${label} changed from "${from}" to "${to}"`;
    })
    .join("; ");

  return {
    text: text.slice(0, 500),
    author: "OpsPulse System",
    isSystemEvent: true,
  };
};
