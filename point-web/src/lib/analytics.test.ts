// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { trackEvent, flushEventQueue } from './analytics';

describe('analytics', () => {
  beforeEach(() => {
    // Reset window.umami before each test
    delete (window as any).umami;
    // Flush any leftover events from previous tests
    flushEventQueue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('trackEvent', () => {
    it('should queue event when umami is not available', () => {
      delete (window as any).umami;
      trackEvent('test-event', { key: 'value' });

      // Event should be queued - we verify by calling flush and checking umami.track is called
      const trackMock = vi.fn();
      (window as any).umami = { track: trackMock };

      flushEventQueue();

      expect(trackMock).toHaveBeenCalledWith('test-event', { key: 'value' });
    });

    it('should call umami.track directly when umami is available', () => {
      const trackMock = vi.fn();
      (window as any).umami = { track: trackMock };

      trackEvent('direct-event', { count: 42 });

      expect(trackMock).toHaveBeenCalledWith('direct-event', { count: 42 });
    });

    it('should call umami.track without data when data is omitted', () => {
      const trackMock = vi.fn();
      (window as any).umami = { track: trackMock };

      trackEvent('no-data-event');

      expect(trackMock).toHaveBeenCalledWith('no-data-event', undefined);
    });

    it('should queue multiple events and flush them in order', () => {
      delete (window as any).umami;

      trackEvent('event-1');
      trackEvent('event-2', { page: 'home' });
      trackEvent('event-3', { result: true });

      const trackMock = vi.fn();
      (window as any).umami = { track: trackMock };

      flushEventQueue();

      expect(trackMock).toHaveBeenCalledTimes(3);
      expect(trackMock).toHaveBeenNthCalledWith(1, 'event-1', undefined);
      expect(trackMock).toHaveBeenNthCalledWith(2, 'event-2', { page: 'home' });
      expect(trackMock).toHaveBeenNthCalledWith(3, 'event-3', { result: true });
    });
  });

  describe('flushEventQueue', () => {
    it('should not throw when no events are queued', () => {
      const trackMock = vi.fn();
      (window as any).umami = { track: trackMock };

      expect(() => flushEventQueue()).not.toThrow();
      expect(trackMock).not.toHaveBeenCalled();
    });

    it('should not throw when umami is still not available', () => {
      delete (window as any).umami;
      trackEvent('orphan-event');

      // umami still not available during flush
      expect(() => flushEventQueue()).not.toThrow();
    });

    it('should clear the queue after flushing', () => {
      delete (window as any).umami;
      trackEvent('event-1');

      const trackMock = vi.fn();
      (window as any).umami = { track: trackMock };

      flushEventQueue();
      expect(trackMock).toHaveBeenCalledTimes(1);

      // Second flush should not replay events
      trackMock.mockClear();
      flushEventQueue();
      expect(trackMock).not.toHaveBeenCalled();
    });
  });
});