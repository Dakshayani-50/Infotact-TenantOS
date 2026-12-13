// Month bucket helpers for the growth charts. Everything is calculated in UTC so results
// do not depend on the server's time zone.

export const startOfMonthUTC = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
export const addMonthsUTC = (d, n) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
export const monthKey = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
export const monthLabel = (d) => d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
export const rangeToMonths = (range) => ({ '3m': 3, '6m': 6, '12m': 12 })[range] || 12;

// One bucket per calendar month from the month of `from` to the month of `to` (inclusive).
export function buildMonthBuckets(from, to) {
  const buckets = [];
  let cursor = startOfMonthUTC(from);
  const last = startOfMonthUTC(to);
  while (cursor <= last) {
    const end = addMonthsUTC(cursor, 1);
    buckets.push({ key: monthKey(cursor), month: monthLabel(cursor), start: cursor, end });
    cursor = end;
  }
  return buckets;
}

// countsByKey: { '2026-03': 4, ... } (months with no records may be missing)
// baseCount: how many records existed before the first bucket (so "cumulative" is a true total)
export function fillSeries(buckets, countsByKey, baseCount = 0) {
  let running = baseCount;
  return buckets.map((b) => {
    const count = countsByKey[b.key] || 0;
    running += count;
    return { key: b.key, month: b.month, count, cumulative: running };
  });
}
