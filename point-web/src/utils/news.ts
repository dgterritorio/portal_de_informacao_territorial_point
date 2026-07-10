/**
 * Pure helper functions for news article display.
 *
 * Extracted here so they can be shared between NewsWidget and NewsArticleModal
 * and unit-tested without any React or framework dependencies.
 */

/** Native pixel width of news article images served by the CMS. */
export const NEWS_IMAGE_WIDTH = 470;

/** Native pixel height of news article images served by the CMS. */
export const NEWS_IMAGE_HEIGHT = 390;

/** Formats an ISO date string into pt-PT locale long format. */
export const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  try {
    return new Date(dateString).toLocaleDateString('pt-PT', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return '';
  }
};

/** Resolves an image URL — absolute URLs pass through, relative ones are prefixed with the API base. */
export const buildImageUrl = (
  imageUrl: string | undefined,
  apiBaseUrl: string,
): string | undefined => {
  if (!imageUrl) return undefined;
  return imageUrl.startsWith('http') ? imageUrl : `${apiBaseUrl}${imageUrl}`;
};

/**
 * Extracts the content of the first {@code <p>} tag from sanitized HTML.
 *
 * <p>This allows the news modal to show only the lead paragraph without
 * requiring the user to scroll through the full article body.</p>
 *
 * @param html sanitized HTML string (output of DOMPurify)
 * @return the inner content of the first paragraph, or {@code null} when
 *         the input is empty or contains no {@code <p>} element
 */
export const extractFirstParagraph = (html: string | null): string | null => {
  if (!html) return null;
  const match = html.match(/<p[^>]*>(.*?)<\/p>/s);
  return match ? match[1] : null;
};

/**
 * Checks whether the HTML contains more than one {@code <p>} tag,
 * indicating that {@link extractFirstParagraph} would truncate content.
 *
 * @param html sanitized HTML string (output of DOMPurify)
 * @return {@code true} when the HTML has at least two {@code <p>} elements
 */
export const hasMultipleParagraphs = (html: string | null): boolean => {
  if (!html) return false;
  const matches = html.match(/<p[^>]*>/g);
  return matches !== null && matches.length > 1;
};
