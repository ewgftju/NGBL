import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/academy", destination: "/combinations", permanent: true },
    ];
  },
};
export default config;
