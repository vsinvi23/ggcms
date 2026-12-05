// Static export so the site can be hosted on GitHub Pages (or any static host).
// NEXT_PUBLIC_BASE_PATH is "" locally and "/<repo-name>" on GitHub Pages project sites.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
};
export default nextConfig;
