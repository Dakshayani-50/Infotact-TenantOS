// An error we throw on purpose. The error handler turns it into a clean JSON response.
export default class ApiError extends Error {
  constructor(message, status = 400, errors = undefined, code = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors; // field-level messages, e.g. { email: 'Enter a valid email.' }
    this.code = code; // machine-readable code, e.g. 'PENDING_APPROVAL'
  }
}
