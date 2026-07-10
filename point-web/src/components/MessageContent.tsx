import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MessageContentProps {
  content: string;
  className?: string;
}

/**
 * Renders message body content as Markdown.
 *
 * Supports:
 *  - Auto-linked bare URLs  (remark-gfm autolink literals)
 *  - Markdown links         [label](url)
 *  - Bold / italic
 *  - Line breaks and paragraphs
 *
 * All external links open in a new tab with rel="noopener noreferrer".
 */
export function MessageContent({ content, className }: MessageContentProps) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Paragraphs
          p: ({ children }) => (
            <p className="text-sm text-gray-700 leading-relaxed mb-3 last:mb-0">
              {children}
            </p>
          ),
          // All links — open in new tab, styled
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-blue font-medium hover:underline break-all"
            >
              {children}
            </a>
          ),
          // Strong / bold
          strong: ({ children }) => (
            <strong className="font-semibold text-gray-900">{children}</strong>
          ),
          // Emphasis / italic
          em: ({ children }) => (
            <em className="italic text-gray-700">{children}</em>
          ),
          // Unordered lists
          ul: ({ children }) => (
            <ul className="list-disc list-inside text-sm text-gray-700 mb-3 space-y-1">
              {children}
            </ul>
          ),
          // Ordered lists
          ol: ({ children }) => (
            <ol className="list-decimal list-inside text-sm text-gray-700 mb-3 space-y-1">
              {children}
            </ol>
          ),
          // Horizontal rules
          hr: () => <hr className="border-t border-gray-100 my-4" />,
          // Inline code
          code: ({ children }) => (
            <code className="px-1 py-0.5 bg-gray-100 rounded text-xs font-mono text-gray-800">
              {children}
            </code>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

