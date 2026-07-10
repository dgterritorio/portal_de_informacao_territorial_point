/**
 * Utility functions for AgoraHeaderPoint — extracted for testability.
 */

/**
 * Determines whether a nav item should be marked as active
 * based on the current pathname.
 *
 * - The home path ("/") matches only when the pathname is exactly "/"
 * - Any other path matches when the pathname starts with it
 */
export const isActivePath = (pathname: string, path: string): boolean => {
  if (path === '/') return pathname === '/';
  return pathname.startsWith(path);
};

/**
 * Returns Tailwind classes for a navigation item outer element (link / button).
 * No border here — the active indicator lives on the inner text span via navTextClass.
 */
export const navItemClass = (active: boolean, floating: boolean): string => {
  const base =
    'flex items-center h-[90px] px-2 text-sm font-medium uppercase tracking-wide whitespace-nowrap transition-colors duration-200';
  if (floating) {
    return `${base} ${
      active
        ? 'text-white'
        : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]'
    }`;
  }
  return `${base} ${active ? 'text-white' : 'text-white hover:text-white'}`;
};

/**
 * Returns classes for the inner <span> that wraps the nav item text.
 * The border-b-2 active indicator sits directly under the text.
 */
export const navTextClass = (active: boolean): string =>
  `border-b-2 pt-1 pb-0.5 transition-colors duration-200 ${active ? 'border-white' : 'border-transparent'}`;
