import type { NextConfig } from 'next';

/** The browser only calls /api/* on this server, which passes it on. So the session cookie stays ours. */
const API_URL = (process.env.API_URL ?? 'http://127.0.0.1:4021').replace(/\/+$/, '');

const config: NextConfig = {
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  // Live events and answers are streams: they must not be cut after 30 seconds.
  experimental: { proxyTimeout: 16 * 60_000, agentUpgrade: false },
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API_URL}/api/:path*` },
      { source: '/kuruvi', destination: '/kuruvi/index.html' },
      { source: '/favicon.ico', destination: '/icon.svg' },
    ];
  },
  async headers() {
    return [
      {
        source: '/widget.js',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Cache-Control', value: 'public, max-age=300, stale-while-revalidate=86400' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
        ],
      },
      {
        source: '/((?!kuruvi).*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  },
};

export default config;
