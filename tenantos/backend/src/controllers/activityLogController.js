import asyncHandler from '../utils/asyncHandler.js';
import * as u from '../services/userQueries.js';
import { createActivityLogHandlers } from './activityLogHandlers.js';

const h = createActivityLogHandlers({ listLogs: u.listLogs });

export const list = asyncHandler(h.list);
