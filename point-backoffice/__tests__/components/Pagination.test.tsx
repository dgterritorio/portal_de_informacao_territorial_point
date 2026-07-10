import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Pagination } from '../../components/Pagination';

// Mock next-intl
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const translations: Record<string, string> = {
      previous: 'Previous',
      next: 'Next',
      showing: 'Showing',
      to: 'to',
      of: 'of',
      results: 'results',
    };
    return translations[key] || key;
  },
}));

describe('Pagination', () => {
  const defaultProps = {
    page: 0,
    totalPages: 5,
    totalElements: 50,
    pageSize: 10,
    onPageChange: vi.fn(),
  };

  it('should not render when totalPages is 1 or less', () => {
    const { container } = render(
      <Pagination {...defaultProps} totalPages={1} />
    );

    expect(container.innerHTML).toBe('');
  });

  it('should not render when totalPages is 0', () => {
    const { container } = render(
      <Pagination {...defaultProps} totalPages={0} />
    );

    expect(container.innerHTML).toBe('');
  });

  it('should render pagination when totalPages > 1', () => {
    render(<Pagination {...defaultProps} />);

    // Both mobile and desktop views render Previous/Next buttons
    expect(screen.getAllByText('Previous').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Next').length).toBeGreaterThan(0);
  });

  it('should display correct page info', () => {
    render(<Pagination {...defaultProps} page={2} />);

    // Page 2 (0-indexed) with pageSize 10 means items 21-30 of 50
    expect(screen.getByText('21')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();
    expect(screen.getByText('50')).toBeInTheDocument();
  });

  it('should display "Showing X to Y of Z results" on desktop', () => {
    render(<Pagination {...defaultProps} />);

    expect(screen.getByText(/Showing/)).toBeInTheDocument();
    expect(screen.getByText(/results/)).toBeInTheDocument();
  });

  it('should calculate startItem correctly for first page', () => {
    render(<Pagination {...defaultProps} page={0} pageSize={10} />);

    // startItem = 0 * 10 + 1 = 1
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('should calculate endItem correctly for last page', () => {
    render(
      <Pagination
        {...defaultProps}
        page={4}
        totalPages={5}
        totalElements={47}
        pageSize={10}
      />
    );

    // endItem = Math.min(5 * 10, 47) = 47
    // "47" appears as both endItem and totalElements in desktop view
    const fortySevens = screen.getAllByText('47');
    expect(fortySevens.length).toBeGreaterThanOrEqual(2);
  });

  it('should disable Previous button on first page', () => {
    render(<Pagination {...defaultProps} page={0} />);

    // There are two "Previous" buttons (mobile + desktop), both should be disabled
    const previousButtons = screen.getAllByText('Previous');
    previousButtons.forEach((button) => {
      expect(button).toBeDisabled();
    });
  });

  it('should disable Next button on last page', () => {
    render(<Pagination {...defaultProps} page={4} totalPages={5} />);

    const nextButtons = screen.getAllByText('Next');
    nextButtons.forEach((button) => {
      expect(button).toBeDisabled();
    });
  });

  it('should enable Previous button when not on first page', () => {
    render(<Pagination {...defaultProps} page={1} />);

    const previousButtons = screen.getAllByText('Previous');
    previousButtons.forEach((button) => {
      expect(button).not.toBeDisabled();
    });
  });

  it('should enable Next button when not on last page', () => {
    render(<Pagination {...defaultProps} page={2} totalPages={5} />);

    const nextButtons = screen.getAllByText('Next');
    nextButtons.forEach((button) => {
      expect(button).not.toBeDisabled();
    });
  });

  it('should call onPageChange with previous page when Previous is clicked', () => {
    const onPageChange = vi.fn();
    render(<Pagination {...defaultProps} page={3} onPageChange={onPageChange} />);

    const previousButtons = screen.getAllByText('Previous');
    fireEvent.click(previousButtons[0]);

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('should call onPageChange with next page when Next is clicked', () => {
    const onPageChange = vi.fn();
    render(<Pagination {...defaultProps} page={2} onPageChange={onPageChange} />);

    const nextButtons = screen.getAllByText('Next');
    fireEvent.click(nextButtons[0]);

    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('should not go below page 0 when Previous is clicked on page 0', () => {
    const onPageChange = vi.fn();
    render(<Pagination {...defaultProps} page={0} onPageChange={onPageChange} />);

    const previousButtons = screen.getAllByText('Previous');
    // Previous is disabled on page 0, but if clicked, it should call with max(0, 0-1) = 0
    expect(previousButtons[0]).toBeDisabled();
  });

  it('should display current page number and total pages', () => {
    render(<Pagination {...defaultProps} page={2} totalPages={5} />);

    // Page display shows "3 / 5" (1-indexed for display) in desktop nav
    expect(screen.getByText('3 / 5')).toBeInTheDocument();
  });
});