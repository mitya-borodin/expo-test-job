import type { NextConfig } from 'next';

const config: NextConfig = {
  async rewrites() {
    const api = process.env.EXPIM_API_URL ?? 'http://127.0.0.1:3001';
    return [{ source: '/api/:path*', destination: `${api}/:path*` }];
  },
};
export default config;
