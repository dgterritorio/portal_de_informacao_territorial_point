import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Base path for serving the app under /backoffice when behind nginx reverse proxy
  // This is controlled by NEXT_PUBLIC_BASE_PATH environment variable
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  // Asset prefix should match basePath for proper static file serving
  assetPrefix: process.env.NEXT_PUBLIC_BASE_PATH || '',
};

export default withNextIntl(nextConfig);
