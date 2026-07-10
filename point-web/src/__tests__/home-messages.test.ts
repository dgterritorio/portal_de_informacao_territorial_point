// @vitest-environment node
import { describe, it, expect } from 'vitest';
import ptMessages from '@/messages/pt.json';
import enMessages from '@/messages/en.json';

describe('Home page i18n messages', () => {
  describe('tagline key', () => {
    it('exists in Portuguese messages with the correct value', () => {
      expect(ptMessages.home).toBeDefined();
      expect(ptMessages.home.tagline).toBe(
        'Explore o Portal de Informação Territorial',
      );
    });

    it('exists in English messages with the correct value', () => {
      expect(enMessages.home).toBeDefined();
      expect(enMessages.home.tagline).toBe(
        'Explore the Territorial Information Portal',
      );
    });
  });

  describe('subtitle key is preserved', () => {
    it('Portuguese subtitle remains unchanged', () => {
      expect(ptMessages.home.subtitle).toBe(
        'Bem-vindo à Direção-Geral do Território',
      );
    });

    it('English subtitle remains unchanged', () => {
      expect(enMessages.home.subtitle).toBe(
        'Welcome to the Direcção-Geral do Território',
      );
    });
  });
});
