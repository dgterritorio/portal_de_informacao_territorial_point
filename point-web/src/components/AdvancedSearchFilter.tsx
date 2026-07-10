import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';

export interface AdvancedSearchFilters {
  theme?: string;
  entity?: string;
  coverage?: string;
  dataType?: string;
  format?: string;
  license?: string;
  dateFrom?: string;
  dateTo?: string;
}

interface AdvancedSearchFilterProps {
  onFiltersChange: (filters: AdvancedSearchFilters) => void;
  isOpen: boolean;
  currentFilters: AdvancedSearchFilters;
}

export const AdvancedSearchFilter: React.FC<AdvancedSearchFilterProps> = ({
  onFiltersChange,
  isOpen,
  currentFilters,
}) => {
  const t = useTranslations('search');
  const [filters, setFilters] = useState<AdvancedSearchFilters>(currentFilters);

  // Themes based on documentation
  const themes = [
    { id: 'agriculture', name: 'Agricultura, Pesca, Pecuária' },
    { id: 'environment', name: 'Ambiente' },
    { id: 'climate', name: 'Climatologia, Atmosfera' },
    { id: 'planning', name: 'Planeamento e Cadastro' },
    { id: 'economy', name: 'Economia' },
    { id: 'energy', name: 'Energia' },
    { id: 'geology', name: 'Geologia' },
    { id: 'health', name: 'Saúde' },
    { id: 'transport', name: 'Transportes' },
    { id: 'society', name: 'Sociedade' },
    { id: 'elevation', name: 'Elevação' },
    { id: 'imagery', name: 'Imagens, Ortofotomapas' },
  ];

  // Entities based on documentation
  const entities = [
    { id: 'apa', name: 'APA - Agência Portuguesa do Ambiente' },
    { id: 'ipma', name: 'IPMA - Instituto Português do Mar e da Atmosfera' },
    { id: 'dgt', name: 'DGT - Direção-Geral do Território' },
    { id: 'icnf', name: 'ICNF - Instituto da Conservação da Natureza e das Florestas' },
    { id: 'dgadr', name: 'DGADR - Direção-Geral de Agricultura e Desenvolvimento Rural' },
    { id: 'ine', name: 'INE - Instituto Nacional de Estatística' },
    { id: 'dgs', name: 'DGS - Direção-Geral da Saúde' },
  ];

  // Coverage levels based on documentation
  const coverages = [
    { id: 'national', name: 'Nacional' },
    { id: 'regional', name: 'Regional (NUTS II)' },
    { id: 'district', name: 'Distrital' },
    { id: 'municipal', name: 'Concelho' },
    { id: 'parish', name: 'Freguesia' },
  ];

  // Data types based on documentation
  const dataTypes = [
    { id: 'vector', name: 'Vetorial' },
    { id: 'raster', name: 'Raster' },
    { id: 'table', name: 'Tabular' },
    { id: 'service', name: 'Serviço' },
  ];

  // Formats based on documentation
  const formats = [
    { id: 'geojson', name: 'GeoJSON' },
    { id: 'shapefile', name: 'Shapefile' },
    { id: 'gml', name: 'GML' },
    { id: 'kml', name: 'KML' },
    { id: 'csv', name: 'CSV' },
    { id: 'wms', name: 'WMS' },
    { id: 'wfs', name: 'WFS' },
  ];

  // Licenses based on documentation
  const licenses = [
    { id: 'cc-by', name: 'CC BY - Atribuição' },
    { id: 'cc-by-sa', name: 'CC BY-SA - Atribuição-CompartilhaIgual' },
    { id: 'cc0', name: 'CC0 - Domínio Público' },
    { id: 'open', name: 'Licença Aberta' },
    { id: 'restricted', name: 'Uso Restrito' },
  ];

  // Update filters when currentFilters change
  useEffect(() => {
    setFilters(currentFilters);
  }, [currentFilters]);

  const handleFilterChange = (field: keyof AdvancedSearchFilters, value: string) => {
    const newFilters = {
      ...filters,
      [field]: value || undefined,
    };
    setFilters(newFilters);
    // Apply filters immediately on change
    onFiltersChange(newFilters);
  };

  const handleClear = () => {
    setFilters({});
    onFiltersChange({});
  };

  if (!isOpen) return null;

  return (
    <div className="mt-4 p-6 bg-white border border-gray-200 rounded-xl shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            {t('advancedSearch') || 'Pesquisa Avançada'}
          </h3>
          <p className="text-sm text-gray-700 mt-1">
            {t('advancedSearchDescription') || 'Refine a sua pesquisa com filtros temáticos e critérios específicos'}
          </p>
        </div>
        <button
          onClick={handleClear}
          className="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors flex items-center gap-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          {t('clearFilters') || 'Limpar Filtros'}
        </button>
      </div>

      {/* Filters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Theme Filter */}
        <div>
          <label htmlFor="theme-filter" className="block text-sm font-medium text-gray-700 mb-2">
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              {t('themeFilter') || 'Tema'}
            </span>
          </label>
          <select
            id="theme-filter"
            value={filters.theme || ''}
            onChange={(e) => handleFilterChange('theme', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
          >
            <option value="">{t('allThemes') || 'Todos os temas'}</option>
            {themes.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.name}
              </option>
            ))}
          </select>
        </div>

        {/* Entity Filter */}
        <div>
          <label htmlFor="entity-filter" className="block text-sm font-medium text-gray-700 mb-2">
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              {t('entityFilter') || 'Entidade Responsável'}
            </span>
          </label>
          <select
            id="entity-filter"
            value={filters.entity || ''}
            onChange={(e) => handleFilterChange('entity', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
          >
            <option value="">{t('allEntities') || 'Todas as entidades'}</option>
            {entities.map((entity) => (
              <option key={entity.id} value={entity.id}>
                {entity.name}
              </option>
            ))}
          </select>
        </div>

        {/* Coverage Filter */}
        <div>
          <label htmlFor="coverage-filter" className="block text-sm font-medium text-gray-700 mb-2">
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {t('coverageFilter') || 'Cobertura Geográfica'}
            </span>
          </label>
          <select
            id="coverage-filter"
            value={filters.coverage || ''}
            onChange={(e) => handleFilterChange('coverage', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
          >
            <option value="">{t('allCoverages') || 'Todas as coberturas'}</option>
            {coverages.map((coverage) => (
              <option key={coverage.id} value={coverage.id}>
                {coverage.name}
              </option>
            ))}
          </select>
        </div>

        {/* Data Type Filter */}
        <div>
          <label htmlFor="datatype-filter" className="block text-sm font-medium text-gray-700 mb-2">
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
              </svg>
              {t('dataTypeFilter') || 'Tipo de Dados'}
            </span>
          </label>
          <select
            id="datatype-filter"
            value={filters.dataType || ''}
            onChange={(e) => handleFilterChange('dataType', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
          >
            <option value="">{t('allDataTypes') || 'Todos os tipos'}</option>
            {dataTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </div>

        {/* Format Filter */}
        <div>
          <label htmlFor="format-filter" className="block text-sm font-medium text-gray-700 mb-2">
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {t('formatFilter') || 'Formato'}
            </span>
          </label>
          <select
            id="format-filter"
            value={filters.format || ''}
            onChange={(e) => handleFilterChange('format', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
          >
            <option value="">{t('allFormats') || 'Todos os formatos'}</option>
            {formats.map((format) => (
              <option key={format.id} value={format.id}>
                {format.name}
              </option>
            ))}
          </select>
        </div>

        {/* License Filter */}
        <div>
          <label htmlFor="license-filter" className="block text-sm font-medium text-gray-700 mb-2">
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4 text-pink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              {t('licenseFilter') || 'Licença'}
            </span>
          </label>
          <select
            id="license-filter"
            value={filters.license || ''}
            onChange={(e) => handleFilterChange('license', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
          >
            <option value="">{t('allLicenses') || 'Todas as licenças'}</option>
            {licenses.map((license) => (
              <option key={license.id} value={license.id}>
                {license.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <p className="block text-sm font-medium text-gray-700 mb-3">
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {t('dateRangeFilter') || 'Período de Atualização'}
          </span>
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="date-from" className="block text-xs text-gray-600 mb-1">
              {t('dateFrom') || 'De'}
            </label>
            <input
              id="date-from"
              type="date"
              value={filters.dateFrom || ''}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label htmlFor="date-to" className="block text-xs text-gray-600 mb-1">
              {t('dateTo') || 'Até'}
            </label>
            <input
              id="date-to"
              type="date"
              value={filters.dateTo || ''}
              onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Active Filters Summary */}
      {Object.values(filters).some(v => v) && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-xs font-medium text-gray-600 mb-2">
            {t('activeFilters') || 'Filtros Ativos'}:
          </p>
          <div className="flex flex-wrap gap-2">
            {filters.theme && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {themes.find(t => t.id === filters.theme)?.name}
              </span>
            )}
            {filters.entity && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {entities.find(e => e.id === filters.entity)?.name}
              </span>
            )}
            {filters.coverage && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {coverages.find(c => c.id === filters.coverage)?.name}
              </span>
            )}
            {filters.dataType && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {dataTypes.find(d => d.id === filters.dataType)?.name}
              </span>
            )}
            {filters.format && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-100 text-indigo-800 text-xs rounded-full">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {formats.find(f => f.id === filters.format)?.name}
              </span>
            )}
            {filters.license && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-pink-100 text-pink-800 text-xs rounded-full">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {licenses.find(l => l.id === filters.license)?.name}
              </span>
            )}
            {(filters.dateFrom || filters.dateTo) && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded-full">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {filters.dateFrom || '...'} - {filters.dateTo || '...'}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

