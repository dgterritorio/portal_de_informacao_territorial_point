import { describe, it, expect } from 'vitest';
import { sanitizeHtml } from './sanitize';

describe('sanitizeHtml', () => {
  it('should return empty string for empty input', () => {
    expect(sanitizeHtml('')).toBe('');
  });

  it('should preserve allowed heading tags', () => {
    const input = '<h1>Title</h1><h2>Subtitle</h2>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<h1>Title</h1>');
    expect(result).toContain('<h2>Subtitle</h2>');
  });

  it('should preserve paragraph tags', () => {
    const input = '<p>Hello World</p>';
    expect(sanitizeHtml(input)).toContain('<p>Hello World</p>');
  });

  it('should preserve list tags', () => {
    const input = '<ul><li>Item 1</li></ul><ol><li>Item 2</li></ol>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<ul>');
    expect(result).toContain('<li>');
    expect(result).toContain('<ol>');
  });

  it('should preserve anchor tags with href', () => {
    const input = '<a href="https://example.com" target="_blank" rel="noopener">Link</a>';
    const result = sanitizeHtml(input);
    expect(result).toContain('href="https://example.com"');
    expect(result).toContain('target="_blank"');
    expect(result).toContain('Link');
  });

  it('should preserve image tags with src and alt', () => {
    const input = '<img src="image.png" alt="description" width="100" height="50">';
    const result = sanitizeHtml(input);
    expect(result).toContain('src="image.png"');
    expect(result).toContain('alt="description"');
  });

  it('should preserve table tags', () => {
    const input = '<table><thead><tr><th>Header</th></tr></thead><tbody><tr><td>Cell</td></tr></tbody></table>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<table>');
    expect(result).toContain('<th>Header</th>');
    expect(result).toContain('<td>Cell</td>');
  });

  it('should preserve formatting tags (strong, em, b, i)', () => {
    const input = '<strong>Bold</strong> <em>Italic</em> <b>Bold2</b> <i>Italic2</i>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<strong>Bold</strong>');
    expect(result).toContain('<em>Italic</em>');
    expect(result).toContain('<b>Bold2</b>');
    expect(result).toContain('<i>Italic2</i>');
  });

  it('should strip script tags', () => {
    const input = '<script>alert("xss")</script><p>Safe</p>';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('<script');
    expect(result).not.toContain('alert');
    expect(result).toContain('<p>Safe</p>');
  });

  it('should strip iframe tags', () => {
    const input = '<iframe src="evil.html"></iframe><p>Safe</p>';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('<iframe');
    expect(result).toContain('<p>Safe</p>');
  });

  it('should strip onclick event handlers', () => {
    const input = '<p onclick="alert(\'xss\')">Click me</p>';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('onclick');
    expect(result).toContain('Click me');
  });

  it('should strip onerror event handlers from images', () => {
    const input = '<img src="x" onerror="alert(\'xss\')" alt="test">';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('onerror');
  });

  it('should strip javascript: protocol from href', () => {
    const input = '<a href="javascript:alert(\'xss\')">Click</a>';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('javascript:');
  });

  it('should preserve blockquote and pre/code tags', () => {
    const input = '<blockquote>Quote</blockquote><pre><code>code here</code></pre>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<blockquote>');
    expect(result).toContain('<pre>');
    expect(result).toContain('<code>');
  });

  it('should preserve div and span tags', () => {
    const input = '<div class="container"><span class="text">Content</span></div>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<div');
    expect(result).toContain('<span');
    expect(result).toContain('Content');
  });

  it('should preserve style attribute on allowed tags', () => {
    const input = '<p style="color: red;">Styled text</p>';
    const result = sanitizeHtml(input);
    expect(result).toContain('style="color: red;"');
  });

  it('should strip data attributes when ALLOW_DATA_ATTR is false', () => {
    const input = '<div data-custom="value">Content</div>';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('data-custom');
  });

  it('should handle plain text without any HTML', () => {
    const input = 'Just plain text without any markup';
    expect(sanitizeHtml(input)).toBe(input);
  });
});