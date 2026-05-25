import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  // Permite HMR a partir do IP da rede local (acesso via Docker ou outra máquina)
  allowedDevOrigins: ['0.0.0.0', '192.168.0.0/16', '10.0.0.0/8', '172.16.0.0/12'],
  async rewrites() {
    return {
      // beforeFiles: intercept /api/* antes do roteamento do App Router,
      // evitando que Next.js retorne 404 antes do proxy ser aplicado.
      beforeFiles: [
        {
          // Requisições SSE (Accept: text/event-stream) não passam pelo rewrite —
          // o route handler em app/api/events/stream/route.ts mantém a conexão de
          // longa duração corretamente. O proxy do beforeFiles fecha a conexão
          // ao receber o primeiro chunk de dados.
          source: '/api/:path*',
          missing: [{ type: 'header', key: 'accept', value: 'text/event-stream' }],
          destination: `${process.env.API_BASE_URL}/api/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
