const request = require('supertest');
const app = require('../src/app');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

beforeAll(connectTestDB, 30000);
afterEach(clearTestDB);
afterAll(closeTestDB);

async function registerUser(name, email, password = 'Password123') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
  });
  return { token: res.body.token, user: res.body.user };
}

describe('Applications API (/api/applications)', () => {
  test('requires authentication for all application endpoints', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);

    const statsRes = await request(app).get('/api/applications/stats');
    expect(statsRes.status).toBe(401);
  });

  test('creates, lists, retrieves, updates, and deletes an application without date shift', async () => {
    const { token } = await registerUser('Alice', 'alice@example.com');

    // Create
    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Acme Corp',
        role: 'Backend Developer',
        status: 'Applied',
        dateApplied: '2026-03-15',
        followUpDate: '2026-03-22',
        notes: 'Referred by friend',
      });

    expect(createRes.status).toBe(201);
    const created = createRes.body.application;
    expect(created.company).toBe('Acme Corp');
    expect(created.dateApplied).toBe('2026-03-15');
    expect(created.followUpDate).toBe('2026-03-22');

    // Read one
    const getOneRes = await request(app)
      .get(`/api/applications/${created.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getOneRes.status).toBe(200);
    expect(getOneRes.body.application.role).toBe('Backend Developer');

    // Update
    const updateRes = await request(app)
      .put(`/api/applications/${created.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'Interview',
        followUpDate: null,
        notes: 'Phone screen scheduled',
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.application.status).toBe('Interview');
    expect(updateRes.body.application.followUpDate).toBeNull();
    expect(updateRes.body.application.dateApplied).toBe('2026-03-15');

    // Delete
    const deleteRes = await request(app)
      .delete(`/api/applications/${created.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleteRes.status).toBe(200);

    // Confirm deleted
    const afterDelete = await request(app)
      .get(`/api/applications/${created.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(afterDelete.status).toBe(404);
  });

  test('ignores spoofed user field on create and update', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');

    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        user: bob.user.id,
        company: 'Northwind',
        role: 'Full Stack Engineer',
        dateApplied: '2026-04-01',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.application.user).toBe(alice.user.id);

    const updateRes = await request(app)
      .put(`/api/applications/${createRes.body.application.id}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        user: bob.user.id,
        status: 'Offer',
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.application.user).toBe(alice.user.id);
    expect(updateRes.body.application.status).toBe('Offer');
  });

  test('returns 404 (not 403) when a user accesses, edits, or deletes another user application', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');

    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({
        company: 'Secret Co',
        role: 'Software Engineer',
        dateApplied: '2026-04-10',
      });

    const id = createRes.body.application.id;

    // Bob cannot read Alice's application
    const readRes = await request(app)
      .get(`/api/applications/${id}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(readRes.status).toBe(404);

    // Bob cannot update Alice's application
    const updateRes = await request(app)
      .put(`/api/applications/${id}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ status: 'Rejected' });
    expect(updateRes.status).toBe(404);

    // Bob cannot delete Alice's application
    const deleteRes = await request(app)
      .delete(`/api/applications/${id}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(deleteRes.status).toBe(404);

    // Bob's list does not include Alice's application
    const listRes = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.applications).toHaveLength(0);
  });

  test('validates fields on create, update, query params, and ID format', async () => {
    const { token } = await registerUser('Alice', 'alice@example.com');

    const badCreate = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: '',
        role: '',
        status: 'Ghosting',
        dateApplied: '2026-02-31',
      });

    expect(badCreate.status).toBe(400);
    expect(badCreate.body.errors.map((e) => e.field)).toEqual(
      expect.arrayContaining(['company', 'role', 'status', 'dateApplied'])
    );

    const badId = await request(app)
      .get('/api/applications/not-an-objectid')
      .set('Authorization', `Bearer ${token}`);
    expect(badId.status).toBe(400);

    const badQuery = await request(app)
      .get('/api/applications?status=Invalid&sort=weird')
      .set('Authorization', `Bearer ${token}`);
    expect(badQuery.status).toBe(400);

    // Valid record followed by invalid update
    const ok = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Acme',
        role: 'QA',
        dateApplied: '2026-05-01',
      });

    const badUpdate = await request(app)
      .put(`/api/applications/${ok.body.application.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'UnknownStatus' });
    expect(badUpdate.status).toBe(400);
  });

  test('escapes special regex characters in search and filters by status', async () => {
    const { token } = await registerUser('Alice', 'alice@example.com');

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'C++ Labs (HQ)',
        role: 'Systems Engineer',
        status: 'Interview',
        dateApplied: '2026-05-01',
      });

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Beta Inc',
        role: 'Frontend Dev',
        status: 'Applied',
        dateApplied: '2026-05-02',
      });

    // Regex metacharacters like ++ and ( ) must not crash or match everything
    const specialSearch = await request(app)
      .get('/api/applications')
      .query({ search: 'C++ Labs (HQ)' })
      .set('Authorization', `Bearer ${token}`);
    expect(specialSearch.status).toBe(200);
    expect(specialSearch.body.applications).toHaveLength(1);
    expect(specialSearch.body.applications[0].company).toBe('C++ Labs (HQ)');

    const filterRes = await request(app)
      .get('/api/applications')
      .query({ status: 'Applied' })
      .set('Authorization', `Bearer ${token}`);
    expect(filterRes.status).toBe(200);
    expect(filterRes.body.applications).toHaveLength(1);
    expect(filterRes.body.applications[0].company).toBe('Beta Inc');
  });

  test('sorts by follow-up date with applications missing follow-up date placed last', async () => {
    const { token } = await registerUser('Alice', 'alice@example.com');

    const records = [
      { company: 'No FollowUp', role: 'Dev', dateApplied: '2026-05-01', followUpDate: null },
      { company: 'Late FollowUp', role: 'Dev', dateApplied: '2026-05-02', followUpDate: '2026-06-15' },
      { company: 'Early FollowUp', role: 'Dev', dateApplied: '2026-05-03', followUpDate: '2026-05-20' },
    ];

    for (const r of records) {
      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${token}`)
        .send(r);
    }

    const ascRes = await request(app)
      .get('/api/applications?sort=followUpDate_asc')
      .set('Authorization', `Bearer ${token}`);
    expect(ascRes.body.applications.map((a) => a.company)).toEqual([
      'Early FollowUp',
      'Late FollowUp',
      'No FollowUp',
    ]);

    const descRes = await request(app)
      .get('/api/applications?sort=followUpDate_desc')
      .set('Authorization', `Bearer ${token}`);
    expect(descRes.body.applications.map((a) => a.company)).toEqual([
      'Late FollowUp',
      'Early FollowUp',
      'No FollowUp',
    ]);
  });

  test('returns per-user status counts on GET /api/applications/stats', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');

    const aliceApps = [
      { company: 'A1', role: 'Dev', status: 'Applied', dateApplied: '2026-05-01' },
      { company: 'A2', role: 'Dev', status: 'Applied', dateApplied: '2026-05-02' },
      { company: 'A3', role: 'Dev', status: 'Interview', dateApplied: '2026-05-03' },
      { company: 'A4', role: 'Dev', status: 'Offer', dateApplied: '2026-05-04' },
    ];
    for (const a of aliceApps) {
      await request(app)
        .post('/api/applications')
        .set('Authorization', `Bearer ${alice.token}`)
        .send(a);
    }

    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ company: 'B1', role: 'Dev', status: 'Rejected', dateApplied: '2026-05-01' });

    const aliceStats = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(aliceStats.status).toBe(200);
    expect(aliceStats.body).toEqual({
      Applied: 2,
      Interview: 1,
      Offer: 1,
      Rejected: 0,
      total: 4,
    });

    const bobStats = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobStats.status).toBe(200);
    expect(bobStats.body).toEqual({
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 1,
      total: 1,
    });
  });
});
