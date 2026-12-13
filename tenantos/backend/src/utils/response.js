// One response format for the whole API:
//   success: { success: true,  data, meta? }
//   failure: { success: false, message, errors?, code? }
export const ok = (res, data, meta, status = 200) =>
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
