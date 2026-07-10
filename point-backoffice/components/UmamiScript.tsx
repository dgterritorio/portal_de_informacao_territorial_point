'use client';

import { useEffect } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';

/**
 * Injects the Umami analytics tracking script at runtime.
 * Reads the Umami URL and website ID from config.json so the same
 * Docker image can be re-pointed to a different Umami instance per environment.
 */
export function UmamiScript() {
  useEffect(() => {
    loadRuntimeConfig().then((cfg) => {
      const { umamiUrl, websiteId } = cfg.analytics ?? {};
      if (!umamiUrl || !websiteId || websiteId === '6cbb1263-f817-4b0b-a6f0-4544a10db6e8') return;

      // Avoid duplicate injection on hot-reload
      if (document.querySelector(`script[data-website-id="${websiteId}"]`)) return;

      const script = document.createElement('script');
      script.src = `${umamiUrl}/script.js`;
      script.defer = true;
      script.setAttribute('data-website-id', websiteId);
      document.head.appendChild(script);
    });
  }, []);

  return null;
}

