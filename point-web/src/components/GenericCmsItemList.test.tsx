// @vitest-environment happy-dom
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { GenericCmsItemList } from './GenericCmsItemList';
import type { CmsContentItem } from '@/hooks/useCmsSlot';

const ITEM_TITLE = 'Maria Silva';
const ITEM_BODY = '<p>Biography text</p>';
const ITEM_IMAGE_URL = 'https://example.com/photo.jpg';

const ITEMS_EMPTY: CmsContentItem[] = [];

const ITEMS_WITH_CONTENT: CmsContentItem[] = [
  {
    id: 'item-1',
    fields: {
      title: ITEM_TITLE,
      body: ITEM_BODY,
      imageUrl: ITEM_IMAGE_URL,
    },
  },
  {
    id: 'item-2',
    fields: {
      title: 'João Costa',
      body: '<p>Another biography</p>',
    },
  },
];

describe('GenericCmsItemList', () => {
  it('renders loading skeleton when isLoading is true', () => {
    const { container } = render(
      <GenericCmsItemList items={ITEMS_EMPTY} isLoading={true} error={null} />,
    );
    const skeleton = container.querySelector('.animate-pulse');
    expect(skeleton).not.toBeNull();
  });

  it('renders error message when error is set', () => {
    const errorMessage = 'Failed to load content';
    render(
      <GenericCmsItemList items={ITEMS_EMPTY} isLoading={false} error={errorMessage} />,
    );
    expect(screen.getByText(errorMessage)).toBeTruthy();
  });

  it('renders empty state message when items array is empty', () => {
    render(
      <GenericCmsItemList items={ITEMS_EMPTY} isLoading={false} error={null} />,
    );
    expect(screen.getByText(/no items found/i)).toBeTruthy();
  });

  it('renders item titles', () => {
    render(
      <GenericCmsItemList items={ITEMS_WITH_CONTENT} isLoading={false} error={null} />,
    );
    expect(screen.getByText(ITEM_TITLE)).toBeTruthy();
    expect(screen.getByText('João Costa')).toBeTruthy();
  });

  it('renders imageUrl as an img element when provided', () => {
    const singleItem: CmsContentItem[] = [
      { id: 'item-img', fields: { title: ITEM_TITLE, imageUrl: ITEM_IMAGE_URL } },
    ];
    const { container } = render(
      <GenericCmsItemList items={singleItem} isLoading={false} error={null} />,
    );
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    expect(img!.src).toBe(ITEM_IMAGE_URL);
    expect(img!.alt).toBe(ITEM_TITLE);
  });

  it('renders placeholder avatar (no img element) when imageUrl is absent', () => {
    const noImageItem: CmsContentItem[] = [
      { id: 'item-no-img', fields: { title: 'No Image' } },
    ];
    const { container } = render(
      <GenericCmsItemList items={noImageItem} isLoading={false} error={null} />,
    );
    // No <img> element should be present — only the SVG avatar
    const img = container.querySelector('img');
    expect(img).toBeNull();
  });

  it('renders HTML body content via dangerouslySetInnerHTML', () => {
    const { container } = render(
      <GenericCmsItemList items={ITEMS_WITH_CONTENT} isLoading={false} error={null} />,
    );
    const bodyEl = container.querySelector('.prose');
    expect(bodyEl).not.toBeNull();
    expect(bodyEl!.innerHTML).toBe(ITEM_BODY);
  });
});
