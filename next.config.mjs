/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  reactCompiler: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  async redirects() {
    return [
      {
        source: "/dashboard",
        destination: "/dashboard/file-manager",
        permanent: false,
      },
      {
        source: "/dashboard/default",
        destination: "/dashboard/file-manager",
        permanent: false,
      },
      {
        source: "/auth/v1/login",
        destination: "/login",
        permanent: false,
      },
      {
        source: "/auth/v1/register",
        destination: "/login",
        permanent: false,
      },
      {
        source: "/auth/v2/login",
        destination: "/login",
        permanent: false,
      },
      {
        source: "/auth/v2/register",
        destination: "/login",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
