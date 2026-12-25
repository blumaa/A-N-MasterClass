import type { NextConfig } from 'next';
import { securityHeaders } from './src/lib/security/csp';
import { siteImagePatterns } from './src/lib/storage/imagePatterns';

const nextConfig: NextConfig = {
  // E2E runs its own dev server beside `pnpm dev`: Next locks one dev server per output dir.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Certificate PDF fonts are read from disk at runtime (src/lib/certificates/certificateFonts.ts).
  outputFileTracingIncludes: {
    '/\\[space\\]/programs/\\[program\\]/certificate': ['./src/lib/certificates/fonts/*.ttf'],
  },
  images: { remotePatterns: siteImagePatterns(process.env.NEXT_PUBLIC_SUPABASE_URL || undefined) },
  // Old addresses (G35). Not permanent: /library may come back as a space's member library.
  async redirects() {
    return [
      { source: '/activity', destination: '/home', permanent: false },
      { source: '/activity/calendar', destination: '/home/calendar', permanent: false },
      { source: '/library', destination: '/#offers', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders({
          dev: process.env.NODE_ENV === 'development',
          dataOrigin: process.env.NEXT_PUBLIC_SUPABASE_URL || undefined,
        }),
      },
    ];
  },
};

export default nextConfig;
