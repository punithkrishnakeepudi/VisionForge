/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ["gsap"],
  // Forcing the root might help with the workspace warning
  experimental: {
    turbo: {
      root: "../../",
    },
  },
};

export default nextConfig;
