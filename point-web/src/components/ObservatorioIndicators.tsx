import React, { useState } from 'react';

interface ObservatorioIndicator {
  code: number;
  name: string;
  descr: string;
  unit: string;
  infoLegend?: string;
  infoCalcMethod?: string;
  infoSrc?: string;
  infoProd?: string;
  infoObs?: string;
  indicatorId: number;
  refPeriod?: string[];
  period?: string;
  variables?: string;
  geographies?: string;
  indicatorType: number;
  wmsUrl?: string;
  wmsLayers?: string;
  visible: boolean;
  indicatorIdPublic: number;
  codigoine?: string;
  dimAssocArrDescr?: string[];
  precision?: number;
  lastCategoryGeo?: number;
}

interface ObservatorioIndicatorsProps {
  data: {
    type: string;
    description: string;
    content: ObservatorioIndicator[];
  };
}

export const ObservatorioIndicators: React.FC<ObservatorioIndicatorsProps> = ({ data }) => {
  const [selectedIndicator, setSelectedIndicator] = useState<ObservatorioIndicator | null>(null);
  const [showAll, setShowAll] = useState(false);

  if (!data || !data.content || data.content.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <p className="text-gray-700">Nenhum indicador disponível</p>
      </div>
    );
  }

  // Show only first 6 indicators for the overview, or all if showAll is true
  const displayedIndicators = showAll ? data.content : data.content.slice(0, 6);

  const handleIndicatorClick = (indicator: ObservatorioIndicator) => {
    setSelectedIndicator(indicator);
  };

  const handleCloseDialog = () => {
    setSelectedIndicator(null);
  };

  const handleToggleShowAll = () => {
    setShowAll(!showAll);
    // Scroll to top of indicators section when collapsing
    if (showAll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-primary-800 border-l-4 border-primary-500 pl-4">
          Indicadores do Observatório do Território
        </h2>
        <span className="text-sm text-gray-700">
          {data.content.length} indicadores disponíveis
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayedIndicators.map((indicator) => (
          <div
            key={indicator.indicatorId}
            onClick={() => handleIndicatorClick(indicator)}
            className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 overflow-hidden cursor-pointer"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-600 to-primary-700 p-4">
              <div className="flex items-start justify-between">
                <h3 className="text-white font-semibold text-lg leading-tight flex-1">
                  {indicator.name}
                </h3>
                <span className="ml-2 px-2 py-1 bg-white bg-opacity-20 rounded text-white text-xs font-medium">
                  #{indicator.code}
                </span>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 space-y-3">
              {/* Description */}
              <p className="text-sm text-gray-600 line-clamp-3">
                {indicator.descr}
              </p>

              {/* Metadata */}
              <div className="space-y-2 pt-2 border-t border-gray-100">
                {indicator.unit && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-700">Unidade:</span>
                    <span className="text-xs text-gray-700 bg-gray-100 px-2 py-1 rounded">
                      {indicator.unit}
                    </span>
                  </div>
                )}

                {indicator.period && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-700">Período:</span>
                    <span className="text-xs text-gray-700">{indicator.period}</span>
                  </div>
                )}

                {indicator.infoSrc && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-700">Fonte:</span>
                    <span className="text-xs text-gray-700">{indicator.infoSrc}</span>
                  </div>
                )}

                {indicator.geographies && (
                  <div className="flex items-start gap-2">
                    <span className="text-xs font-medium text-gray-700 flex-shrink-0">Geografias:</span>
                    <span className="text-xs text-gray-700 line-clamp-2">{indicator.geographies}</span>
                  </div>
                )}
              </div>

              {/* Categories */}
              {indicator.dimAssocArrDescr && indicator.dimAssocArrDescr.length > 0 && (
                <div className="pt-2">
                  <div className="flex flex-wrap gap-1">
                    {indicator.dimAssocArrDescr.map((category, idx) => (
                      <span
                        key={idx}
                        className="inline-block px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full"
                      >
                        {category.replace(/"/g, '')}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
              <div className="flex items-center justify-between text-xs text-gray-700">
                <span>ID: {indicator.indicatorIdPublic}</span>
                {indicator.codigoine && (
                  <span className="font-mono">{indicator.codigoine}</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Show more/less button */}
      {data.content.length > 6 && (
        <div className="text-center pt-4">
          <button
            onClick={handleToggleShowAll}
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium flex items-center gap-2 mx-auto"
          >
            {showAll ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
                Mostrar menos
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                Ver todos os {data.content.length} indicadores
              </>
            )}
          </button>
        </div>
      )}

      {/* Detailed Indicator Dialog */}
      {selectedIndicator && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={handleCloseDialog}
        >
          <div
            className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dialog Header */}
            <div className="sticky top-0 bg-gradient-to-r from-primary-600 to-primary-700 p-6 rounded-t-lg">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="px-3 py-1 bg-white bg-opacity-20 rounded text-white text-sm font-medium">
                      #{selectedIndicator.code}
                    </span>
                    <span className="px-3 py-1 bg-white bg-opacity-20 rounded text-white text-sm font-medium">
                      ID: {selectedIndicator.indicatorIdPublic}
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold text-white">
                    {selectedIndicator.name}
                  </h2>
                </div>
                <button
                  onClick={handleCloseDialog}
                  className="ml-4 text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
                  aria-label="Fechar"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Dialog Content */}
            <div className="p-6 space-y-6">
              {/* Description */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
                  <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Descrição
                </h3>
                <p className="text-gray-700 leading-relaxed">{selectedIndicator.descr}</p>
              </div>

              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedIndicator.unit && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium text-gray-700 mb-1">Unidade</div>
                    <div className="text-lg font-semibold text-gray-800">{selectedIndicator.unit}</div>
                  </div>
                )}

                {selectedIndicator.period && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium text-gray-700 mb-1">Período</div>
                    <div className="text-lg font-semibold text-gray-800">{selectedIndicator.period}</div>
                  </div>
                )}

                {selectedIndicator.infoSrc && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium text-gray-700 mb-1">Fonte</div>
                    <div className="text-lg font-semibold text-gray-800">{selectedIndicator.infoSrc}</div>
                  </div>
                )}

                {selectedIndicator.infoProd && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium text-gray-700 mb-1">Produtor</div>
                    <div className="text-lg font-semibold text-gray-800">{selectedIndicator.infoProd}</div>
                  </div>
                )}

                {selectedIndicator.precision !== undefined && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium text-gray-700 mb-1">Precisão</div>
                    <div className="text-lg font-semibold text-gray-800">{selectedIndicator.precision} casas decimais</div>
                  </div>
                )}

                {selectedIndicator.codigoine && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium text-gray-700 mb-1">Código INE</div>
                    <div className="text-lg font-semibold text-gray-800 font-mono">{selectedIndicator.codigoine}</div>
                  </div>
                )}
              </div>

              {/* Geographies */}
              {selectedIndicator.geographies && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Geografias Disponíveis
                  </h3>
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-gray-700">{selectedIndicator.geographies}</p>
                  </div>
                </div>
              )}

              {/* Variables */}
              {selectedIndicator.variables && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    Variáveis
                  </h3>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <p className="text-gray-700">{selectedIndicator.variables}</p>
                  </div>
                </div>
              )}

              {/* Reference Period */}
              {selectedIndicator.refPeriod && selectedIndicator.refPeriod.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Períodos de Referência
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedIndicator.refPeriod.map((period, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium"
                      >
                        {period}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Categories */}
              {selectedIndicator.dimAssocArrDescr && selectedIndicator.dimAssocArrDescr.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                    Categorias
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedIndicator.dimAssocArrDescr.map((category, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-2 bg-blue-100 text-blue-800 rounded-lg text-sm font-medium"
                      >
                        {category.replace(/"/g, '')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Additional Information */}
              {(selectedIndicator.infoLegend || selectedIndicator.infoCalcMethod || selectedIndicator.infoObs) && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Informações Adicionais
                  </h3>

                  {selectedIndicator.infoLegend && (
                    <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                      <div className="font-medium text-yellow-800 mb-1">Legenda</div>
                      <p className="text-gray-700 text-sm">{selectedIndicator.infoLegend}</p>
                    </div>
                  )}

                  {selectedIndicator.infoCalcMethod && (
                    <div className="bg-indigo-50 border-l-4 border-indigo-400 p-4">
                      <div className="font-medium text-indigo-800 mb-1">Método de Cálculo</div>
                      <p className="text-gray-700 text-sm">{selectedIndicator.infoCalcMethod}</p>
                    </div>
                  )}

                  {selectedIndicator.infoObs && (
                    <div className="bg-orange-50 border-l-4 border-orange-400 p-4">
                      <div className="font-medium text-orange-800 mb-1">Observações</div>
                      <p className="text-gray-700 text-sm">{selectedIndicator.infoObs}</p>
                    </div>
                  )}
                </div>
              )}

              {/* WMS Information */}
              {(selectedIndicator.wmsUrl || selectedIndicator.wmsLayers) && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                    Serviços Web Map (WMS)
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                    {selectedIndicator.wmsUrl && (
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">URL do Serviço</div>
                        <a
                          href={selectedIndicator.wmsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600 hover:text-primary-700 text-sm break-all underline"
                        >
                          {selectedIndicator.wmsUrl}
                        </a>
                      </div>
                    )}
                    {selectedIndicator.wmsLayers && (
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">Camadas</div>
                        <div className="text-sm text-gray-700 font-mono">{selectedIndicator.wmsLayers}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Technical Details */}
              <div className="bg-gray-100 p-4 rounded-lg">
                <h3 className="font-sans text-sm font-semibold text-gray-700 mb-2">Detalhes Técnicos</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-gray-700">Tipo de Indicador:</span>
                    <span className="ml-2 font-medium text-gray-800">{selectedIndicator.indicatorType}</span>
                  </div>
                  <div>
                    <span className="text-gray-700">Visível:</span>
                    <span className="ml-2 font-medium text-gray-800">{selectedIndicator.visible ? 'Sim' : 'Não'}</span>
                  </div>
                  {selectedIndicator.lastCategoryGeo !== undefined && (
                    <div>
                      <span className="text-gray-700">Última Categoria Geo:</span>
                      <span className="ml-2 font-medium text-gray-800">{selectedIndicator.lastCategoryGeo}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Dialog Footer */}
            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t border-gray-200 rounded-b-lg">
              <button
                onClick={handleCloseDialog}
                className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

