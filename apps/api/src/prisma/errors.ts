/** v8 updateFirst/deleteFirst return null when no row matched; v7 update/delete threw. */
export function requireRow<T>(row: T | null, message = 'Record not found'): T {
  if (row === null) throw new Error(message);
  return row;
}
