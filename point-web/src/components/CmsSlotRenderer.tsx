import React from 'react';
import { useCmsSlot } from '@/hooks/useCmsSlot';
import { useCmsSlotItem } from '@/hooks/useCmsSlotItem';
import { GenericCmsItemList } from '@/components/GenericCmsItemList';
import { GenericCmsItemDetail } from '@/components/GenericCmsItemDetail';

interface Props {
  slotId: string;
  lang?: string;
  /** When set, fetches and renders a single CMS item instead of a list. */
  itemId?: string;
}

interface ListRendererProps {
  slotId: string;
  lang: string;
}

const SingleItemRenderer: React.FC<{ slotId: string; itemId: string; lang: string }> = ({
  slotId,
  itemId,
  lang,
}) => {
  const { item, isLoading, error } = useCmsSlotItem({ slotId, itemId, lang });
  return <GenericCmsItemDetail item={item} isLoading={isLoading} error={error} />;
};

const ListRenderer: React.FC<ListRendererProps> = ({ slotId, lang }) => {
  const { items, isLoading, error, data } = useCmsSlot({ slotId, lang });
  const rendererHint = data?.rendererHint ?? 'generic-list';

  switch (rendererHint) {
    case 'generic-list':
      return <GenericCmsItemList items={items} isLoading={isLoading} error={error} />;
    default:
      return <GenericCmsItemList items={items} isLoading={isLoading} error={error} />;
  }
};

/**
 * Dispatcher component that renders either a single CMS item or a list
 * based on whether itemId is provided.
 *
 * When itemId is set → uses useCmsSlotItem + GenericCmsItemDetail
 * When itemId is absent → uses useCmsSlot + GenericCmsItemList (with rendererHint dispatch)
 */
export const CmsSlotRenderer: React.FC<Props> = ({ slotId, lang = 'pt', itemId }) => {
  if (itemId) {
    return <SingleItemRenderer slotId={slotId} itemId={itemId} lang={lang} />;
  }
  return <ListRenderer slotId={slotId} lang={lang} />;
};
