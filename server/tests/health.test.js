const request = require('supertest');
const app = require('../src/app');

describe('Server setup', () => {
  test('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: 'ok',
      message: 'Job Tracker API is running',
    });
  });

  test('unknown route returns 404 JSON from central error handler', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.message).toContain('Route not found');
  });

  test('malformed JSON body returns 400 JSON from central error handler', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{bad json');

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid JSON payload.');
  });
});
