/**
 * FEMS - Integration tests for auth-service (requires service on port 3001).
 */
const { describe, it, before } = require('node:test');
const assert = require('node:assert');

const BASE = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';

describe('Auth Service', () => {
  before(async () => {
    try {
      const res = await fetch(`${BASE}/health`);
      if (!res.ok) throw new Error('not running');
    } catch {
      console.warn('Auth service not running — skip integration tests or run npm run start:auth');
    }
  });

  it('health returns ok', async () => {
    const res = await fetch(`${BASE}/health`);
    if (res.status === 0) return;
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.service, 'auth-service');
  });
});
