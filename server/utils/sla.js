export const SLA_THRESHOLDS_HOURS = Object.freeze({
  P1: 1,
  P2: 4,
  P3: 24,
  P4: 72,
});

const getSlaThresholdHours = (severity) =>
  SLA_THRESHOLDS_HOURS[severity] ?? SLA_THRESHOLDS_HOURS.P3;

const isIncidentUnresolved = (status) => status !== "Resolved";

/**
 * SLA risk is calculated at read time from severity, status and age.
 * It is never stored in the database.
 */
export const isIncidentSlaAtRisk = (incident, now = new Date()) => {
  if (!incident || !isIncidentUnresolved(incident.status)) return false;

  const createdAt = new Date(incident.createdAt);
  if (Number.isNaN(createdAt.getTime())) return false;

  const thresholdMs = getSlaThresholdHours(incident.severity) * 60 * 60 * 1000;
  return now.getTime() - createdAt.getTime() > thresholdMs;
};
