import React from 'react';
import Image from 'next/image';
import { CmsContentItem } from '@/hooks/useCmsSlot';

interface Props {
  items: CmsContentItem[];
  isLoading: boolean;
  error: string | null;
}

const LoadingSkeleton: React.FC = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
    {[1, 2, 3].map((n) => (
      <div key={n} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="w-20 h-20 rounded-full bg-gray-200 mx-auto mb-4" />
        <div className="h-5 bg-gray-200 rounded w-3/4 mx-auto mb-3" />
        <div className="space-y-2">
          <div className="h-3 bg-gray-100 rounded" />
          <div className="h-3 bg-gray-100 rounded w-5/6" />
          <div className="h-3 bg-gray-100 rounded w-4/6" />
        </div>
      </div>
    ))}
  </div>
);

const BiographyCard: React.FC<{ item: CmsContentItem }> = ({ item }) => {
  const title = item.fields.title as string | undefined;
  const body = item.fields.body as string | undefined;
  const imageUrl = (item.fields.imageUrl ?? item.fields.image) as string | undefined;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col items-center text-center hover:shadow-md transition-shadow duration-200">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={title ?? ''}
          width={96}
          height={96}
          unoptimized
          className="w-24 h-24 rounded-full object-cover mb-4 border-2 border-primary-100"
        />
      ) : (
        <div className="w-24 h-24 rounded-full bg-primary-100 flex items-center justify-center mb-4">
          <svg className="w-10 h-10 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
      )}

      {title && (
        <h3 className="text-base font-semibold text-gray-900 mb-3">{title}</h3>
      )}

      {body && (
        <div
          className="text-sm text-gray-600 leading-relaxed prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: body }}
        />
      )}
    </div>
  );
};

export const GenericCmsItemList: React.FC<Props> = ({ items, isLoading, error }) => {
  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-6 py-4 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500 text-sm">
        No items found.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => (
        <BiographyCard key={item.id} item={item} />
      ))}
    </div>
  );
};
