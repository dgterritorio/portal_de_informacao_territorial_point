import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useToast } from '../../hooks/useToast';

describe('useToast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should initialize with hidden toast', () => {
    const { result } = renderHook(() => useToast());

    expect(result.current.toast.visible).toBe(false);
    expect(result.current.toast.message).toBe('');
    expect(result.current.toast.type).toBe('info');
  });

  it('should show toast with message and default type', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.showToast('Operation successful');
    });

    expect(result.current.toast.visible).toBe(true);
    expect(result.current.toast.message).toBe('Operation successful');
    expect(result.current.toast.type).toBe('info');
  });

  it('should show toast with success type', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.showToast('Saved!', 'success');
    });

    expect(result.current.toast.visible).toBe(true);
    expect(result.current.toast.type).toBe('success');
  });

  it('should show toast with error type', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.showToast('Something went wrong', 'error');
    });

    expect(result.current.toast.visible).toBe(true);
    expect(result.current.toast.type).toBe('error');
  });

  it('should hide toast when hideToast is called', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.showToast('Test message');
    });

    expect(result.current.toast.visible).toBe(true);

    act(() => {
      result.current.hideToast();
    });

    expect(result.current.toast.visible).toBe(false);
    // Message should still be present (just hidden)
    expect(result.current.toast.message).toBe('Test message');
  });

  it('should auto-dismiss toast after 4 seconds', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.showToast('Auto-dismiss test');
    });

    expect(result.current.toast.visible).toBe(true);

    // Advance timer by 4 seconds
    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(result.current.toast.visible).toBe(false);
  });

  it('should not auto-dismiss toast before 4 seconds', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.showToast('Still visible');
    });

    expect(result.current.toast.visible).toBe(true);

    // Advance timer by 3.9 seconds
    act(() => {
      vi.advanceTimersByTime(3900);
    });

    expect(result.current.toast.visible).toBe(true);
  });

  it('should replace previous toast when showing new one', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.showToast('First message', 'info');
    });

    expect(result.current.toast.message).toBe('First message');

    act(() => {
      result.current.showToast('Second message', 'error');
    });

    expect(result.current.toast.message).toBe('Second message');
    expect(result.current.toast.type).toBe('error');
    expect(result.current.toast.visible).toBe(true);
  });

  it('should clear auto-dismiss timer when toast is manually hidden', () => {
    const { result } = renderHook(() => useToast());

    act(() => {
      result.current.showToast('Timer test');
    });

    act(() => {
      result.current.hideToast();
    });

    expect(result.current.toast.visible).toBe(false);

    // Advance timer - should not cause any issues
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current.toast.visible).toBe(false);
  });
});