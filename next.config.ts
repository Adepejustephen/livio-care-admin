import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Development only: keep compiled pages in memory instead of dropping them after a minute
  onDemandEntries: {
    maxInactiveAge: 60 * 60 * 1000,
    pagesBufferLength: 20,
  },
  // Agency sign-up belongs to the agency portal. Platform members join by invite.
  async redirects() {
    return ["/signup", "/verify"].map((source) => ({
      source,
      destination: "/login",
      permanent: false,
    }));
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatar.iran.liara.run',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'liviocare.s3.amazonaws.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
