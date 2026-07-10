/**
 * Analytics helpers
 *
 * Thin wrapper around the Umami `window.umami.track` API.
 *
 * The Umami script is injected dynamically by UmamiScript.tsx. Because
 * dynamically-inserted <script> elements ignore the `defer` attribute, there
 * is a race condition: events fired before the script finishes loading would
 * be silently dropped by a plain `window.umami?.track()` call.
 *
 * Solution: events fired before Umami is ready are buffered in `pendingQueue`.
 * UmamiScript.tsx calls `flushEventQueue()` inside `script.onload`, which
 * replays all queued events immediately once the global is available.
 */

/** Allowed data values for a custom Umami event. */
type EventData = Record<string, string | number | boolean>;

type UmamiWindow = { umami?: { track: (name: string, data?: EventData) => void } };

interface QueuedEvent {
  name: string;
  data?: EventData;
}

const pendingQueue: QueuedEvent[] = [];

function umamiTrack(name: string, data?: EventData): void {
  (window as unknown as UmamiWindow).umami?.track(name, data);
}

/**
 * Flush all events queued before Umami was ready.
 * Call this from UmamiScript.tsx once `script.onload` fires.
 */
export function flushEventQueue(): void {
  let event: QueuedEvent | undefined;
  while ((event = pendingQueue.shift()) !== undefined) {
    umamiTrack(event.name, event.data);
  }
}

/**
 * Track a custom Umami event.
 * If the Umami script has not yet loaded, the event is queued and replayed
 * automatically once `flushEventQueue()` is called.
 *
 * @param eventName - Umami event name (e.g. `'search-submitted'`)
 * @param data      - Optional key/value payload attached to the event
 */
export function trackEvent(eventName: string, data?: EventData): void {
  if (typeof window === 'undefined') return; // SSR guard

  if ((window as unknown as UmamiWindow).umami?.track) {
    umamiTrack(eventName, data);
  } else {
    pendingQueue.push({ name: eventName, data });
  }
}

