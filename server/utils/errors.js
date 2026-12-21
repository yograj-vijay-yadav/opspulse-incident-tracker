export class HttpError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    if (Array.isArray(errors) && errors.length > 0) {
      this.errors = errors;
    }
  }
}

export const validationError = (errors, message = "Validation failed") =>
  new HttpError(400, message, errors);
