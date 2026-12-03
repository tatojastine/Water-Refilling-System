import request from 'supertest';
import { expect, test, vi } from 'vitest';
import { createApp } from '../app.mjs';

test('public Swagger documentation and assets load without storage or authentication', async () => {
  const unavailable = vi.fn(() => { throw new Error('Documentation must not access storage'); });
  const app = createApp({ store: { read: unavailable, change: unavailable }, serveFrontend: false });
  for (const url of ['/api/docs', '/api/docs/', '/api-docs']) {
    const response = await request(app).get(url);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('AquaRefresh API | Swagger');
    expect(response.headers['content-security-policy']).toContain("script-src 'self'");
  }
  const spec = await request(app).get('/api/openapi.json');
  expect(spec.status).toBe(200);
  expect(spec.body.openapi).toBe('3.0.3');
  expect(Object.keys(spec.body.paths)).toHaveLength(10);
  expect(spec.body.paths['/api/session'].post.requestBody.content['application/json'].schema.$ref).toContain('Login');
  for (const url of ['/api/docs/swagger-ui.css', '/api/docs/swagger-ui-bundle.js', '/api/docs/init.js']) {
    expect((await request(app).get(url).buffer(true)).status).toBe(200);
  }
  const head = await request(app).head('/api/docs');
  expect(head.status).toBe(200);
  expect(head.text).toBeUndefined();

  expect(unavailable).not.toHaveBeenCalled();
}, 15000);

