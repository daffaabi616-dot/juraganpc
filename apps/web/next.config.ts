import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@juraganpc/catalog'],
  images: { unoptimized: true },
  async rewrites() {
    return [
      {
        source: '/svc/:path*',
        destination: `${process.env.API_URL ?? 'http://127.0.0.1:4000'}/:path*`,
      },
    ];
  },
};

export default nextConfig;
