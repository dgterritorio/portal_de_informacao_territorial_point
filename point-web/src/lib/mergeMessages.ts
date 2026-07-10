/**
 * Deep-merge two i18n message objects so that namespaces present in
 * `incoming` replace the same keys in `existing`, but namespaces **only**
 * in `existing` are preserved.
 *
 * This prevents a page that loads a subset of namespaces from wiping out
 * the rest during client-side transitions — the root cause of the
 * "flash-of-keys" race condition after a cache flush.
 */
export function mergeMessages(
  existing: Record<string, unknown> | undefined,
  incoming: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const base: Record<string, unknown> = existing ? { ...existing } : {};
  if (!incoming) return base;
  for (const key of Object.keys(incoming)) {
    // If both sides are plain objects, merge recursively; otherwise incoming wins.
    const existingVal = base[key];
    const incomingVal = incoming[key];
    if (
      existingVal &&
      typeof existingVal === 'object' &&
      !Array.isArray(existingVal) &&
      incomingVal &&
      typeof incomingVal === 'object' &&
      !Array.isArray(incomingVal)
    ) {
      base[key] = mergeMessages(
        existingVal as Record<string, unknown>,
        incomingVal as Record<string, unknown>,
      );
    } else {
      base[key] = incomingVal;
    }
  }
  return base;
}