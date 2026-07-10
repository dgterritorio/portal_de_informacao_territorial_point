// Note: point-web uses Pages Router, not App Router
// The withNextIntl plugin is for App Router only
// For Pages Router, we use the native Next.js i18n configuration below

//* @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  output: 'standalone',
  i18n: {
    locales: ['pt', 'en'],
    defaultLocale: 'pt',
    localeDetection: false,
  },
  async redirects() {
    return [
      // Legacy system page redirects → new dynamic /sistemas/[slug] routes
      {
        source: '/snig',
        destination: '/sistemas/snig',
        permanent: true,
      },
      {
        source: '/snic',
        destination: '/sistemas/snic',
        permanent: true,
      },
      {
        source: '/snit',
        destination: '/sistemas/snit',
        permanent: true,
      },
      {
        source: '/smos',
        destination: '/sistemas/smos',
        permanent: true,
      },
      {
        source: '/bdnc',
        destination: '/sistemas/bdnc',
        permanent: true,
      },
      {
        source: '/bndc',
        destination: '/sistemas/bdnc',
        permanent: true,
      },
      {
        source: '/intergeopt',
        destination: '/sistemas/intergeopt',
        permanent: true,
      },
      {
        source: '/intelligt',
        destination: '/sistemas/intelligt',
        permanent: true,
      },
    ];
  },
}

module.exports = nextConfig

