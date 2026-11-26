const request = require('supertest');
const app = require('../app');
const { closePool } = require('../config/db');

describe('Milestone 2 — Health & Root Endpoints', () => {
  afterAll(async () => {
    await closePool();
  });

  describe('GET /', () => {
    it('should return 200 with root discovery payload', async () => {
      const res = await request(app).get('/');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body.data).toHaveProperty('service', 'EcoRevive REST API');
      expect(res.body.data).toHaveProperty('status', 'operational');
      expect(res.body.data).toHaveProperty('endpoints');
      expect(res.body.data.endpoints.health).toBe('/api/health');
    });
  });

  describe('GET /api/health', () => {
    it('should return 200 with operational health status and standard envelope', async () => {
      const res = await request(app).get('/api/health');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body.data).toHaveProperty('status', 'operational');
      expect(res.body.data).toHaveProperty('service', 'ecorevive-backend');
      expect(res.body.data).toHaveProperty('version', '1.0.0');
      expect(res.body.data).toHaveProperty('timestamp');
      expect(res.body.data).toHaveProperty('uptime');
      expect(res.body.data).toHaveProperty('database', 'connected');
    });
  });

  describe('GET /api/v1/health', () => {
    it('should return 200 with operational health status under /api/v1 namespace', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body.data).toHaveProperty('status', 'operational');
      expect(res.body.data).toHaveProperty('service', 'ecorevive-backend');
      expect(res.body.data).toHaveProperty('database', 'connected');
    });
  });

  it('keeps liveness reachable and reports degraded when PostgreSQL is disconnected', async () => {
    let appWithoutDb;
    jest.isolateModules(() => {
      const db = require('../config/db');
      jest.spyOn(db, 'testConnection').mockResolvedValue({ connected: false });
      appWithoutDb = require('../app');
    });

    for (const route of ['/api/health', '/api/v1/health']) {
      const res = await request(appWithoutDb).get(route);
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ status: 'degraded', database: 'disconnected' });
    }
  });
});
