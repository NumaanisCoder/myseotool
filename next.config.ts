import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Allow large file uploads
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  // External packages that should not be bundled
  serverExternalPackages: ['mammoth'],
  // Ignore TypeScript and ESLint errors during build
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
