const CSV_HEADERS = [
  "Title",
  "Service",
  "Severity",
  "Status",
  "Assignee",
  "CreatedAt",
  "ResolvedAt",
];

const escapeCsvCell = (value) => {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const toIso = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
};

const buildIncidentsCsv = (incidents) => {
  const headerRow = CSV_HEADERS.map(escapeCsvCell).join(",");

  const rows = incidents.map((incident) =>
    [
      incident.title,
      incident.service,
      incident.severity,
      incident.status,
      incident.assignee,
      toIso(incident.createdAt),
      toIso(incident.resolvedAt),
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [headerRow, ...rows].join("\r\n");
};

export const downloadIncidentsCsv = (incidents) => {
  // Prepend a UTF-8 BOM so spreadsheet tools detect the encoding correctly.
  const csv = `\uFEFF${buildIncidentsCsv(incidents)}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const link = document.createElement("a");
  link.href = url;
  link.download = `opspulse-incidents-${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
