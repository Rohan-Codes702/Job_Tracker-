const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

beforeAll(connectTestDB, 30000);
afterEach(clearTestDB);
afterAll(closeTestDB);

describe('Auth API (/api/auth)', () => {
  const validUser = {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    password: 'Password123',
  };

  test('registers a new user, hashes password, and returns token without password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({
      name: 'Alice Johnson',
      email: 'alice@example.com',
    });
    expect(res.body.user.password).toBeUndefined();

    // Confirm password is stored hashed in MongoDB
    const dbUser = await User.findOne({ email: 'alice@example.com' }).select('+password');
    expect(dbUser.password).not.toBe(validUser.password);
    expect(dbUser.password.startsWith('$2')).toBe(true);

    // Confirm token has an expiry claim
    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded.exp).toBeGreaterThan(decoded.iat);
  });

  test('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('already exists');
  });

  test('validates registration fields including 8-64 character password rule', async () => {
    const shortRes = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    expect(shortRes.status).toBe(400);
    expect(shortRes.body.errors.map((e) => e.field)).toEqual(
      expect.arrayContaining(['name', 'email', 'password'])
    );

    const longRes = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice2@example.com',
      password: 'a'.repeat(65),
    });

    expect(longRes.status).toBe(400);
    expect(longRes.body.errors.map((e) => e.field)).toContain('password');
  });

  test('logs in with valid credentials and rejects wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'ALICE@EXAMPLE.COM',
      password: validUser.password,
    });

    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeTruthy();
    expect(okRes.body.user.email).toBe('alice@example.com');

    const badRes = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: 'WrongPassword1',
    });

    expect(badRes.status).toBe(401);
    expect(badRes.body.message).toBe('Invalid email or password.');
  });

  test('returns current user on GET /api/auth/me and rejects missing/invalid/expired token', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const token = reg.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(validUser.email);

    const noTokenRes = await request(app).get('/api/auth/me');
    expect(noTokenRes.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-token');
    expect(badTokenRes.status).toBe(401);
    expect(badTokenRes.body.message).toContain('Invalid token');

    const expiredToken = jwt.sign(
      { id: reg.body.user.id },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.message).toContain('expired');
  });

  test('POST /api/auth/logout returns 200 for authenticated user', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${reg.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('Logged out');
  });
});
