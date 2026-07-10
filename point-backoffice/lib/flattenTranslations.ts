/**
 * Converts between the nested message-tree shape used by next-intl catalogs
 * (e.g. `{ nav: { home: 'Início' } }`) and a flat dot-path map
 * (e.g. `{ 'nav.home': 'Início' }`) that the structured translation editor
 * can render as a searchable list of rows.
 *
 * Only string leaves are handled — arrays and other scalar types aren't
 * editable as plain text and are intentionally skipped by `flattenStringLeaves`.
 */

export function flattenStringLeaves(value: unknown, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return result;
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof child === 'string') {
      result[path] = child;
    } else if (child && typeof child === 'object' && !Array.isArray(child)) {
      Object.assign(result, flattenStringLeaves(child, path));
    }
  }
  return result;
}

export function unflattenStringLeaves(flat: Record<string, string>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [path, value] of Object.entries(flat)) {
    const segments = path.split('.');
    let node = result;
    for (let i = 0; i < segments.length - 1; i++) {
      const segment = segments[i];
      const existing = node[segment];
      if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
        node[segment] = {};
      }
      node = node[segment] as Record<string, unknown>;
    }
    node[segments[segments.length - 1]] = value;
  }
  return result;
}
