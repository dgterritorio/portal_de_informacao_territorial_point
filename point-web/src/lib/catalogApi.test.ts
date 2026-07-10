import { describe, it, expect } from 'vitest';
import { mapRolesToPersona, getPersonaFromUser, SELECTABLE_PERSONAS } from './catalogApi';

describe('catalogApi', () => {
  describe('mapRolesToPersona', () => {
    it('should return GOVERNMENT for GOVERNMENT role (uppercase)', () => {
      expect(mapRolesToPersona(['GOVERNMENT'])).toBe('GOVERNMENT');
    });

    it('should return GOVERNMENT for government role (lowercase)', () => {
      expect(mapRolesToPersona(['government'])).toBe('GOVERNMENT');
    });

    it('should return GOVERNMENT for ADMIN role', () => {
      expect(mapRolesToPersona(['ADMIN'])).toBe('GOVERNMENT');
    });

    it('should return RESEARCHER for RESEARCHER role (uppercase)', () => {
      expect(mapRolesToPersona(['RESEARCHER'])).toBe('RESEARCHER');
    });

    it('should return RESEARCHER for researcher role (lowercase)', () => {
      expect(mapRolesToPersona(['researcher'])).toBe('RESEARCHER');
    });

    it('should return BUSINESS for BUSINESS role (uppercase)', () => {
      expect(mapRolesToPersona(['BUSINESS'])).toBe('BUSINESS');
    });

    it('should return BUSINESS for business role (lowercase)', () => {
      expect(mapRolesToPersona(['business'])).toBe('BUSINESS');
    });

    it('should return EDUCATION for EDUCATION role (uppercase)', () => {
      expect(mapRolesToPersona(['EDUCATION'])).toBe('EDUCATION');
    });

    it('should return EDUCATION for education role (lowercase)', () => {
      expect(mapRolesToPersona(['education'])).toBe('EDUCATION');
    });

    it('should return PUBLIC for empty roles array', () => {
      expect(mapRolesToPersona([])).toBe('PUBLIC');
    });

    it('should return PUBLIC for unknown roles', () => {
      expect(mapRolesToPersona(['UNKNOWN_ROLE'])).toBe('PUBLIC');
    });

    it('should prioritize GOVERNMENT over other roles', () => {
      expect(mapRolesToPersona(['RESEARCHER', 'GOVERNMENT'])).toBe('GOVERNMENT');
    });

    it('should prioritize ADMIN over RESEARCHER', () => {
      expect(mapRolesToPersona(['RESEARCHER', 'ADMIN'])).toBe('GOVERNMENT');
    });

    it('should prioritize RESEARCHER over BUSINESS', () => {
      expect(mapRolesToPersona(['BUSINESS', 'RESEARCHER'])).toBe('RESEARCHER');
    });

    it('should prioritize BUSINESS over EDUCATION', () => {
      expect(mapRolesToPersona(['EDUCATION', 'BUSINESS'])).toBe('BUSINESS');
    });

    it('should return PUBLIC when only EDUCATION-like unrelated role exists', () => {
      expect(mapRolesToPersona(['some-other-role'])).toBe('PUBLIC');
    });
  });

  describe('getPersonaFromUser', () => {
    it('should return undefined for null user', () => {
      expect(getPersonaFromUser(null)).toBeUndefined();
    });

    it('should return undefined for user with empty roles', () => {
      expect(getPersonaFromUser({ roles: [] })).toBeUndefined();
    });

    it('should return mapped persona for user with GOVERNMENT role', () => {
      expect(getPersonaFromUser({ roles: ['GOVERNMENT'] })).toBe('GOVERNMENT');
    });

    it('should return mapped persona for user with RESEARCHER role', () => {
      expect(getPersonaFromUser({ roles: ['RESEARCHER'] })).toBe('RESEARCHER');
    });

    it('should return mapped persona for user with BUSINESS role', () => {
      expect(getPersonaFromUser({ roles: ['BUSINESS'] })).toBe('BUSINESS');
    });

    it('should return mapped persona for user with EDUCATION role', () => {
      expect(getPersonaFromUser({ roles: ['EDUCATION'] })).toBe('EDUCATION');
    });

    it('should return PUBLIC for user with only unknown roles', () => {
      expect(getPersonaFromUser({ roles: ['UNKNOWN'] })).toBe('PUBLIC');
    });
  });

  describe('SELECTABLE_PERSONAS', () => {
    it('should not include ALL persona', () => {
      expect(SELECTABLE_PERSONAS).not.toContain('ALL');
    });

    it('should include PUBLIC persona', () => {
      expect(SELECTABLE_PERSONAS).toContain('PUBLIC');
    });

    it('should include GOVERNMENT persona', () => {
      expect(SELECTABLE_PERSONAS).toContain('GOVERNMENT');
    });

    it('should include RESEARCHER persona', () => {
      expect(SELECTABLE_PERSONAS).toContain('RESEARCHER');
    });

    it('should include BUSINESS persona', () => {
      expect(SELECTABLE_PERSONAS).toContain('BUSINESS');
    });

    it('should include EDUCATION persona', () => {
      expect(SELECTABLE_PERSONAS).toContain('EDUCATION');
    });

    it('should have exactly 5 selectable personas', () => {
      expect(SELECTABLE_PERSONAS).toHaveLength(5);
    });
  });
});