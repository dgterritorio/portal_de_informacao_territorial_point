import createMiddleware from 'next-intl/middleware';
import { routing } from './routing';

export default createMiddleware(routing);

export const config = {
  // Match only internationalized pathnames
  // Include paths without locale prefix for default locale (pt)
  matcher: ['/', '/(pt|en)/:path*', '/((?!_next|_vercel|api|.*\\..*).*)'],
};

