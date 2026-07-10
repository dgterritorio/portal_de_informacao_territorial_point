import {DgtNavItem} from '@/hooks/useDgtNavigation';

/**
 * Display title of the DGT menu item that points back to this portal.
 *
 * The DGT website added a "Point" entry as the first item of its main menu,
 * linking to the same portal this app is running on. We detect it by title so
 * it can be rendered as an internal link instead of opening a new tab.
 */
export const PORTAL_NAV_TITLE = 'Point';

/**
 * Hosts considered to be the portal itself. Any DGT nav item whose URL resolves
 * to one of these hosts (including subdomains) is treated as a self-reference
 * and routed internally. This is a safety net for when a translation provider
 * renames the brand title — the host still identifies the portal.
 */
export const PORTAL_HOSTS = ['point.dgterritorio.gov.pt'] as const;

/**
 * Determines whether a DGT nav item should be treated as an internal link to
 * the portal home page rather than an external link opened in a new tab.
 *
 * An item matches when **either** signal is true:
 * 1. Its title equals {@link PORTAL_NAV_TITLE} (case-insensitive, trimmed).
 * 2. Its URL host is one of {@link PORTAL_HOSTS} (exact match or subdomain).
 *
 * Malformed or empty URLs never throw — they simply fail the host check.
 *
 * @param item the DGT navigation item to inspect.
 * @returns `true` when the item should route internally to `/`.
 */
export function isPortalHomeLink(item: DgtNavItem): boolean {
  const titleMatches =
    item.title?.trim().toLowerCase() === PORTAL_NAV_TITLE.toLowerCase();

  if (titleMatches) {
    return true;
  }

  return hasPortalHost(item.url);
}

/**
 * Returns `true` when the given URL's host is one of the portal hosts or a
 * subdomain of one. Never throws on malformed input.
 */
function hasPortalHost(url: string | undefined): boolean {
  if (!url) {
    return false;
  }

  let host: string | null;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return false;
  }

  return PORTAL_HOSTS.some(
    portalHost => host === portalHost || host.endsWith(`.${portalHost}`)
  );
}
