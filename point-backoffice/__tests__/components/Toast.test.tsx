import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Toast } from '../../components/Toast';
import { ToastState } from '../../hooks/useToast';

describe('Toast', () => {
  const baseToast: ToastState = {
    message: '',
    type: 'info',
    visible: false,
  };

  it('should not render when toast is not visible', () => {
    const { container } = render(
      <Toast toast={{ ...baseToast, visible: false }} onClose={() => {}} />
    );

    expect(container.innerHTML).toBe('');
  });

  it('should render success toast with correct styling', () => {
    render(
      <Toast
        toast={{ message: 'Success!', type: 'success', visible: true }}
        onClose={() => {}}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert.textContent).toContain('Success!');
    expect(alert.className).toContain('bg-green-600');
  });

  it('should render error toast with correct styling', () => {
    render(
      <Toast
        toast={{ message: 'Error occurred', type: 'error', visible: true }}
        onClose={() => {}}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert.textContent).toContain('Error occurred');
    expect(alert.className).toContain('bg-red-600');
  });

  it('should render info toast with correct styling', () => {
    render(
      <Toast
        toast={{ message: 'Info message', type: 'info', visible: true }}
        onClose={() => {}}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert.textContent).toContain('Info message');
    expect(alert.className).toContain('bg-blue-600');
  });

  it('should call onClose when clicked', () => {
    const onClose = vi.fn();
    render(
      <Toast
        toast={{ message: 'Click me', type: 'info', visible: true }}
        onClose={onClose}
      />
    );

    const alert = screen.getByRole('alert');
    fireEvent.click(alert);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should have aria-live="polite" for accessibility', () => {
    render(
      <Toast
        toast={{ message: 'Accessible toast', type: 'info', visible: true }}
        onClose={() => {}}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'polite');
  });

  it('should display the message text', () => {
    render(
      <Toast
        toast={{ message: 'Hello World', type: 'success', visible: true }}
        onClose={() => {}}
      />
    );

    expect(screen.getByText('Hello World')).toBeInTheDocument();
  });
});