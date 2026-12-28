import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../cloudflare/turn-worker.js', import.meta.url), 'utf8');
const workerModule = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const worker = workerModule.default;

const env = {
  ALLOWED_ORIGINS: 'https://szpilplac.example',
  TURN_KEY_ID: 'test-key',
  TURN_KEY_API_TOKEN: 'test-token'
};
const request = (path = '/turn-credentials', method = 'GET', origin = 'https://szpilplac.example', ip = '192.0.2.1') =>
  new Request('https://worker.example' + path, { method, headers: { Origin: origin, 'CF-Connecting-IP': ip } });

test('odrzuca niedozwolone pochodzenie przez CORS', async () => {
  const response = await worker.fetch(request('/turn-credentials', 'GET', 'https://evil.example'), env);
  assert.equal(response.status, 403);
});

test('obsługuje zapytanie wstępne OPTIONS bez wywołania dostawcy', async () => {
  const response = await worker.fetch(request('/turn-credentials', 'OPTIONS'), env);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://szpilplac.example');
});

test('zezwala na Pages origin w domyślnej allowliście CORS', async () => {
  const origin = 'https://szpilplac-gry.pages.dev';
  const response = await worker.fetch(request('/turn-credentials', 'OPTIONS', origin), {
    TURN_KEY_ID: 'test-key',
    TURN_KEY_API_TOKEN: 'test-token'
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
});

test('odrzuca nieobsługiwaną ścieżkę i metodę', async () => {
  assert.equal((await worker.fetch(request('/other'), env)).status, 404);
  assert.equal((await worker.fetch(request('/turn-credentials', 'POST'), env)).status, 404);
});

test('zwraca 503, gdy brakuje sekretów TURN', async () => {
  const response = await worker.fetch(request(), { ALLOWED_ORIGINS: env.ALLOWED_ORIGINS });
  assert.equal(response.status, 503);
});

test('przekazuje żądanie do dostawcy i zwraca serwery ICE', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let called = false;
  globalThis.fetch = async (url, options) => {
    called = true;
    assert.match(String(url), /test-key/);
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    assert.deepEqual(JSON.parse(options.body), { ttl: 3600 });
    return Response.json({ iceServers: [{ urls: ['turn:test.example'] }] });
  };
  const response = await worker.fetch(request('/turn-credentials', 'GET', env.ALLOWED_ORIGINS, '198.51.100.10'), env);
  assert.equal(response.status, 200);
  assert.equal(called, true);
  assert.equal((await response.json()).iceServers[0].urls[0], 'turn:test.example');
});

test('ukrywa błąd dostawcy i zwraca 502', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => new Response('sensitive provider detail', { status: 500 });
  const response = await worker.fetch(request('/turn-credentials', 'GET', env.ALLOWED_ORIGINS, '198.51.100.11'), env);
  assert.equal(response.status, 502);
  assert.equal(await response.text(), 'Could not generate TURN credentials');
});

test('ogranicza liczbę żądań z jednego adresu IP do 12 na minutę', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => Response.json({ iceServers: [{ urls: ['turn:test.example'] }] });
  const ip = '203.0.113.77';
  const responses = [];
  for (let i = 0; i < 13; i++) {
    responses.push(await worker.fetch(request('/turn-credentials', 'GET', env.ALLOWED_ORIGINS, ip), env));
  }
  assert.equal(responses.slice(0, 12).every(r => r.status === 200), true);
  assert.equal(responses[12].status, 429);
});
