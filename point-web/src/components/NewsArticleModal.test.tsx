// @vitest-environment happy-dom
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import type { NewsArticle } from './NewsArticleModal';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const messages: Record<string, string> = {
      close: 'Close',
      readOriginal: 'Read full article',
    };
    return messages[key] ?? key;
  },
}));

vi.mock('isomorphic-dompurify', () => ({
  default: { sanitize: (html: string) => html },
}));

vi.mock('@/utils/news', () => ({
  NEWS_IMAGE_WIDTH: 470,
  NEWS_IMAGE_HEIGHT: 390,
  formatDate: (dateString: string) => dateString,
  buildImageUrl: (imageUrl?: string, _apiBaseUrl?: string) => imageUrl,
  extractFirstParagraph: (html: string | null): string | null => {
    if (!html) return null;
    const match = html.match(/<p[^>]*>(.*?)<\/p>/s);
    return match ? match[1] : null;
  },
  hasMultipleParagraphs: (html: string | null): boolean => {
    if (!html) return false;
    const matches = html.match(/<p[^>]*>/g);
    return matches !== null && matches.length > 1;
  },
}));

async function importSut() {
  const { NewsArticleModal } = await import('./NewsArticleModal');
  return NewsArticleModal;
}

describe('NewsArticleModal', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders null when no article is provided', async () => {
    const Modal = await importSut();
    const { container } = render(<Modal article={null} onClose={() => {}} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders image with object-contain class when imageUrl is provided', async () => {
    const Modal = await importSut();
    const article: NewsArticle = {
      id: 'test-1',
      title: 'Test Article',
      summary: 'A summary',
      date: '2025-01-15',
      imageUrl: 'https://example.com/image.jpg',
      apiBaseUrl: 'https://api.example.com',
    };
    render(<Modal article={article} onClose={() => {}} />);

    const img = screen.getByAltText('Test Article') as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.className).toContain('object-contain');
    expect(img.className).not.toContain('object-cover');
  });

  it('renders placeholder when no imageUrl is provided', async () => {
    const Modal = await importSut();
    const article: NewsArticle = {
      id: 'test-2',
      title: 'No Image Article',
      summary: '',
      date: '',
      imageUrl: undefined,
      apiBaseUrl: '',
    };
    render(<Modal article={article} onClose={() => {}} />);

    // Should show the placeholder gradient background, not an <img>
    expect(screen.queryByAltText('No Image Article')).toBeNull();
  });

  it('renders the article title', async () => {
    const Modal = await importSut();
    const article: NewsArticle = {
      id: 'test-3',
      title: 'Breaking News',
      summary: 'Something happened',
      date: '2025-03-01',
      apiBaseUrl: '',
    };
    render(<Modal article={article} onClose={() => {}} />);
    expect(screen.getByText('Breaking News')).toBeTruthy();
  });

  it('renders only the first paragraph when body has multiple paragraphs', async () => {
    const Modal = await importSut();
    const article: NewsArticle = {
      id: 'test-4',
      title: 'Multi Paragraph',
      summary: 'summary',
      date: '2025-05-01',
      body: '<p>First paragraph content</p><p>Second paragraph should not appear</p>',
      apiBaseUrl: '',
    };
    render(<Modal article={article} onClose={() => {}} />);
    expect(screen.getByText('First paragraph content')).toBeTruthy();
    expect(screen.queryByText('Second paragraph should not appear')).toBeNull();
  });

  it('renders nothing for body when no paragraph tag exists', async () => {
    const Modal = await importSut();
    const article: NewsArticle = {
      id: 'test-5',
      title: 'No Paragraphs',
      summary: 'summary',
      date: '2025-06-01',
      body: '<div>Content in div</div><span>Content in span</span>',
      apiBaseUrl: '',
    };
    const { container } = render(<Modal article={article} onClose={() => {}} />);
    const bodyDiv = container.querySelector('.prose');
    expect(bodyDiv).toBeNull();
  });

  it('renders article body with nested HTML inside first paragraph', async () => {
    const Modal = await importSut();
    const article: NewsArticle = {
      id: 'test-6',
      title: 'Nested HTML',
      summary: 'summary',
      date: '2025-07-01',
      body: '<p>Text with <strong>bold</strong> content</p><p>Second paragraph</p>',
      apiBaseUrl: '',
    };
    render(<Modal article={article} onClose={() => {}} />);
    const strongEl = screen.getByText('bold');
    expect(strongEl).toBeTruthy();
    expect(strongEl.tagName).toBe('STRONG');
  });

  it('shows ellipsis when body has multiple paragraphs', async () => {
    const Modal = await importSut();
    const article: NewsArticle = {
      id: 'test-7',
      title: 'Truncated Article',
      summary: 'summary',
      date: '2025-08-01',
      body: '<p>First paragraph</p><p>Second paragraph</p>',
      apiBaseUrl: '',
    };
    render(<Modal article={article} onClose={() => {}} />);
    // The ellipsis entity &hellip; renders as …
    expect(screen.getByText('…')).toBeTruthy();
  });

  it('does not show ellipsis when body has only one paragraph', async () => {
    const Modal = await importSut();
    const article: NewsArticle = {
      id: 'test-8',
      title: 'Single Paragraph Article',
      summary: 'summary',
      date: '2025-09-01',
      body: '<p>Only one paragraph</p>',
      apiBaseUrl: '',
    };
    render(<Modal article={article} onClose={() => {}} />);
    expect(screen.queryByText('…')).toBeNull();
  });
});
