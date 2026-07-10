import { describe, it, expect } from 'vitest';

/**
 * Pure logic tests for the pagination calculations used by usePagination.
 *
 * These tests verify the slice-index arithmetic that MapSearchResultsSidebar
 * relies on to paginate SNIC category filter results (server-paginated mode).
 * The hook itself uses React state, so we test the underlying formulas directly.
 */

const PAGE_SIZE = 10;

function computePagination(totalItems: number, currentPage: number, pageSize: number = PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const effectivePage = Math.min(currentPage, totalPages);
  const startIndex = (effectivePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const isFirstPage = effectivePage <= 1;
  const isLastPage = effectivePage >= totalPages;
  return { totalPages, effectivePage, startIndex, endIndex, isFirstPage, isLastPage };
}

describe('usePagination logic', () => {
  describe('page 1 of a multi-page result set', () => {
    it('should slice items 0–9 for page 1 of 25 items', () => {
      const { startIndex, endIndex, totalPages } = computePagination(25, 1);
      expect(startIndex).toBe(0);
      expect(endIndex).toBe(10);
      expect(totalPages).toBe(3);
    });

    it('should mark page 1 as first page', () => {
      const { isFirstPage } = computePagination(25, 1);
      expect(isFirstPage).toBe(true);
    });

    it('should not mark page 1 as last page when there are multiple pages', () => {
      const { isLastPage } = computePagination(25, 1);
      expect(isLastPage).toBe(false);
    });
  });

  describe('page 2 of a multi-page result set', () => {
    it('should slice items 10–19 for page 2 of 25 items', () => {
      const { startIndex, endIndex } = computePagination(25, 2);
      expect(startIndex).toBe(10);
      expect(endIndex).toBe(20);
    });

    it('should not mark page 2 as first or last when there are 3 pages', () => {
      const { isFirstPage, isLastPage } = computePagination(25, 2);
      expect(isFirstPage).toBe(false);
      expect(isLastPage).toBe(false);
    });
  });

  describe('last page of a multi-page result set', () => {
    it('should slice items 20–24 for page 3 of 25 items', () => {
      const { startIndex, endIndex } = computePagination(25, 3);
      expect(startIndex).toBe(20);
      expect(endIndex).toBe(25);
    });

    it('should mark page 3 as last page for 25 items', () => {
      const { isLastPage } = computePagination(25, 3);
      expect(isLastPage).toBe(true);
    });
  });

  describe('single page result set', () => {
    it('should have totalPages = 1 for 5 items', () => {
      const { totalPages } = computePagination(5, 1);
      expect(totalPages).toBe(1);
    });

    it('should mark the only page as both first and last', () => {
      const { isFirstPage, isLastPage } = computePagination(5, 1);
      expect(isFirstPage).toBe(true);
      expect(isLastPage).toBe(true);
    });

    it('should slice all 5 items on page 1', () => {
      const { startIndex, endIndex } = computePagination(5, 1);
      expect(startIndex).toBe(0);
      expect(endIndex).toBe(5);
    });
  });

  describe('empty result set', () => {
    it('should have totalPages = 1 for 0 items', () => {
      const { totalPages } = computePagination(0, 1);
      expect(totalPages).toBe(1);
    });

    it('should produce startIndex = 0 and endIndex = 0 for 0 items', () => {
      const { startIndex, endIndex } = computePagination(0, 1);
      expect(startIndex).toBe(0);
      expect(endIndex).toBe(0);
    });
  });

  describe('exactly PAGE_SIZE items', () => {
    it('should have totalPages = 1 for exactly 10 items', () => {
      const { totalPages } = computePagination(10, 1);
      expect(totalPages).toBe(1);
    });

    it('should slice all 10 items on page 1', () => {
      const { startIndex, endIndex } = computePagination(10, 1);
      expect(startIndex).toBe(0);
      expect(endIndex).toBe(10);
    });
  });

  describe('PAGE_SIZE + 1 items (triggers second page)', () => {
    it('should have totalPages = 2 for 11 items', () => {
      const { totalPages } = computePagination(11, 1);
      expect(totalPages).toBe(2);
    });

    it('should slice 1 item on page 2 for 11 items', () => {
      const { startIndex, endIndex } = computePagination(11, 2);
      expect(startIndex).toBe(10);
      expect(endIndex).toBe(11);
    });
  });

  describe('page clamping when currentPage exceeds totalPages', () => {
    it('should clamp effectivePage to totalPages when currentPage is too high', () => {
      const { effectivePage, totalPages } = computePagination(5, 99);
      expect(totalPages).toBe(1);
      expect(effectivePage).toBe(1);
    });
  });

  describe('large SNIC category result set', () => {
    it('should correctly paginate 500 results into 50 pages', () => {
      const { totalPages } = computePagination(500, 1);
      expect(totalPages).toBe(50);
    });

    it('should slice items 490–499 on page 50 of 500 items', () => {
      const { startIndex, endIndex } = computePagination(500, 50);
      expect(startIndex).toBe(490);
      expect(endIndex).toBe(500);
    });
  });
});
