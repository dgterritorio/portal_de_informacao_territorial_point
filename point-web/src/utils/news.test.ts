import { describe, it, expect } from 'vitest';
import { extractFirstParagraph, hasMultipleParagraphs, formatDate, buildImageUrl, NEWS_IMAGE_WIDTH, NEWS_IMAGE_HEIGHT } from './news';

describe('NEWS_IMAGE_WIDTH / NEWS_IMAGE_HEIGHT constants', () => {
  it('should export NEWS_IMAGE_WIDTH as 470', () => {
    expect(NEWS_IMAGE_WIDTH).toBe(470);
  });

  it('should export NEWS_IMAGE_HEIGHT as 390', () => {
    expect(NEWS_IMAGE_HEIGHT).toBe(390);
  });

  it('should have an aspect ratio matching 47/39', () => {
    expect(NEWS_IMAGE_WIDTH / NEWS_IMAGE_HEIGHT).toBeCloseTo(47 / 39, 10);
  });
});

describe('formatDate', () => {
  it('returns empty string for falsy input', () => {
    expect(formatDate('')).toBe('');
  });

  it('formats a valid ISO date string', () => {
    const result = formatDate('2025-01-15');
    expect(result).toContain('2025');
  });
});

describe('buildImageUrl', () => {
  it('returns undefined for undefined input', () => {
    expect(buildImageUrl(undefined, 'https://api.example.com')).toBeUndefined();
  });

  it('returns absolute URL unchanged', () => {
    expect(buildImageUrl('https://example.com/img.jpg', 'https://api.example.com')).toBe(
      'https://example.com/img.jpg',
    );
  });

  it('prefixes relative URL with apiBaseUrl', () => {
    expect(buildImageUrl('/images/photo.jpg', 'https://api.example.com')).toBe(
      'https://api.example.com/images/photo.jpg',
    );
  });
});

describe('extractFirstParagraph', () => {
  it('returns null for null input', () => {
    expect(extractFirstParagraph(null)).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(extractFirstParagraph('')).toBeNull();
  });

  it('returns the content of the first <p> tag', () => {
    const html = '<p>First paragraph content</p><p>Second paragraph</p>';
    expect(extractFirstParagraph(html)).toBe('First paragraph content');
  });

  it('returns the only paragraph when there is one', () => {
    const html = '<p>Single paragraph</p>';
    expect(extractFirstParagraph(html)).toBe('Single paragraph');
  });

  it('handles <p> tags with attributes', () => {
    const html = '<p class="lead" style="color:red">Styled paragraph</p><p>Another</p>';
    expect(extractFirstParagraph(html)).toBe('Styled paragraph');
  });

  it('returns null when no <p> tag is present', () => {
    const html = '<div>No paragraphs here</div><span>Just spans</span>';
    expect(extractFirstParagraph(html)).toBeNull();
  });

  it('handles multi-line HTML with newlines inside paragraph', () => {
    const html = '<p>Line one\nLine two</p><p>Second</p>';
    expect(extractFirstParagraph(html)).toBe('Line one\nLine two');
  });

  it('handles nested tags inside the first paragraph', () => {
    const html = '<p>Text with <strong>bold</strong> and <em>italic</em></p><p>Second</p>';
    expect(extractFirstParagraph(html)).toBe('Text with <strong>bold</strong> and <em>italic</em>');
  });
});

describe('hasMultipleParagraphs', () => {
  it('returns false for null input', () => {
    expect(hasMultipleParagraphs(null)).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(hasMultipleParagraphs('')).toBe(false);
  });

  it('returns false for a single paragraph', () => {
    expect(hasMultipleParagraphs('<p>Only one paragraph</p>')).toBe(false);
  });

  it('returns true for two paragraphs', () => {
    expect(hasMultipleParagraphs('<p>First</p><p>Second</p>')).toBe(true);
  });

  it('returns true for three or more paragraphs', () => {
    expect(hasMultipleParagraphs('<p>A</p><p>B</p><p>C</p>')).toBe(true);
  });

  it('returns false when no <p> tags are present', () => {
    expect(hasMultipleParagraphs('<div>No paragraphs</div>')).toBe(false);
  });

  it('returns true for paragraphs with attributes', () => {
    expect(hasMultipleParagraphs('<p class="a">One</p><p class="b">Two</p>')).toBe(true);
  });
});
