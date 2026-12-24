import ApiError from './ApiError.js';
import { cleanString, oneOf, parseIsoDate } from './validators.js';
import { addMonthsUTC, startOfMonthUTC, buildMonthBuckets, rangeToMonths } from './months.js';

export const MAX_BUCKETS = 36;
const DAY = 24 * 60 * 60 * 1000;

// Analytics range. Two forms:
//   ?range=3m|6m|12m                 -> the last N calendar months including this one (default 12m)
//   ?from=YYYY-MM-DD&to=YYYY-MM-DD   -> exact days (inclusive), at most 36 months wide
// Returns exact `from`/`to` instants plus the month buckets for the charts.
export function resolveRange(query = {}, now = new Date()) {
  const rawFrom = cleanString(query.from, { max: 10 });
  const rawTo = cleanString(query.to, { max: 10 });

  let from;
  let to;
  let key;
  if (rawFrom || rawTo) {
    const f = parseIsoDate(rawFrom);
    const t = parseIsoDate(rawTo);
    const errors = {};
    if (!f) errors.from = 'Use the format YYYY-MM-DD.';
    if (!t) errors.to = 'Use the format YYYY-MM-DD.';
    if (f && t && f > t) errors.to = 'The end date must not be before the start date.';
    if (Object.keys(errors).length) throw new ApiError('Validation failed.', 422, errors);
    from = f;
    to = new Date(t.getTime() + DAY - 1); // last millisecond of the end day
    key = 'custom';
  } else {
    key = oneOf(cleanString(query.range, { max: 4 }), ['3m', '6m', '12m'], '12m');
    from = addMonthsUTC(startOfMonthUTC(now), -(rangeToMonths(key) - 1));
    to = now;
  }

  const buckets = buildMonthBuckets(from, to);
  if (buckets.length > MAX_BUCKETS) {
    throw new ApiError('Validation failed.', 422, { to: `The range may span at most ${MAX_BUCKETS} months.` });
  }
  return { key, from, to, buckets };
}
