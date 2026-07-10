import {describe, it, expect} from 'vitest';
import {
  isPortalHomeLink,
  PORTAL_NAV_TITLE,
  PORTAL_HOSTS,
} from './dgtNav';
import {DgtNavItem} from '@/hooks/useDgtNavigation';

function item(title: string, url: string): DgtNavItem {
  return {title, url};
}

describe('dgtNav', () => {
  describe('isPortalHomeLink', () => {
    it('matches the portal title exactly', () => {
      expect(isPortalHomeLink(item(PORTAL_NAV_TITLE, 'https://example.com'))).toBe(true);
    });

    it('matches the portal title case-insensitively', () => {
      expect(isPortalHomeLink(item('point', 'https://example.com'))).toBe(true);
      expect(isPortalHomeLink(item('POINT', 'https://example.com'))).toBe(true);
    });

    it('matches the portal title ignoring surrounding whitespace', () => {
      expect(isPortalHomeLink(item('  Point  ', 'https://example.com'))).toBe(true);
    });

    it('matches when the URL host is a portal host', () => {
      expect(isPortalHomeLink(item('Other', `https://${PORTAL_HOSTS[0]}`))).toBe(true);
    });

    it('matches when the URL host is a subdomain of a portal host', () => {
      expect(isPortalHomeLink(item('Other', `https://en.${PORTAL_HOSTS[0]}/page`))).toBe(true);
    });

    it('does not match a non-portal title with a non-portal URL', () => {
      expect(isPortalHomeLink(item('Atividades', 'https://www.dgterritorio.gov.pt'))).toBe(false);
    });

    it('does not match a look-alike host that is not a subdomain', () => {
      expect(isPortalHomeLink(item('Other', 'https://notpoint.dgterritorio.gov.pt'))).toBe(false);
    });

    it('does not match a host that merely ends with the portal host string', () => {
      expect(isPortalHomeLink(item('Other', 'https://evil-point.dgterritorio.gov.pt'))).toBe(false);
    });

    it('returns false for a malformed URL even when the title does not match', () => {
      expect(isPortalHomeLink(item('Other', 'not-a-url'))).toBe(false);
      expect(isPortalHomeLink(item('Other', 'http://'))).toBe(false);
    });

    it('returns false for an empty URL when the title does not match', () => {
      expect(isPortalHomeLink(item('Other', ''))).toBe(false);
    });

    it('returns false for an undefined URL when the title does not match', () => {
      expect(isPortalHomeLink({title: 'Other', url: undefined as unknown as string})).toBe(false);
    });
  });
});
