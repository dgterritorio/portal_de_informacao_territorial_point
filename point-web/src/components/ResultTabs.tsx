import React from 'react';
import { useTranslations } from 'next-intl';

interface ResultTabsProps {
  activeTab: string;
  tabCounts: Record<string, number>;
  onTabChange: (tab: string) => void;
}

const TAB_KEYS = ['todos', 'plataformas', 'apis', 'indicadores', 'documentos', 'ajuda', 'web'];

export const ResultTabs: React.FC<ResultTabsProps> = ({ activeTab, tabCounts, onTabChange }) => {
  const t = useTranslations('direction');

  const visibleTabs = TAB_KEYS.filter(
    (key) => key === 'todos' || (tabCounts[key] ?? 0) > 0,
  );

  return (
    <div role="tablist" className="flex flex-row border-b border-gray-200 overflow-x-auto">
      {visibleTabs.map((key) => {
        const count = tabCounts[key] ?? 0;
        const isActive = activeTab === key;
        return (
          <button
            key={key}
            role="tab"
            aria-selected={isActive}
            onClick={() => onTabChange(key)}
            className={[
              'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors shrink-0 focus-visible:ring-1 focus-visible:ring-primary-500 focus:outline-none',
              isActive
                ? 'border-b-2 border-primary-600 text-primary-600'
                : 'text-gray-500 hover:text-gray-900 border-b-2 border-transparent',
            ].join(' ')}
          >
            {t(`tabs.${key}`)}
            <span
              className={[
                'inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-xs font-semibold min-w-[20px]',
                isActive ? 'bg-primary-100 text-primary-700' : 'bg-gray-200 text-gray-600',
              ].join(' ')}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
