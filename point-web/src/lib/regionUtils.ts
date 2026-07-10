import { OndeBbox } from '@/types/region';

/** A region entry as received from the SNIG vocabularies API */
export interface RegionEntry {
  label: string;
  uri: string;
  bbox?: OndeBbox;
}

/** Semantic group for a region, derived from its URI pattern */
export type RegionGroup = 'country' | 'nuts1' | 'nuts2';

/** Display order for region groups (lower = shown first) */
const GROUP_ORDER: Record<RegionGroup, number> = {
  country: 0,
  nuts1: 1,
  nuts2: 2,
};

/** i18n key suffix for each group */
export const GROUP_I18N_KEY: Record<RegionGroup, string> = {
  country: 'regionGroupCountry',
  nuts1: 'regionGroupNuts1',
  nuts2: 'regionGroupNuts2',
};

/**
 * Classifies a region URI into a semantic group based on known SNIG URI patterns.
 * Returns `null` for URIs that don't match any known pattern.
 *
 * SNIG vocabularies use URIs that contain segments like "nuts1", "nuts2", etc.
 * Example URIs:
 *   - .../external.place.regions/nuts1/...
 *   - .../external.place.regions/nuts2/...
 *   - .../external.place.regions/country/...
 */
export function classifyRegion(uri: string): RegionGroup | null {
  const lower = uri.toLowerCase();

  if (lower.includes('nuts1')) return 'nuts1';
  if (lower.includes('nuts2')) return 'nuts2';
  if (lower.includes('country') || lower.includes('pais')) return 'country';

  return null;
}

/** A group of regions sharing the same semantic classification */
export interface GroupedRegion {
  group: RegionGroup;
  regions: RegionEntry[];
}

/**
 * Groups regions by their semantic classification (derived from URI),
 * sorts groups by defined order, and sorts regions alphabetically within each group.
 */
export function groupAndSortRegions(regions: RegionEntry[]): GroupedRegion[] {
  const map = new Map<RegionGroup, RegionEntry[]>();

  for (const region of regions) {
    const group = classifyRegion(region.uri);
    if (group === null) continue;
    if (!map.has(group)) {
      map.set(group, []);
    }
    map.get(group)!.push(region);
  }

  // Sort regions within each group alphabetically by label (locale-aware for Portuguese)
  for (const entries of map.values()) {
    entries.sort((a, b) => a.label.localeCompare(b.label, 'pt'));
  }

  // Build sorted array of groups
  const groups: GroupedRegion[] = [];
  for (const [group, entries] of map.entries()) {
    groups.push({ group, regions: entries });
  }

  groups.sort((a, b) => GROUP_ORDER[a.group] - GROUP_ORDER[b.group]);

  return groups;
}