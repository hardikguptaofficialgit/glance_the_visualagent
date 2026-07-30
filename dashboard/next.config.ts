import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    '@visual-agent/design-tokens',
    '@visual-agent/event-schema',
    '@visual-agent/protocol',
  ],
};

export default nextConfig;
