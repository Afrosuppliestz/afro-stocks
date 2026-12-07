/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    // Captured once, at build time, so the footer can show exactly when
    // this deployment was built - not the current request time.
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
  },
};

export default nextConfig;
