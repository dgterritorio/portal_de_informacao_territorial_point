import React from 'react';
import type { NewsItem } from './NewsWidget';
import { formatDate, buildImageUrl, NEWS_IMAGE_WIDTH, NEWS_IMAGE_HEIGHT } from '@/utils/news';

export interface NewsSidePanelProps {
  items: NewsItem[];
  apiBaseUrl: string;
  onSelect: (item: NewsItem) => void;
}

const PlaceholderImage: React.FC<{ className?: string }> = ({ className }) => (
  <div
    className={`bg-gradient-to-br from-primary-500 to-primary-800 flex items-center justify-center ${className}`}
  >
    <svg
      className="w-12 h-12 text-white/30"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1}
        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  </div>
);

export const NewsSidePanel: React.FC<NewsSidePanelProps> = ({
  items,
  apiBaseUrl,
  onSelect,
}) => (
  <>
    {items.map((item) => (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelect(item)}
        className="group flex gap-4 bg-white rounded-xl shadow-md p-4 hover:shadow-lg transition-shadow flex-1 text-left cursor-pointer"
      >
        {item.imageUrl ? (
          <div className="flex-shrink-0 w-28 aspect-[47/39] rounded-lg overflow-hidden self-center">
            <img
              src={buildImageUrl(item.imageUrl, apiBaseUrl)}
              alt={item.title}
              width={NEWS_IMAGE_WIDTH}
              height={NEWS_IMAGE_HEIGHT}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        ) : (
          <PlaceholderImage className="flex-shrink-0 w-28 aspect-[47/39] rounded-lg" />
        )}
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          {item.date && (
            <span className="text-xs text-primary-600 font-semibold uppercase tracking-wide mb-1">
              {formatDate(item.date)}
            </span>
          )}
          <h3 className="font-bold text-gray-900 text-base leading-snug line-clamp-2 mb-1">
            {item.title}
          </h3>
          {item.summary && (
            <p className="text-sm text-gray-700 line-clamp-2">{item.summary}</p>
          )}
        </div>
      </button>
    ))}
  </>
);
