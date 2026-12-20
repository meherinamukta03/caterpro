import type { NextConfig } from 'next';

import { IMGBB_IMAGE_HOSTNAMES } from './src/constants/images';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: IMGBB_IMAGE_HOSTNAMES.map((hostname) => ({
      protocol: 'https',
      hostname,
      pathname: '/**',
    })),
  },
};

export default nextConfig;
