/** @type {import('next').NextConfig} */
const nextConfig = {
  // @boxbrain/core is an ESM workspace package compiled to dist/.
  transpilePackages: ["@boxbrain/core"],
};

export default nextConfig;
