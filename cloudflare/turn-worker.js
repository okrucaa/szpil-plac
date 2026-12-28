const DEFAULT_ORIGINS = [
  'https://szpilplac.pl',
  'https://www.szpilplac.pl',
  'https://szpilplac-gry.pages.dev',
  'https://szpil-plac-myszka-miki.ciasto44-917.workers.dev'
];
const counts = new Map();

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || DEFAULT_ORIGINS.join(','))
      .split(',').map(value => value.trim()).filter(Boolean);
    const allowedOrigin = allowed.includes(origin) ? origin : '';
    const cors = {
      ...(allowedOrigin ? { 'Access-Control-Allow-Origin': allowedOrigin } : {}),
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': 'no-store',
      'Vary': 'Origin'
    };
    if (origin && !allowedOrigin) return new Response('Forbidden', { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (url.pathname !== '/turn-credentials' || request.method !== 'GET') return new Response('Not found', { status: 404, headers: cors });
    if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return new Response('TURN is not configured', { status: 503, headers: cors });

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const bucket = Math.floor(Date.now() / 60000);
    const key = ip + ':' + bucket;
    if ((counts.get(key) || 0) >= 12) return new Response('Rate limit exceeded', { status: 429, headers: cors });
    counts.set(key, (counts.get(key) || 0) + 1);
    for (const [savedKey] of counts) if (!savedKey.endsWith(':' + bucket)) counts.delete(savedKey);

    try {
      const upstream = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + encodeURIComponent(env.TURN_KEY_ID) + '/credentials/generate-ice-servers', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + env.TURN_KEY_API_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttl: 3600 }),
        signal: AbortSignal.timeout(8000)
      });
      if (!upstream.ok) {
        // Do not expose upstream response bodies or account details to callers.
        return new Response('Could not generate TURN credentials', { status: 502, headers: cors });
      }
      const payload = await upstream.json();
      if (!payload || !Array.isArray(payload.iceServers) || payload.iceServers.length === 0) {
        return new Response('Invalid TURN provider response', { status: 502, headers: cors });
      }
      return Response.json(payload, { headers: cors });
    } catch (error) {
      // Network failures and timeouts must not produce an unhandled Worker exception.
      return new Response('TURN provider temporarily unavailable', { status: 502, headers: cors });
    }
  }
};