import React from 'react';
import Image from 'next/image';
import { CmsContentItem } from '@/hooks/useCmsSlot';

interface Props {
  item: CmsContentItem | null;
  isLoading: boolean;
  error: string | null;
}

const DetailSkeleton: React.FC = () => (
  <div className="animate-pulse space-y-6">
    <div className="flex flex-col items-center">
      <div className="w-32 h-32 rounded-full bg-gray-200 mb-6" />
      <div className="h-7 bg-gray-200 rounded w-1/3 mb-4" />
    </div>
    <div className="space-y-3">
      <div className="h-4 bg-gray-100 rounded" />
      <div className="h-4 bg-gray-100 rounded w-11/12" />
      <div className="h-4 bg-gray-100 rounded w-10/12" />
      <div className="h-4 bg-gray-100 rounded w-9/12" />
    </div>
  </div>
);

export const GenericCmsItemDetail: React.FC<Props> = ({ item, isLoading, error }) => {
  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-6 py-4 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  if (!item) {
    return (
      <div className="text-center py-12 text-gray-500 text-sm">
        Item not found.
      </div>
    );
  }

  const title = item.fields.title as string | undefined;
  const body = item.fields.body as string | undefined;
  const imageUrl = (item.fields.imageUrl ?? item.fields.image) as string | undefined;

  return (
    <div className="max-w-3xl mx-auto">
      {imageUrl && (
        <div className="relative w-full aspect-video mb-8 overflow-hidden rounded-lg">
          <Image
            src={imageUrl}
            alt={title ?? ''}
            fill
            unoptimized
            className="object-contain"
          />
        </div>
      )}

      {title && (
        <h2 className="text-2xl font-bold text-gray-900 mb-8">{title}</h2>
      )}

      {body && (
        <div
          className="prose prose-lg max-w-none text-gray-700 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: body }}
        />
      )}
    </div>
  );
};
