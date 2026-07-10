import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    environment: 'node',
    // Override environment for specific test files that need a DOM environment
    // Use // @vitest-environment happy-dom directive in test files
    // happy-dom is used instead of jsdom to avoid @exodus/bytes compatibility issues
    setupFiles: ['./vitest.setup.ts'],
  },
});