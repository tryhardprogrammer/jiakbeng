/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow large image uploads to the server action / route handler
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
  },
};

module.exports = nextConfig;
