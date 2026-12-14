import request from 'supertest';
import { createApp } from '../src/app';
import { pool } from '../src/db';

jest.mock('../src/db', () => ({
  pool: { query: jest.fn() },
  initDb: jest.fn(),
  checkDbHealth: jest.fn().mockResolvedValue(true),
}));

const mockedQuery = pool.query as jest.Mock;

describe('User Service API', () => {
  const app = createApp();

  beforeEach(() => {
    mockedQuery.mockReset();
  });

  it('GET /health returns ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('user-service');
  });

  it('POST /api/users/register validates payload and registers user', async () => {
    mockedQuery
      .mockResolvedValueOnce({ rows: [] }) // existing check
      .mockResolvedValueOnce({ rows: [{ count: 0 }] }) // count check
      .mockResolvedValueOnce({
        rows: [
          {
            id: '11111111-1111-1111-1111-111111111111',
            username: 'alice',
            email: 'alice@example.com',
            role: 'admin',
            created_at: new Date().toISOString(),
          },
        ],
      });

    const res = await request(app).post('/api/users/register').send({
      username: 'alice',
      email: 'alice@example.com',
      password: 'password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.username).toBe('alice');
  });

  it('POST /api/users/register rejects short password', async () => {
    const res = await request(app).post('/api/users/register').send({
      username: 'bob',
      email: 'bob@example.com',
      password: '123',
    });
    expect(res.status).toBe(400);
  });

  it('GET /api/users/me requires authentication', async () => {
    const res = await request(app).get('/api/users/me');
    expect(res.status).toBe(401);
  });
});
