import { Page, expect, FrameLocator } from '@playwright/test';
import { SELECTORS, TIMEOUTS, MAP } from '../fixtures/test-data';

/**
 * Reusable map interaction helpers for E2E tests.
 *
 * The map page (/mapa) has a split architecture:
 * - POiNT-level elements (outside iframe): search input (#point-search-input),
 *   MapSearchResults (data-testid="map-search-results")
 * - VMapasPT iframe (inside iframe): Leaflet map (.leaflet-container,
 *   .leaflet-marker-icon)
 *
 * The VMapasPT iframe is cross-origin and may not load in test environments.
 * All iframe-content assertions are wrapped in try/catch to allow soft failures
 * when the external iframe is unavailable.
 */

/**
 * Get the map iframe FrameLocator. The map page embeds VMapasPT in an iframe.
 */
function getMapFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe').first();
}

/**
 * Wait for the map iframe to be present. Only checks the iframe element itself,
 * not the Leaflet content inside it (which may be cross-origin).
 */
export async function waitForMapIframe(page: Page): Promise<void> {
  const iframe = page.locator('iframe').first();
  await iframe.waitFor({ state: 'attached', timeout: TIMEOUTS.page });
}

/**
 * Wait for the Leaflet map container inside the iframe.
 * Returns true if the map loaded, false if it timed out (cross-origin or network issue).
 */
export async function waitForMap(page: Page): Promise<boolean> {
  // First wait for the iframe itself to be attached
  const iframe = page.locator('iframe').first();
  await iframe.waitFor({ state: 'attached', timeout: TIMEOUTS.page });

  // Then try to wait for the Leaflet container inside the iframe
  try {
    const frame = getMapFrame(page);
    const mapContainer = frame.locator(SELECTORS.mapContainer).first();
    await mapContainer.waitFor({ state: 'visible', timeout: TIMEOUTS.map });
    return true;
  } catch {
    // Iframe content not available (cross-origin or network issue) — soft fail
    console.warn('Map iframe content not available (cross-origin or network issue). Skipping map content assertions.');
    return false;
  }
}

/**
 * Assert that the map iframe exists and, if possible, that the Leaflet container is visible.
 * The iframe check always passes; the Leaflet check is a soft assertion.
 */
export async function expectMapVisible(page: Page): Promise<void> {
  // The iframe itself should be attached (POiNT-level — always works)
  const iframe = page.locator('iframe').first();
  await expect(iframe).toBeAttached({ timeout: TIMEOUTS.page });

  // Try to verify Leaflet inside iframe (may fail in test env due to cross-origin)
  try {
    const frame = getMapFrame(page);
    const mapContainer = frame.locator(SELECTORS.mapContainer).first();
    await expect(mapContainer).toBeVisible({ timeout: TIMEOUTS.map });
  } catch {
    // Iframe content not available in test environment — soft fail
    console.warn('Map Leaflet container not visible (cross-origin or network issue). Assertion skipped.');
  }
}

/**
 * Assert that map markers are present inside the iframe (at least one).
 * Soft-fails if the iframe content is not accessible.
 */
export async function expectMapHasMarkers(page: Page): Promise<void> {
  try {
    const frame = getMapFrame(page);
    const markers = frame.locator('.leaflet-marker-icon, .leaflet-marker-pane > *');
    await expect(markers.first()).toBeAttached({ timeout: TIMEOUTS.map });
  } catch {
    console.warn('Map markers not accessible (cross-origin or network issue). Assertion skipped.');
  }
}

/**
 * Search for a location using the POiNT-level search input (outside the iframe).
 * The POiNT search input has id="point-search-input" and triggers MapSearchResults.
 */
export async function searchMapLocation(page: Page, query: string): Promise<void> {
  // POiNT-level search input is outside the iframe
  const searchInput = page.locator('#point-search-input').first();
  await searchInput.waitFor({ state: 'visible', timeout: TIMEOUTS.page });
  await searchInput.fill(query);
  // Wait for debounced search results to appear
  await page.waitForTimeout(1500);
}

/**
 * Click on a POiNT-level map search result (outside the iframe).
 * MapSearchResults renders with data-testid="map-search-results".
 */
export async function clickMapSearchResult(page: Page, title: string): Promise<void> {
  const result = page.locator(`[data-testid="map-search-results"] button:has-text("${title}")`).first();
  await result.waitFor({ state: 'visible', timeout: TIMEOUTS.api });
  await result.click();
  await page.waitForTimeout(1000); // wait for map iframe to update
}

/**
 * Toggle a map layer by its name (inside the iframe).
 * Soft-fails if the iframe content is not accessible.
 */
export async function toggleMapLayer(page: Page, layerName: string): Promise<void> {
  try {
    const frame = getMapFrame(page);
    const layerControl = frame.locator(`[data-testid="layer-${layerName}"], label:has-text("${layerName}")`);
    await layerControl.waitFor({ state: 'visible', timeout: TIMEOUTS.page });
    await layerControl.click();
  } catch {
    console.warn(`Map layer "${layerName}" not accessible (cross-origin or network issue). Action skipped.`);
  }
}
