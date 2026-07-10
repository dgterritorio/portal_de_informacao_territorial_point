// @vitest-environment happy-dom
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { CmsSlotResponse, CmsContentItem } from '@/hooks/useCmsSlot';

const SLOT_ID = 'test-slot-id';
const ITEM_ID = 'drupal-uuid-123';

const ITEMS: CmsContentItem[] = [
  { id: 'item-1', fields: { title: 'Bio Entry' } },
];

const SINGLE_ITEM: CmsContentItem = {
  id: ITEM_ID,
  fields: { title: 'Single Item Title', body: '<p>Detail content</p>' },
};

function buildCmsSlotResult(overrides: Partial<{
  data: CmsSlotResponse | null;
  items: CmsContentItem[];
  isLoading: boolean;
  error: string | null;
}> = {}) {
  return {
    data: overrides.data ?? null,
    items: overrides.items ?? ITEMS,
    isLoading: overrides.isLoading ?? false,
    error: overrides.error ?? null,
    refetch: vi.fn(),
  };
}

function buildCmsSlotItemResult(overrides: Partial<{
  item: CmsContentItem | null;
  isLoading: boolean;
  error: string | null;
}> = {}) {
  return {
    item: overrides.hasOwnProperty('item') ? overrides.item : SINGLE_ITEM,
    isLoading: overrides.isLoading ?? false,
    error: overrides.error ?? null,
    refetch: vi.fn(),
  };
}

vi.mock('@/hooks/useCmsSlot', () => ({
  useCmsSlot: vi.fn(),
}));

vi.mock('@/hooks/useCmsSlotItem', () => ({
  useCmsSlotItem: vi.fn(),
}));

// Dynamic import after mock is established
async function importSut() {
  const { CmsSlotRenderer } = await import('./CmsSlotRenderer');
  return CmsSlotRenderer;
}

async function getUseCmsSlotMock() {
  const mod = await import('@/hooks/useCmsSlot');
  return mod.useCmsSlot as ReturnType<typeof vi.fn>;
}

async function getUseCmsSlotItemMock() {
  const mod = await import('@/hooks/useCmsSlotItem');
  return mod.useCmsSlotItem as ReturnType<typeof vi.fn>;
}

describe('CmsSlotRenderer', () => {
  let useCmsSlotMock: ReturnType<typeof vi.fn>;
  let useCmsSlotItemMock: ReturnType<typeof vi.fn>;
  let CmsSlotRendererComp: React.FC<{ slotId: string; lang?: string; itemId?: string }>;

  beforeEach(async () => {
    useCmsSlotMock = await getUseCmsSlotMock();
    useCmsSlotItemMock = await getUseCmsSlotItemMock();
    CmsSlotRendererComp = await importSut();
    useCmsSlotMock.mockReset();
    useCmsSlotItemMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders GenericCmsItemList items for rendererHint generic-list', () => {
    useCmsSlotMock.mockReturnValue(buildCmsSlotResult({
      data: {
        slotId: SLOT_ID,
        rendererHint: 'generic-list',
        page: 0,
        size: 20,
        totalItems: 1,
        items: ITEMS,
      },
    }));

    render(<CmsSlotRendererComp slotId={SLOT_ID} />);
    expect(screen.getByText('Bio Entry')).toBeTruthy();
  });

  it('delegates to GenericCmsItemList for unknown rendererHint (safe fallback)', () => {
    useCmsSlotMock.mockReturnValue(buildCmsSlotResult({
      data: {
        slotId: SLOT_ID,
        rendererHint: 'completely-unknown-hint',
        page: 0,
        size: 20,
        totalItems: 1,
        items: ITEMS,
      },
    }));

    render(<CmsSlotRendererComp slotId={SLOT_ID} />);
    expect(screen.getByText('Bio Entry')).toBeTruthy();
  });

  it('passes isLoading through to GenericCmsItemList showing skeleton', () => {
    useCmsSlotMock.mockReturnValue(buildCmsSlotResult({ isLoading: true, items: [] }));

    const { container } = render(<CmsSlotRendererComp slotId={SLOT_ID} />);
    const skeleton = container.querySelector('.animate-pulse');
    expect(skeleton).not.toBeNull();
  });

  it('passes error through to GenericCmsItemList showing error message', () => {
    const errorMessage = 'Network error';
    useCmsSlotMock.mockReturnValue(buildCmsSlotResult({ error: errorMessage, items: [] }));

    render(<CmsSlotRendererComp slotId={SLOT_ID} />);
    expect(screen.getByText(errorMessage)).toBeTruthy();
  });

  it('renders null/empty data gracefully (no crash)', () => {
    useCmsSlotMock.mockReturnValue(buildCmsSlotResult({ data: null, items: [] }));

    render(<CmsSlotRendererComp slotId={SLOT_ID} />);
    expect(screen.getByText(/no items found/i)).toBeTruthy();
  });

  it('renders GenericCmsItemDetail when itemId is provided', () => {
    useCmsSlotItemMock.mockReturnValue(buildCmsSlotItemResult());

    render(<CmsSlotRendererComp slotId={SLOT_ID} itemId={ITEM_ID} />);
    expect(screen.getByText('Single Item Title')).toBeTruthy();
  });

  it('passes isLoading through to GenericCmsItemDetail when itemId is set', () => {
    useCmsSlotItemMock.mockReturnValue(buildCmsSlotItemResult({ isLoading: true, item: null }));

    const { container } = render(<CmsSlotRendererComp slotId={SLOT_ID} itemId={ITEM_ID} />);
    const skeleton = container.querySelector('.animate-pulse');
    expect(skeleton).not.toBeNull();
  });

  it('passes error through to GenericCmsItemDetail when itemId is set', () => {
    useCmsSlotItemMock.mockReturnValue(buildCmsSlotItemResult({ error: 'Item fetch failed', item: null }));

    render(<CmsSlotRendererComp slotId={SLOT_ID} itemId={ITEM_ID} />);
    expect(screen.getByText('Item fetch failed')).toBeTruthy();
  });

  it('renders "Item not found" when itemId is set but item is null', () => {
    useCmsSlotItemMock.mockReturnValue(buildCmsSlotItemResult({ item: null }));

    render(<CmsSlotRendererComp slotId={SLOT_ID} itemId={ITEM_ID} />);
    expect(screen.getByText(/item not found/i)).toBeTruthy();
  });

  it('does not call useCmsSlot when itemId is provided', () => {
    useCmsSlotItemMock.mockReturnValue(buildCmsSlotItemResult());

    render(<CmsSlotRendererComp slotId={SLOT_ID} itemId={ITEM_ID} />);
    expect(useCmsSlotMock).not.toHaveBeenCalled();
    expect(useCmsSlotItemMock).toHaveBeenCalledWith({
      slotId: SLOT_ID,
      itemId: ITEM_ID,
      lang: 'pt',
    });
  });

  it('does not call useCmsSlotItem when itemId is absent', () => {
    useCmsSlotMock.mockReturnValue(buildCmsSlotResult({ items: [] }));

    render(<CmsSlotRendererComp slotId={SLOT_ID} />);
    expect(useCmsSlotItemMock).not.toHaveBeenCalled();
  });
});
