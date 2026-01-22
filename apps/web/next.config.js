/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@ledger/shared", "@ledger/db"]
};

module.exports = nextConfig;
