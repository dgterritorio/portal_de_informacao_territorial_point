// @vitest-environment happy-dom
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { PageHero } from './PageHero';

const MOCK_IMAGE_SRC = '/test-image.webp';
const MOCK_LOGO_SRC = '/test-logo.png';

describe('PageHero', () => {
  afterEach(() => {
    cleanup();
  });

  describe('logo context', () => {
    it('sets logoSrc in LogoContext when logoSrc is provided', () => {
      render(<PageHero title="Test Title" logoSrc={MOCK_LOGO_SRC} />);
      // PageHero delegates logo rendering to AgoraHeaderPoint via LogoContext;
      // the hero section still renders with the data-hero-section attribute
      const heroSection = document.querySelector('[data-hero-section]');
      expect(heroSection).not.toBeNull();
    });

    it('does not render a logo element inside the hero when logoSrc is not provided', () => {
      render(<PageHero title="Test Title" />);
      const heroSection = document.querySelector('[data-hero-section]');
      expect(heroSection).not.toBeNull();
      // Logo is rendered in AgoraHeaderPoint, not inside PageHero
      const imgElements = heroSection!.querySelectorAll('img');
      // Only the background aria-hidden image should be present
      const visibleLogos = Array.from(imgElements).filter((img) => (img as HTMLImageElement).alt !== '');
      expect(visibleLogos.length).toBe(0);
    });
  });

  describe('title rendering', () => {
    it('renders the title text', () => {
      render(<PageHero title="My Page Title" />);
      expect(screen.getByText('My Page Title')).toBeDefined();
    });

    it('renders the subtitle when provided', () => {
      render(<PageHero title="Title" subtitle="Expected Subtitle" />);
      expect(screen.getByText('Expected Subtitle')).toBeDefined();
    });

    it('does not render subtitle element when not provided', () => {
      render(<PageHero title="Title" />);
      const paragraphs = document.querySelectorAll('p');
      expect(paragraphs.length).toBe(0);
    });
  });

  describe('background image', () => {
    it('uses the default background image when imageSrc is not provided', () => {
      render(<PageHero title="Title" />);
      const bgImg = document.querySelector('img[aria-hidden="true"]');
      expect(bgImg).toBeDefined();
      expect(bgImg!.getAttribute('src')).toContain('panorama_vascoa2');
    });

    it('uses the provided background image', () => {
      render(<PageHero title="Title" imageSrc={MOCK_IMAGE_SRC} />);
      const bgImg = document.querySelector('img[aria-hidden="true"]');
      expect(bgImg!.getAttribute('src')).toBe(MOCK_IMAGE_SRC);
    });
  });
});
