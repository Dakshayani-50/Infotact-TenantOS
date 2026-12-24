import { ok } from '../utils/response.js';
import { buildMeta } from '../utils/pagination.js';
import { logDto } from '../utils/dto.js';
import { buildLogQuery, LOG_ACTIONS } from '../utils/logQuery.js';

export function createActivityLogHandlers({ listLogs }) {
  // GET /activity-logs?search=&action=&from=&to=&page=&limit=   (newest first)
  const list = async (req, res) => {
    const q = buildLogQuery(req.query); // throws 422 for bad dates
    const { rows, total } = await listLogs(q);
    return ok(res, rows.map(logDto), { ...buildMeta(q.page, q.limit, total), actions: LOG_ACTIONS });
  };
  return { list };
}
