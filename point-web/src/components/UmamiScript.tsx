import { useEffect } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import { flushEventQueue } from '@/lib/analytics';

/**
 * Injects the Umami analytics tracking script at runtime.
 * Reads the Umami URL and website ID from config.json so the same
 * Docker image can be re-pointed to a different Umami instance per environment.
 */
export function UmamiScript() {
  useEffect(() => {
    loadRuntimeConfig().then((cfg) => {
      const { umamiUrl, websiteId } = cfg.analytics ?? {};
      if (!umamiUrl || !websiteId) return;

      // Avoid duplicate injection on hot-reload
      if (document.querySelector(`script[data-website-id="${websiteId}"]`)) return;

      const script = document.createElement('script');
      script.src = `${umamiUrl}/script.js`;
      script.setAttribute('data-website-id', websiteId);
      // Flush any events that were queued before the script finished loading
      script.onload = () => flushEventQueue();
      script.onerror = () =>
        console.error(
          `[Analytics] Failed to load Umami script from ${umamiUrl}/script.js. ` +
          'Custom events will not be tracked. Check the UMAMI_URL configuration and network connectivity.',
        );
      document.head.appendChild(script);
    });
  }, []);

  return null;
}

