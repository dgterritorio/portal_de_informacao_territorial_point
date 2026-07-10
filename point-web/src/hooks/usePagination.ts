import { useState, useCallback, useMemo } from 'react';

interface UsePaginationOptions {
  /** Total number of items to paginate */
  totalItems: number;
  /** Number of items per page (default: 10) */
  pageSize?: number;
  /** Initial page number (1-based, default: 1) */
  initialPage?: number;
}

interface UsePaginationReturn {
  /** Current page number (1-based) */
  currentPage: number;
  /** Total number of pages */
  totalPages: number;
  /** Total number of items */
  totalItems: number;
  /** Number of items per page */
  pageSize: number;
  /** Start index for slicing the current page (0-based) */
  startIndex: number;
  /** End index for slicing the current page (0-based, exclusive) */
  endIndex: number;
  /** Navigate to a specific page */
  goToPage: (page: number) => void;
  /** Navigate to the next page */
  nextPage: () => void;
  /** Navigate to the previous page */
  previousPage: () => void;
  /** Reset to the first page */
  resetPage: () => void;
  /** Whether the current page is the first page */
  isFirstPage: boolean;
  /** Whether the current page is the last page */
  isLastPage: boolean;
}

/**
 * Generic client-side pagination hook.
 * Manages page state and computes slice indices for the current page.
 */
export function usePagination({
  totalItems,
  pageSize = 10,
  initialPage = 1,
}: UsePaginationOptions): UsePaginationReturn {
  const [currentPage, setCurrentPage] = useState(initialPage);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalItems / pageSize)),
    [totalItems, pageSize],
  );

  // Clamp current page when totalItems changes
  const effectivePage = useMemo(
    () => Math.min(currentPage, totalPages),
    [currentPage, totalPages],
  );

  const startIndex = (effectivePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const isFirstPage = effectivePage <= 1;
  const isLastPage = effectivePage >= totalPages;

  const goToPage = useCallback(
    (page: number) => {
      const clamped = Math.max(1, Math.min(page, totalPages));
      setCurrentPage(clamped);
    },
    [totalPages],
  );

  const nextPage = useCallback(() => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  }, [totalPages]);

  const previousPage = useCallback(() => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  }, []);

  const resetPage = useCallback(() => {
    setCurrentPage(1);
  }, []);

  return {
    currentPage: effectivePage,
    totalPages,
    totalItems,
    pageSize,
    startIndex,
    endIndex,
    goToPage,
    nextPage,
    previousPage,
    resetPage,
    isFirstPage,
    isLastPage,
  };
}