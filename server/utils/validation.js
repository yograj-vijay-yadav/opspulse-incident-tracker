import { validationError } from "./errors.js";

const SEVERITIES = ["P1", "P2", "P3", "P4"];
const STATUSES = ["Open", "Investigating", "Resolved"];
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 80;

const MAX_TITLE_LENGTH = 120;
const MAX_SERVICE_LENGTH = 60;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_ASSIGNEE_LENGTH = 60;
const MAX_NOTE_LENGTH = 500;
const MAX_AUTHOR_LENGTH = 60;

const UPDATABLE_FIELDS = ["title", "service", "severity", "status", "assignee", "description"];

export const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isProvided = (value) => value !== undefined && value !== null;

const readText = (value) => (typeof value === "string" ? value.trim() : "");

export const validateIncidentId = (id) => {
  if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id)) {
    throw validationError([{ field: "id", message: "Invalid incident ID" }], "Invalid incident ID format");
  }
  return id;
};

export const validateCreateIncident = (body = {}) => {
  const errors = [];
  const data = {};

  const title = readText(body.title);
  if (!title) errors.push({ field: "title", message: "Title is required" });
  else if (title.length < 3) errors.push({ field: "title", message: "Title must be at least 3 characters" });
  else if (title.length > MAX_TITLE_LENGTH) errors.push({ field: "title", message: "Title must be 120 characters or fewer" });
  else data.title = title;

  const service = readText(body.service);
  if (!service) errors.push({ field: "service", message: "Service is required" });
  else if (service.length < 2) errors.push({ field: "service", message: "Service must be at least 2 characters" });
  else if (service.length > MAX_SERVICE_LENGTH) errors.push({ field: "service", message: "Service must be 60 characters or fewer" });
  else data.service = service;

  const description = readText(body.description);
  if (!description) errors.push({ field: "description", message: "Description is required" });
  else if (description.length > MAX_DESCRIPTION_LENGTH) errors.push({ field: "description", message: "Description must be 1000 characters or fewer" });
  else data.description = description;

  if (!isProvided(body.severity) || body.severity === "") {
    data.severity = "P3";
  } else if (!SEVERITIES.includes(body.severity)) {
    errors.push({ field: "severity", message: "Severity must be one of P1, P2, P3 or P4" });
  } else {
    data.severity = body.severity;
  }

  if (!isProvided(body.status) || body.status === "") {
    data.status = "Open";
  } else if (!STATUSES.includes(body.status)) {
    errors.push({ field: "status", message: "Status must be Open, Investigating or Resolved" });
  } else {
    data.status = body.status;
  }

  if (!isProvided(body.assignee)) {
    data.assignee = "Unassigned";
  } else if (typeof body.assignee !== "string") {
    errors.push({ field: "assignee", message: "Assignee must be text" });
  } else {
    const assignee = body.assignee.trim();
    if (assignee.length > MAX_ASSIGNEE_LENGTH) {
      errors.push({ field: "assignee", message: "Assignee must be 60 characters or fewer" });
    } else {
      data.assignee = assignee || "Unassigned";
    }
  }

  if (errors.length > 0) throw validationError(errors);
  return data;
};

export const validateUpdateIncident = (body = {}) => {
  const errors = [];
  const data = {};

  const hasUpdatableField = UPDATABLE_FIELDS.some((field) => body[field] !== undefined);
  if (!hasUpdatableField) {
    throw validationError([{ field: "body", message: "Provide at least one field to update" }]);
  }

  if (body.title !== undefined) {
    const title = readText(body.title);
    if (!title) errors.push({ field: "title", message: "Title is required" });
    else if (title.length < 3) errors.push({ field: "title", message: "Title must be at least 3 characters" });
    else if (title.length > MAX_TITLE_LENGTH) errors.push({ field: "title", message: "Title must be 120 characters or fewer" });
    else data.title = title;
  }

  if (body.service !== undefined) {
    const service = readText(body.service);
    if (!service) errors.push({ field: "service", message: "Service is required" });
    else if (service.length < 2) errors.push({ field: "service", message: "Service must be at least 2 characters" });
    else if (service.length > MAX_SERVICE_LENGTH) errors.push({ field: "service", message: "Service must be 60 characters or fewer" });
    else data.service = service;
  }

  if (body.description !== undefined) {
    const description = readText(body.description);
    if (!description) errors.push({ field: "description", message: "Description is required" });
    else if (description.length > MAX_DESCRIPTION_LENGTH) errors.push({ field: "description", message: "Description must be 1000 characters or fewer" });
    else data.description = description;
  }

  if (body.severity !== undefined) {
    if (!SEVERITIES.includes(body.severity)) {
      errors.push({ field: "severity", message: "Severity must be one of P1, P2, P3 or P4" });
    } else {
      data.severity = body.severity;
    }
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      errors.push({ field: "status", message: "Status must be Open, Investigating or Resolved" });
    } else {
      data.status = body.status;
    }
  }

  if (body.assignee !== undefined) {
    if (typeof body.assignee !== "string") {
      errors.push({ field: "assignee", message: "Assignee must be text" });
    } else {
      const assignee = body.assignee.trim();
      if (assignee.length > MAX_ASSIGNEE_LENGTH) {
        errors.push({ field: "assignee", message: "Assignee must be 60 characters or fewer" });
      } else {
        data.assignee = assignee || "Unassigned";
      }
    }
  }

  if (errors.length > 0) throw validationError(errors);
  return data;
};

export const validateNote = (body = {}) => {
  const errors = [];
  const text = readText(body.text);

  if (!text) errors.push({ field: "text", message: "Note text is required" });
  else if (text.length > MAX_NOTE_LENGTH) errors.push({ field: "text", message: "Note must be 500 characters or fewer" });

  let author = "On-Call Engineer";
  if (isProvided(body.author)) {
    if (typeof body.author !== "string") {
      errors.push({ field: "author", message: "Author must be text" });
    } else {
      const trimmedAuthor = body.author.trim();
      if (trimmedAuthor.length > MAX_AUTHOR_LENGTH) {
        errors.push({ field: "author", message: "Author must be 60 characters or fewer" });
      } else if (trimmedAuthor) {
        author = trimmedAuthor;
      }
    }
  }

  if (errors.length > 0) throw validationError(errors);
  return { text, author };
};

const parsePositiveInt = (value, fallback) => {
  if (value === undefined || value === null || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return parsed;
};

export const parseIncidentQuery = (query = {}) => {
  const errors = [];

  const search = typeof query.search === "string" ? query.search.trim().slice(0, MAX_SEARCH_LENGTH) : "";

  let severity = "ALL";
  if (isProvided(query.severity) && query.severity !== "" && query.severity !== "ALL") {
    if (!SEVERITIES.includes(query.severity)) {
      errors.push({ field: "severity", message: "Severity filter must be ALL, P1, P2, P3 or P4" });
    } else {
      severity = query.severity;
    }
  }

  let status = "ALL";
  if (isProvided(query.status) && query.status !== "" && query.status !== "ALL") {
    if (!STATUSES.includes(query.status)) {
      errors.push({ field: "status", message: "Status filter must be ALL, Open, Investigating or Resolved" });
    } else {
      status = query.status;
    }
  }

  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);

  if (errors.length > 0) throw validationError(errors);
  return { search, severity, status, page, limit };
};
