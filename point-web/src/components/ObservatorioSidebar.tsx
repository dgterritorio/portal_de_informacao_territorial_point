import React from 'react';
import { useTranslations } from 'next-intl';

interface ObservatorioIndicator {
  code: number;
  name: string;
  descr: string;
  unit: string;
  infoSrc?: string;
  indicatorId: number;
  period?: string;
  geographies?: string;
  indicatorIdPublic: number;
  dimAssocArrDescr?: string[];
}

interface ObservatorioSidebarProps {
  data: {
    type: string;
    description: string;
    content: ObservatorioIndicator[];
  } | null;
  isLoading: boolean;
  error: any;
}

export const ObservatorioSidebar: React.FC<ObservatorioSidebarProps> = ({ data, isLoading, error }) => {
  const t = useTranslations('observatorio');

  if (isLoading) {
    return (
      <div className="h-full bg-white border-r border-gray-200 p-6 overflow-y-auto">
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4"></div>
          <p className="text-gray-600 text-sm">A carregar indicadores...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full bg-white border-r border-gray-200 p-6 overflow-y-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="font-sans text-red-800 font-semibold text-sm">Erro ao carregar</h3>
          </div>
          <p className="text-red-600 text-xs">Não foi possível carregar os indicadores.</p>
        </div>
      </div>
    );
  }

  if (!data || !data.content || data.content.length === 0) {
    return (
      <div className="h-full bg-white border-r border-gray-200 p-6 overflow-y-auto">
        <p className="text-gray-700 text-sm">Nenhum indicador disponível</p>
      </div>
    );
  }

  // Show only top 5 indicators
  const topIndicators = data.content.slice(0, 5);

  return (
    <div className="h-full bg-gradient-to-b from-gray-50 to-white border-r border-gray-200 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-gradient-to-r from-primary-600 to-primary-700 p-6 shadow-md z-10">
        <div className="flex items-center gap-3 mb-2">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <h2 className="text-white font-bold text-lg">Observatório</h2>
        </div>
        <p className="text-primary-100 text-sm">Top 5 Indicadores Territoriais</p>
      </div>

      {/* Indicators List */}
      <div className="p-4 space-y-3">
        {topIndicators.map((indicator, index) => (
          <div
            key={indicator.indicatorId}
            className="bg-white rounded-lg shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden border border-gray-100 group"
          >
            {/* Indicator Header */}
            <div className="bg-gradient-to-r from-primary-50 to-primary-100 p-3 border-b border-primary-200">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 bg-primary-600 text-white rounded-full text-xs font-bold">
                    {index + 1}
                  </span>
                  <span className="text-xs font-medium text-primary-700">#{indicator.code}</span>
                </div>
                <span className="text-xs text-primary-600 font-mono">ID: {indicator.indicatorIdPublic}</span>
              </div>
            </div>

            {/* Indicator Content */}
            <div className="p-3 space-y-2">
              <h3 className="font-sans font-semibold text-sm text-gray-800 leading-tight line-clamp-2 group-hover:text-primary-700 transition-colors">
                {indicator.name}
              </h3>

              <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                {indicator.descr}
              </p>

              {/* Metadata */}
              <div className="pt-2 space-y-1.5 border-t border-gray-100">
                {indicator.unit && (
                  <div className="flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                    <span className="text-xs text-gray-700 font-medium">{indicator.unit}</span>
                  </div>
                )}

                {indicator.period && (
                  <div className="flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-xs text-gray-600">{indicator.period}</span>
                  </div>
                )}

                {indicator.infoSrc && (
                  <div className="flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span className="text-xs text-gray-600 line-clamp-1">{indicator.infoSrc}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
