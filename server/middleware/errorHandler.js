export const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

const buildMongooseErrors = (err) =>
  Object.values(err.errors || {}).map((fieldError) => ({
    field: fieldError.path || "field",
    message: fieldError.message,
  }));

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let statusCode =
    err.statusCode || err.status || (res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || "Internal Server Error";
  let errors = Array.isArray(err.errors) && err.errors.length > 0 ? err.errors : undefined;

  if (err.name === "HttpError") {
    // Structured errors from utils/errors.js already include statusCode and details.
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid identifier format";
    errors = [{ field: err.path || "id", message: "Invalid identifier" }];
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = buildMongooseErrors(err);
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON body";
    errors = [{ field: "body", message: "Request body must be valid JSON" }];
  } else if (statusCode >= 500) {
    if (process.env.NODE_ENV !== "test") {
      console.error("Unexpected server error:", err);
    }
    message = "Internal Server Error";
    errors = undefined;
  }

  const payload = { success: false, message };
  if (statusCode >= 500) {
    payload.message = "Internal Server Error";
  }
  if (errors) payload.errors = errors;

  res.status(statusCode).json(payload);
};
