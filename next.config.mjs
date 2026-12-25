/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // next/image is not used, so keep the public /_next/image endpoint closed.
  images: { unoptimized: true },
};

export default nextConfig;
