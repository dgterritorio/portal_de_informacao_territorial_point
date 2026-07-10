import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import CmsPagePreviewPanel from '../../components/CmsPagePreviewPanel';
import { FieldMappingEntry } from '../../lib/api';

const NO_CONTENT_LABEL = 'No content available for preview.';

describe('CmsPagePreviewPanel', () => {
  it('should render noContentLabel when items array is empty', () => {
    render(
      <CmsPagePreviewPanel
        items={[]}
        fieldMapping={{}}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    expect(screen.getByText(NO_CONTENT_LABEL)).toBeInTheDocument();
  });

  it('should render text fields as paragraph elements', () => {
    const fieldMapping: Record<string, FieldMappingEntry> = {
      title: { source: 'attributes.title', type: 'text' },
    };
    const items = [
      { id: 'item-1', fields: { title: 'Hello World' } },
    ];

    render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={fieldMapping}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    expect(screen.getByText('Hello World')).toBeInTheDocument();
    // Field key labels are rendered as lowercase in the DOM (CSS uppercase only affects visual display)
    expect(screen.getByText('title')).toBeInTheDocument();
  });

  it('should render html fields with dangerouslySetInnerHTML', () => {
    const fieldMapping: Record<string, FieldMappingEntry> = {
      body: { source: 'attributes.body.value', type: 'html' },
    };
    const items = [
      { id: 'item-1', fields: { body: '<p>Rich <strong>text</strong></p>' } },
    ];

    const { container } = render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={fieldMapping}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    const htmlDiv = container.querySelector('.prose');
    expect(htmlDiv).toBeInTheDocument();
    expect(htmlDiv?.innerHTML).toBe('<p>Rich <strong>text</strong></p>');
  });

  it('should render image fields as img elements', () => {
    const fieldMapping: Record<string, FieldMappingEntry> = {
      image: { source: 'attributes.field_image.url', type: 'image' },
    };
    const items = [
      { id: 'item-1', fields: { image: 'https://example.com/photo.jpg' } },
    ];

    render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={fieldMapping}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    const img = screen.getByRole('img');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', 'https://example.com/photo.jpg');
    expect(img).toHaveAttribute('alt', 'Preview');
  });

  it('should render url fields as anchor elements', () => {
    const fieldMapping: Record<string, FieldMappingEntry> = {
      link: { source: 'attributes.field_link.uri', type: 'url' },
    };
    const items = [
      { id: 'item-1', fields: { link: 'https://example.com/page' } },
    ];

    render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={fieldMapping}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    const link = screen.getByRole('link');
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', 'https://example.com/page');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.textContent).toBe('https://example.com/page');
  });

  it('should render boolean true with green badge', () => {
    const fieldMapping: Record<string, FieldMappingEntry> = {
      published: { source: 'attributes.status', type: 'boolean' },
    };
    const items = [
      { id: 'item-1', fields: { published: true } },
    ];

    render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={fieldMapping}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    const badge = screen.getByText('true');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('bg-green-100');
    expect(badge.className).toContain('text-green-800');
  });

  it('should render boolean false with red badge', () => {
    const fieldMapping: Record<string, FieldMappingEntry> = {
      published: { source: 'attributes.status', type: 'boolean' },
    };
    const items = [
      { id: 'item-1', fields: { published: false } },
    ];

    render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={fieldMapping}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    const badge = screen.getByText('false');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('bg-red-100');
    expect(badge.className).toContain('text-red-800');
  });

  it('should skip null and empty string field values', () => {
    const fieldMapping: Record<string, FieldMappingEntry> = {
      title: { source: 'attributes.title', type: 'text' },
      body: { source: 'attributes.body', type: 'text' },
      empty: { source: 'attributes.empty', type: 'text' },
    };
    const items = [
      {
        id: 'item-1',
        fields: { title: 'Present', body: null, empty: '' },
      },
    ];

    render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={fieldMapping}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    expect(screen.getByText('Present')).toBeInTheDocument();
    // Only title label should be rendered since body and empty are skipped
    // Field key labels are rendered as lowercase in the DOM (CSS uppercase only affects visual display)
    const labels = screen.getAllByText(/^title$/i);
    expect(labels).toHaveLength(1);
    expect(labels[0].textContent).toBe('title');
  });

  it('should fall back to text rendering for unknown field types', () => {
    const fieldMapping: Record<string, FieldMappingEntry> = {
      custom: { source: 'attributes.custom', type: 'datetime' },
    };
    const items = [
      { id: 'item-1', fields: { custom: '2024-01-15T10:30:00Z' } },
    ];

    render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={fieldMapping}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    expect(screen.getByText('2024-01-15T10:30:00Z')).toBeInTheDocument();
  });

  it('should fall back to text rendering when no field mapping exists', () => {
    const items = [
      { id: 'item-1', fields: { unmapped: 'some value' } },
    ];

    render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={{}}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    expect(screen.getByText('some value')).toBeInTheDocument();
  });

  it('should render multiple items', () => {
    const fieldMapping: Record<string, FieldMappingEntry> = {
      title: { source: 'attributes.title', type: 'text' },
    };
    const items = [
      { id: 'item-1', fields: { title: 'First Item' } },
      { id: 'item-2', fields: { title: 'Second Item' } },
    ];

    render(
      <CmsPagePreviewPanel
        items={items}
        fieldMapping={fieldMapping}
        noContentLabel={NO_CONTENT_LABEL}
      />,
    );

    expect(screen.getByText('First Item')).toBeInTheDocument();
    expect(screen.getByText('Second Item')).toBeInTheDocument();
  });
});
