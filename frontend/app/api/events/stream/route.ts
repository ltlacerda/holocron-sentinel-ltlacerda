import type { NextRequest } from 'next/server';
import http from 'http';
import https from 'https';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const backendUrl = new URL(`${process.env.API_BASE_URL}/api/events/stream`);
  const lastEventId = request.headers.get('Last-Event-ID');

  console.log('[SSE proxy] GET called, backendUrl:', backendUrl.toString());

  const reqHeaders: Record<string, string> = {
    Accept: 'text/event-stream',
    'Cache-Control': 'no-cache',
  };
  if (lastEventId) {
    reqHeaders['Last-Event-ID'] = lastEventId;
  }

  const transport = backendUrl.protocol === 'https:' ? https : http;

  const stream = new ReadableStream({
    start(controller) {
      const req = transport.request(
        {
          hostname: backendUrl.hostname,
          port: backendUrl.port || (backendUrl.protocol === 'https:' ? 443 : 80),
          path: backendUrl.pathname + backendUrl.search,
          method: 'GET',
          headers: reqHeaders,
        },
        (res) => {
          console.log('[SSE proxy] upstream status:', res.statusCode);
          res.on('data', (chunk: Buffer) => {
            console.log('[SSE proxy] chunk received, bytes:', chunk.length);
            controller.enqueue(chunk);
          });
          res.on('end', () => {
            console.log('[SSE proxy] upstream ended');
            controller.close();
          });
          res.on('error', (err) => {
            console.error('[SSE proxy] upstream error:', err.message);
            controller.error(err);
          });
        },
      );

      req.on('error', (err) => {
        console.error('[SSE proxy] request error:', err.message);
        controller.error(err);
      });
      req.end();

      request.signal?.addEventListener('abort', () => {
        console.log('[SSE proxy] client disconnected, destroying upstream');
        req.destroy();
        try { controller.close(); } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
