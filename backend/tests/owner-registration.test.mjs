import request from 'supertest';
import { expect, test } from 'vitest';
import { createApp } from '../app.mjs';
import { seed } from '../domain.mjs';

test('hosted owner setup requires its private key and allows only one owner', async () => {
  let state = seed();
  const store = {
    read: async () => structuredClone(state),
    change: async (apply) => {
      const next = structuredClone(state);
      const result = apply(next);
      state = next;
      return { state, result };
    },
  };
  const key = 'test-only-owner-setup-key-32-characters';
  const app = createApp({ store, localOnly: false, ownerSetupKey: key });
  const payload = { role: 'admin', name: 'Station Owner', email: 'owner@example.invalid', password: 'test-password-123' };
  expect((await request(app).get('/api/session')).body.ownerRegistrationOpen).toBe(true);
  expect((await request(app).post('/api/register').send(payload)).status).toBe(403);
  expect((await request(app).post('/api/register').send({ ...payload, setupKey: 'wrong' })).status).toBe(403);
  expect(state.accounts).toHaveLength(0);
  expect((await request(app).post('/api/register').send({ ...payload, setupKey: key })).status).toBe(201);
  expect((await request(app).get('/api/session')).body.ownerRegistrationOpen).toBe(false);
  expect((await request(app).post('/api/register').send({ ...payload, email: 'second@example.invalid', setupKey: key })).status).toBe(409);
  expect(state.accounts).toHaveLength(1);
});

test('hosted owner setup remains disabled without a configured key', async () => {
  const app = createApp({ localOnly: false, store: { read: async () => seed() } });
  expect((await request(app).get('/api/session')).body.ownerRegistrationOpen).toBe(false);
  expect((await request(app).post('/api/register').send({ role: 'admin' })).status).toBe(403);
});
