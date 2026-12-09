/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Painel local: sem telemetria, sem imagens remotas.
  poweredByHeader: false,
  output: 'export',
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
