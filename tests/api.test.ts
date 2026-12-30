import { describe, expect, it } from 'vitest';
import http from 'node:http';
import { createApp } from '../server/src/app.js';

process.env.JWT_SECRET = 'test-secret-for-vitest';

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe('EcoPulse API Integration', () => {
  it('returns all 17 official SDGs from GET /api/sdgs', async () => {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/sdgs`);
      expect(res.status).toBe(200);
      const data = (await res.json()) as Array<{ number: number; title: string }>;
      expect(data).toHaveLength(17);
      expect(data[12].title).toBe('Climate Action');
    });
  });

  it('returns published environmental factors from GET /api/factors', async () => {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/factors`);
      expect(res.status).toBe(200);
      const data = (await res.json()) as Array<{ key: string }>;
      expect(data.length).toBeGreaterThan(5);
    });
  });

  it('rejects unauthenticated requests to protected routes', async () => {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/activities`);
      expect(res.status).toBe(401);
    });
  });

  it('validates registration payload on POST /api/auth/register', async () => {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email', password: 'short', name: '' }),
      });
      expect(res.status).toBe(400);
    });
  });
});
