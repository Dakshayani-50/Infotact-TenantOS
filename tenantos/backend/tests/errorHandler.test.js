import test from 'node:test';
import assert from 'node:assert/strict';
import ApiError from '../src/utils/ApiError.js';
import { errorHandler, notFound } from '../src/middleware/errorHandler.js';

// A tiny fake of Express's `res`, so we can see what would be sent.
function run(err) {
  const out = {};
  const res = {
    status(s) { out.status = s; return this; },
    json(b) { out.body = b; return this; },
  };
  const original = console.error;
  console.error = () => {}; // keep test output clean for expected 500s
  try { errorHandler(err, {}, res, () => {}); } finally { console.error = original; }
  return out;
}

test('ApiError keeps its status, message, field errors and code', () => {
  const { status, body } = run(new ApiError('Validation failed.', 422, { email: 'Enter a valid email.' }, 'BAD_INPUT'));
  assert.equal(status, 422);
  assert.deepEqual(body, { success: false, message: 'Validation failed.', errors: { email: 'Enter a valid email.' }, code: 'BAD_INPUT' });
});

test('notFound produces a 404 ApiError naming the route', () => {
  let passed;
  notFound({ method: 'GET', originalUrl: '/nope' }, {}, (e) => { passed = e; });
  assert.equal(passed.status, 404);
  assert.match(passed.message, /GET \/nope/);
});

test('Mongoose validation errors become 422 with per-field messages', () => {
  const err = Object.assign(new Error('x'), { name: 'ValidationError', errors: { name: { message: 'Name is required.' } } });
  const { status, body } = run(err);
  assert.equal(status, 422);
  assert.deepEqual(body.errors, { name: 'Name is required.' });
});

test('invalid ObjectId (CastError) becomes 400', () => {
  const { status, body } = run(Object.assign(new Error('x'), { name: 'CastError', path: '_id' }));
  assert.equal(status, 400);
  assert.match(body.message, /_id/);
});

test('duplicate key becomes 409 and names the field', () => {
  const { status, body } = run(Object.assign(new Error('E11000'), { code: 11000, keyPattern: { subdomain: 1 } }));
  assert.equal(status, 409);
  assert.match(body.message, /subdomain/);
});

test('JWT errors become 401', () => {
  assert.equal(run(Object.assign(new Error('x'), { name: 'JsonWebTokenError' })).status, 401);
  const expired = run(Object.assign(new Error('x'), { name: 'TokenExpiredError' }));
  assert.equal(expired.status, 401);
  assert.equal(expired.body.code, 'TOKEN_EXPIRED');
});

test('malformed JSON body becomes 400', () => {
  assert.equal(run(Object.assign(new Error('x'), { type: 'entity.parse.failed' })).status, 400);
});

test('unexpected errors become a generic 500 and never leak internal details', () => {
  const { status, body } = run(new Error('connection string mongodb://user:secret@host failed'));
  assert.equal(status, 500);
  assert.equal(body.message, 'Something went wrong on the server.');
  assert.ok(!JSON.stringify(body.message).includes('secret'));
});

test('stack traces are hidden in production', () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    assert.equal('stack' in run(new Error('boom')).body, false);
  } finally {
    process.env.NODE_ENV = previous;
  }
});
