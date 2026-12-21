const SLA_THRESHOLDS_HOURS = Object.freeze({
  P1: 1,
  P2: 4,
  P3: 24,
  P4: 72,
});

const getSlaThresholdHours = (severity) =>
  SLA_THRESHOLDS_HOURS[severity] ?? SLA_THRESHOLDS_HOURS.P3;

export const getSlaDetails = (incident, now = new Date()) => {
  const thresholdHours = getSlaThresholdHours(incident.severity);
  const createdAt = new Date(incident.createdAt);
  const isResolved = incident.status === "Resolved";
  const resolvedAt = incident.resolvedAt ? new Date(incident.resolvedAt) : null;
  const endTime = isResolved && resolvedAt ? resolvedAt : now;

  const ageMs = Math.max(0, endTime.getTime() - createdAt.getTime());
  const ageMinutes = Math.floor(ageMs / 60000);
  const thresholdMs = thresholdHours * 60 * 60 * 1000;
  const deadline = new Date(createdAt.getTime() + thresholdMs);
  const remainingMinutes = Math.floor((deadline.getTime() - now.getTime()) / 60000);

  const isAtRisk =
    typeof incident.isSlaAtRisk === "boolean"
      ? incident.isSlaAtRisk
      : !isResolved && now.getTime() > deadline.getTime();

  return {
    thresholdHours,
    ageMinutes,
    deadline,
    isResolved,
    isAtRisk,
    remainingMinutes,
  };
};
