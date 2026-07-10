'use client';

import { FieldMappingEntry } from '@/lib/api';

interface ContentItem {
  id: string;
  fields: Record<string, unknown>;
  children?: unknown[];
}

interface CmsPagePreviewPanelProps {
  items: ContentItem[];
  fieldMapping: Record<string, FieldMappingEntry>;
  noContentLabel: string;
}

/**
 * Renders a preview of CMS content items based on their field mapping types.
 * Each field is rendered according to its declared type:
 * - text → <p>
 * - html → dangerouslySetInnerHTML
 * - image → <img>
 * - url → <a>
 * - others → <pre>
 */
export default function CmsPagePreviewPanel({
  items,
  fieldMapping,
  noContentLabel,
}: CmsPagePreviewPanelProps) {
  if (items.length === 0) {
    return (
      <div className="text-center text-gray-400 text-sm py-4">
        {noContentLabel}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {items.map((item) => (
        <div key={item.id} className="border border-gray-200 rounded-lg p-4 space-y-3">
          {Object.entries(item.fields).map(([fieldKey, value]) => {
            const mapping = fieldMapping[fieldKey];
            const type = mapping?.type ?? 'text';

            if (value == null || value === '') return null;

            return (
              <div key={fieldKey}>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  {fieldKey}
                </span>
                <div className="mt-1">
                  <FieldRenderer type={type} value={value} />
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function FieldRenderer({ type, value }: { type: string; value: unknown }) {
  const stringValue = String(value);

  if (type === 'image') {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={stringValue}
        alt="Preview"
        className="max-w-full h-auto rounded border border-gray-200"
        style={{ maxHeight: '400px' }}
      />
    );
  }

  if (type === 'html') {
    return (
      <div
        className="prose prose-sm max-w-none text-gray-700"
        dangerouslySetInnerHTML={{ __html: stringValue }}
      />
    );
  }

  if (type === 'url') {
    return (
      <a
        href={stringValue}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:text-blue-800 underline text-sm break-all"
      >
        {stringValue}
      </a>
    );
  }

  if (type === 'boolean') {
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
        value === true || value === 'true'
          ? 'bg-green-100 text-green-800'
          : 'bg-red-100 text-red-800'
      }`}>
        {String(value)}
      </span>
    );
  }

  // text, integer, decimal, datetime, and fallback
  return <p className="text-sm text-gray-700 whitespace-pre-wrap">{stringValue}</p>;
}
