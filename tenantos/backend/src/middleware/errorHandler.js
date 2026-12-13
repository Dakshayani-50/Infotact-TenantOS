import ApiError from '../utils/ApiError.js';

// Runs when no route matched. Passes a 404 to the error handler below.
export function notFound(req, res, next) {
  next(new ApiError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// The ONE place where every error becomes a JSON response, always in the same shape:
//   { success: false, message, errors?, code? }
// Unexpected errors never leak their details to the client (only to the server log).
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const isProduction = process.env.NODE_ENV === 'production';
  let status = 500;
  let message = 'Something went wrong on the server.';
  let errors;
  let code;

  if (err instanceof ApiError) {
    ({ status, message, errors, code } = err);
  } else if (err?.name === 'ValidationError' && err.errors) {
    // Mongoose schema validation
    status = 422;
    message = 'Validation failed.';
    errors = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
  } else if (err?.name === 'CastError') {
    // e.g. an invalid ObjectId in the URL
    status = 400;
    message = `Invalid value for "${err.path}".`;
  } else if (err?.code === 11000) {
    // MongoDB duplicate key (unique index)
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0];
    message = field ? `A record with this ${field} already exists.` : 'This record already exists.';
  } else if (err?.name === 'TokenExpiredError') {
    status = 401;
    message = 'Your session has expired. Please sign in again.';
    code = 'TOKEN_EXPIRED';
  } else if (err?.name === 'JsonWebTokenError' || err?.name === 'NotBeforeError') {
    status = 401;
    message = 'Invalid authentication token.';
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'The request body is not valid JSON.';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    message = 'The request body is too large.';
  }

  if (status >= 500) console.error(err);

  res.status(status).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(code ? { code } : {}),
    ...(!isProduction && status >= 500 ? { stack: err?.stack } : {}),
  });
}
