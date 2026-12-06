import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    '/api/identify': ['./public/pets/roster/**/*'],
  },
};

export default nextConfig;
