import type { NextConfig } from 'next';

function buildConnectSrc(): string {
  const parts = new Set<string>(["'self'", 'http://localhost:3001']);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (apiUrl) {
    try {
      parts.add(new URL(apiUrl).origin);
    } catch {
      // Ogiltig URL - låt typecheck/runtime fånga det via appen
    }
  }

  return Array.from(parts).join(' ');
}

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src ${buildConnectSrc()}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

function apiProxyDestination(): string | null {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  return apiUrl ? `${apiUrl}/:path*` : null;
}

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  /**
   * Same-origin proxy så httpOnly-sessionen sätts på frontend-domänen (Safari-säker).
   * Browser anropar /api-proxy/* → Next → Railway/localhost:3001.
   */
  async rewrites() {
    const destination = apiProxyDestination();
    if (!destination) return [];
    return [{ source: '/api-proxy/:path*', destination }];
  },
  async redirects() {
    return [
      { source: '/integritet', destination: '/privacy', permanent: true },
      { source: '/integritet/', destination: '/privacy', permanent: true },
      { source: '/villkor', destination: '/terms', permanent: true },
      { source: '/villkor/', destination: '/terms', permanent: true },
    ];
  },
};

export default nextConfig;
