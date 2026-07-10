/**
 * Direction Tool Data Structure
 * Maps user needs to DGT systems and platforms
 */

import { loadRuntimeConfig, type RuntimeConfig } from '@/lib/runtimeConfig';

export interface DirectionOption {
  id: string;
  titleKey: string;
  descriptionKey: string;
  url: string;
  external: boolean;
}

export interface DirectionCategory {
  id: string;
  titleKey: string;
  descriptionKey: string;
  options: DirectionOption[];
}

/**
 * Get direction categories with URLs from runtime configuration
 */
export async function getDirectionCategories(): Promise<DirectionCategory[]> {
  const config = await loadRuntimeConfig();
  return buildDirectionCategories(config);
}

/**
 * Build direction categories using runtime configuration
 */
function buildDirectionCategories(config: RuntimeConfig): DirectionCategory[] {
  return [
    {
      id: 'maps-geo',
      titleKey: 'mapsGeo.title',
      descriptionKey: 'mapsGeo.description',
      options: [
        {
          id: 'snig',
          titleKey: 'direction.options.snig.title',
          descriptionKey: 'direction.options.snig.description',
          url: config.externalUrls.snig,
          external: true,
        },
        {
          id: 'map-viewer',
          titleKey: 'direction.options.mapViewer.title',
          descriptionKey: 'direction.options.mapViewer.description',
          url: '/mapa',
          external: false,
        },
        {
          id: 'geo-catalog',
          titleKey: 'direction.options.geoCatalog.title',
          descriptionKey: 'direction.options.geoCatalog.description',
          url: config.externalUrls.snigGeoportal,
          external: true,
        },
      ],
    },
    {
      id: 'territorial-data',
      titleKey: 'territorialData.title',
      descriptionKey: 'territorialData.description',
      options: [
        {
          id: 'ootu',
          titleKey: 'direction.options.ootu.title',
          descriptionKey: 'direction.options.ootu.description',
          url: config.externalUrls.dgterritorioObservatorio,
          external: true,
        },
        {
          id: 'territorial-stats',
          titleKey: 'direction.options.territorialStats.title',
          descriptionKey: 'direction.options.territorialStats.description',
          url: '/dados',
          external: false,
        },
      ],
    },
    {
      id: 'planning',
      titleKey: 'planning.title',
      descriptionKey: 'planning.description',
      options: [
        {
          id: 'pdm',
          titleKey: 'direction.options.pdm.title',
          descriptionKey: 'direction.options.pdm.description',
          url: config.externalUrls.snig,
          external: true,
        },
        {
          id: 'prot',
          titleKey: 'direction.options.prot.title',
          descriptionKey: 'direction.options.prot.description',
          url: config.externalUrls.dgterritorio,
          external: true,
        },
        {
          id: 'igt',
          titleKey: 'direction.options.igt.title',
          descriptionKey: 'direction.options.igt.description',
          url: config.externalUrls.dgterritorio,
          external: true,
        },
      ],
    },
    {
      id: 'services',
      titleKey: 'services.title',
      descriptionKey: 'services.description',
      options: [
        {
          id: 'licensing',
          titleKey: 'direction.options.licensing.title',
          descriptionKey: 'direction.options.licensing.description',
          url: config.externalUrls.dgterritorio,
          external: true,
        },
        {
          id: 'cadastre',
          titleKey: 'direction.options.cadastre.title',
          descriptionKey: 'direction.options.cadastre.description',
          url: config.externalUrls.dgterritorio,
          external: true,
        },
      ],
    },
    {
      id: 'environment',
      titleKey: 'environment.title',
      descriptionKey: 'environment.description',
      options: [
        {
          id: 'natura2000',
          titleKey: 'direction.options.natura2000.title',
          descriptionKey: 'direction.options.natura2000.description',
          url: config.externalUrls.snig,
          external: true,
        },
        {
          id: 'protected-areas',
          titleKey: 'direction.options.protectedAreas.title',
          descriptionKey: 'direction.options.protectedAreas.description',
          url: '/mapa',
          external: false,
        },
      ],
    },
    {
      id: 'documentation',
      titleKey: 'documentation.title',
      descriptionKey: 'documentation.description',
      options: [
        {
          id: 'legislation',
          titleKey: 'direction.options.legislation.title',
          descriptionKey: 'direction.options.legislation.description',
          url: config.externalUrls.dgterritorio,
          external: true,
        },
        {
          id: 'technical-norms',
          titleKey: 'direction.options.technicalNorms.title',
          descriptionKey: 'direction.options.technicalNorms.description',
          url: config.externalUrls.dgterritorio,
          external: true,
        },
        {
          id: 'publications',
          titleKey: 'direction.options.publications.title',
          descriptionKey: 'direction.options.publications.description',
          url: config.externalUrls.dgterritorio,
          external: true,
        },
      ],
    },
  ];
}

