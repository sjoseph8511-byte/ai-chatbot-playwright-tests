// API-level tests: hit the chat endpoint directly, without a browser.
// Faster than UI tests and good for contract, validation, and speed checks.
const { test, expect } = require('@playwright/test');

test.describe('Chat API', () => {
  test('returns a JSON reply for a valid question', async ({ request }) => {
    const res = await request.post('/api/chat', { data: { message: 'How much is shipping?' } });
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');

    const body = await res.json();
    expect(body).toEqual({ reply: expect.any(String) });
    expect(body.reply.length).toBeGreaterThan(0);
  });

  test('rejects an empty message', async ({ request }) => {
    const res = await request.post('/api/chat', { data: { message: '   ' } });
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toBeTruthy();
  });

  test('rejects a missing message field', async ({ request }) => {
    const res = await request.post('/api/chat', { data: {} });
    expect(res.status()).toBe(400);
  });

  test('rejects malformed JSON', async ({ request }) => {
    const res = await request.post('/api/chat', {
      headers: { 'Content-Type': 'application/json' },
      data: '{not valid json',
    });
    expect(res.status()).toBe(400);
  });

  test('rejects messages over the length limit', async ({ request }) => {
    const res = await request.post('/api/chat', { data: { message: 'a'.repeat(1001) } });
    expect(res.status()).toBe(413);
  });

  test('responds within 2 seconds', async ({ request }) => {
    const start = Date.now();
    const res = await request.post('/api/chat', { data: { message: 'How long does delivery take?' } });
    const elapsed = Date.now() - start;
    expect(res.ok()).toBe(true);
    expect(elapsed, `Response took ${elapsed} ms`).toBeLessThan(2000);
  });

  test('health check reports the bot is up', async ({ request }) => {
    const res = await request.get('/health');
    expect(res.ok()).toBe(true);
    expect((await res.json()).status).toBe('ok');
  });
});
