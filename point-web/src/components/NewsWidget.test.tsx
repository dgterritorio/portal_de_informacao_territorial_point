// @vitest-environment happy-dom
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const MOCK_NEWS_ITEMS = [
  {
    id: 'featured-1',
    fields: {
      title: 'Featured News Title',
      summary: 'Featured news summary text',
      date: '2025-04-10',
      image: '/images/news-1.jpg',
      slug: '/artigo/featured-1',
    },
  },
  {
    id: 'secondary-1',
    fields: {
      title: 'Secondary News Title',
      summary: 'Secondary news summary',
      date: '2025-04-09',
      image: '/images/news-2.jpg',
    },
  },
  {
    id: 'secondary-2',
    fields: {
      title: 'Another News',
      summary: 'Another summary',
      date: '2025-04-08',
      image: '/images/news-3.jpg',
    },
  },
  {
    id: 'secondary-3',
    fields: {
      title: 'Third News',
      summary: 'Third summary',
      date: '2025-04-07',
      image: '/images/news-4.jpg',
    },
  },
  {
    id: 'secondary-4',
    fields: {
      title: 'Fourth News',
      summary: 'Fourth summary',
      date: '2025-04-06',
      image: '/images/news-5.jpg',
    },
  },
  {
    id: 'side-1',
    fields: {
      title: 'Side Panel Item One',
      summary: 'Side item one summary',
      date: '2025-04-05',
      image: '/images/news-6.jpg',
    },
  },
  {
    id: 'side-2',
    fields: {
      title: 'Side Panel Item Two',
      summary: 'Side item two summary',
      date: '2025-04-04',
      image: '/images/news-7.jpg',
    },
  },
  {
    id: 'side-3',
    fields: {
      title: 'Side Panel Item Three',
      summary: 'Side item three summary',
      date: '2025-04-03',
      image: '/images/news-8.jpg',
    },
  },
  {
    id: 'side-4',
    fields: {
      title: 'Side Panel Item Four',
      summary: 'Side item four summary',
      date: '2025-04-02',
      image: '/images/news-9.jpg',
    },
  },
];

vi.mock('@/hooks/useCmsSlot', () => ({
  useCmsSlot: vi.fn(),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const messages: Record<string, string> = {
      title: 'News',
      viewAll: 'View all',
      error: 'Error loading news',
      noNews: 'No news available',
      close: 'Close',
      readOriginal: 'Read full article',
      carousel: 'carousel',
      prev: 'Previous',
      next: 'Next',
    };
    return messages[key] ?? key;
  },
}));

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'pt' }),
}));

vi.mock('@/lib/runtimeConfig', () => ({
  loadRuntimeConfig: () => Promise.resolve({ apiBaseUrl: 'https://api.example.com' }),
}));

vi.mock('@/utils/news', () => ({
  formatDate: (dateString: string) => dateString,
  buildImageUrl: (imageUrl?: string, _apiBaseUrl?: string) => imageUrl,
  NEWS_IMAGE_WIDTH: 470,
  NEWS_IMAGE_HEIGHT: 390,
}));

vi.mock('@/components/NewsArticleModal', () => ({
  NewsArticleModal: () => null,
}));

// Mock window.matchMedia — required by NewsCarousel's reduced-motion detection
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

async function importSut() {
  const { NewsWidget } = await import('./NewsWidget');
  return NewsWidget;
}

async function getUseCmsSlotMock() {
  const mod = await import('@/hooks/useCmsSlot');
  return mod.useCmsSlot as ReturnType<typeof vi.fn>;
}

describe('NewsWidget', () => {
  let useCmsSlotMock: ReturnType<typeof vi.fn>;
  let Widget: React.FC;

  beforeEach(async () => {
    useCmsSlotMock = await getUseCmsSlotMock();
    Widget = await importSut();
    useCmsSlotMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('shows loading skeleton when isLoading is true', () => {
    useCmsSlotMock.mockReturnValue({
      items: [],
      isLoading: true,
      error: null,
    });

    const { container } = render(<Widget />);
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('shows error message when error is present', () => {
    useCmsSlotMock.mockReturnValue({
      items: [],
      isLoading: false,
      error: 'Network failure',
    });

    render(<Widget />);
    expect(screen.getByText('Error loading news')).toBeTruthy();
  });

  it('shows no-news message when items array is empty', () => {
    useCmsSlotMock.mockReturnValue({
      items: [],
      isLoading: false,
      error: null,
    });

    render(<Widget />);
    expect(screen.getByText('No news available')).toBeTruthy();
  });

  it('renders the section header with title and view-all link when data is loaded', () => {
    useCmsSlotMock.mockReturnValue({
      items: MOCK_NEWS_ITEMS,
      isLoading: false,
      error: null,
    });

    render(<Widget />);
    expect(screen.getByText('News')).toBeTruthy();
    expect(screen.getByText('View all')).toBeTruthy();
  });

  it('renders the NewsCarousel region when data is loaded', () => {
    useCmsSlotMock.mockReturnValue({
      items: MOCK_NEWS_ITEMS,
      isLoading: false,
      error: null,
    });

    const { container } = render(<Widget />);
    const carousel = container.querySelector('[role="region"][aria-label="carousel"]');
    expect(carousel).not.toBeNull();
  });

  it('renders the side panel container when data is loaded', () => {
    useCmsSlotMock.mockReturnValue({
      items: MOCK_NEWS_ITEMS,
      isLoading: false,
      error: null,
    });

    const { container } = render(<Widget />);
    // The side panel wrapper uses hidden lg:flex classes
    const sidePanelWrapper = container.querySelector('.hidden.lg\\:flex');
    expect(sidePanelWrapper).not.toBeNull();
    // Verify side-panel items are actually rendered: item 6 (index 5) is the first side-panel item
    expect(screen.getByText('Side Panel Item One')).toBeTruthy();
  });
});
