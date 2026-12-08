export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function sendError(res, status, error, code) {
  return res.status(status).json({ error, ...(code ? { code } : {}) });
}

export function sendZodError(res, result) {
  const issue = result.error.issues[0];
  return res.status(400).json({
    error: issue?.message || 'Please check the information you entered.',
    field: issue?.path?.join('.') || undefined,
  });
}
