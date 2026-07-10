// @vitest-environment happy-dom
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { GenericCmsItemDetail } from './GenericCmsItemDetail';
import type { CmsContentItem } from '@/hooks/useCmsSlot';

const ITEM_TITLE = 'Maria Silva';
const ITEM_BODY = '<p>Biography text about Maria</p>';
const ITEM_IMAGE_URL = 'https://example.com/photo.jpg';

const ITEM_WITH_FULL_CONTENT: CmsContentItem = {
  id: 'item-1',
  fields: {
    title: ITEM_TITLE,
    body: ITEM_BODY,
    imageUrl: ITEM_IMAGE_URL,
  },
};

const ITEM_WITHOUT_IMAGE: CmsContentItem = {
  id: 'item-2',
  fields: {
    title: 'João Costa',
    body: '<p>Another biography</p>',
  },
};

const ITEM_WITH_IMAGE_FIELD: CmsContentItem = {
  id: 'item-3',
  fields: {
    title: 'Test Title',
    body: '<p>Test body</p>',
    image: 'https://example.com/photo.jpg',
  },
};

describe('GenericCmsItemDetail', () => {
  it('renders loading skeleton when isLoading is true', () => {
    const { container } = render(
      <GenericCmsItemDetail item={null} isLoading={true} error={null} />,
    );
    const skeleton = container.querySelector('.animate-pulse');
    expect(skeleton).not.toBeNull();
  });

  it('renders error message when error is set', () => {
    render(
      <GenericCmsItemDetail item={null} isLoading={false} error="Fetch failed" />,
    );
    expect(screen.getByText('Fetch failed')).not.toBeNull();
  });

  it('renders "Item not found" when item is null and not loading', () => {
    render(
      <GenericCmsItemDetail item={null} isLoading={false} error={null} />,
    );
    expect(screen.getByText('Item not found.')).not.toBeNull();
  });

  it('renders item title and body', () => {
    render(
      <GenericCmsItemDetail item={ITEM_WITH_FULL_CONTENT} isLoading={false} error={null} />,
    );
    expect(screen.getByText(ITEM_TITLE)).not.toBeNull();
    expect(screen.getByText('Biography text about Maria')).not.toBeNull();
  });

  it('renders image when imageUrl is present', () => {
    render(
      <GenericCmsItemDetail item={ITEM_WITH_FULL_CONTENT} isLoading={false} error={null} />,
    );
    const imgs = screen.getAllByAltText(ITEM_TITLE);
    expect(imgs.length).toBeGreaterThanOrEqual(1);
    expect(imgs[0].getAttribute('src')).toBe(ITEM_IMAGE_URL);
  });

  it('renders no image container when imageUrl is absent', () => {
    const { container } = render(
      <GenericCmsItemDetail item={ITEM_WITHOUT_IMAGE} isLoading={false} error={null} />,
    );
    // The image container has class "relative w-full aspect-video"
    const imageContainer = container.querySelector('.aspect-video');
    expect(imageContainer).toBeNull();
  });

  it('renders image when field is named "image" instead of "imageUrl"', () => {
    render(
      <GenericCmsItemDetail item={ITEM_WITH_IMAGE_FIELD} isLoading={false} error={null} />,
    );
    const imgs = screen.getAllByAltText('Test Title');
    expect(imgs.length).toBeGreaterThanOrEqual(1);
    expect(imgs[0].getAttribute('src')).toBe('https://example.com/photo.jpg');
  });
});
