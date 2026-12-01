/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() { return [{ source: '/', destination: '/index.html' }]; },
  async headers() {
    return [
      {
        // CORS для статического фронтенда (index.html на другом порту)
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' }, // для продакшена замените на https://ваш-домен
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PATCH,DELETE,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
    ];
  },
};
module.exports = nextConfig;
