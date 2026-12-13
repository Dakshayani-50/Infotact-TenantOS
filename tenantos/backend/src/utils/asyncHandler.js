// Express 4 does not catch errors from async functions. This wrapper forwards them to the error handler.
export default (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
