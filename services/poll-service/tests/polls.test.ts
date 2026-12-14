import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app';
import { pool } from '../src/db';
import { config } from '../src/config';

jest.mock('../src/db', () => ({
  pool: { query: jest.fn() },
  initDb: jest.fn(),
  checkDbHealth: jest.fn().mockResolvedValue(true),
}));

const mockedQuery = pool.query as jest.Mock;

describe('Poll Service API', () => {
  const app = createApp();
  const token = jwt.sign(
    { id: '11111111-1111-1111-1111-111111111111', username: 'alice', email: 'a@b.com', role: 'user' },
    config.jwtSecret
  );

  beforeEach(() => {
    mockedQuery.mockReset();
  });

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('poll-service');
  });

  it('POST /api/polls creates a poll when authenticated', async () => {
    mockedQuery.mockResolvedValueOnce({
      rows: [
        {
          id: '22222222-2222-2222-2222-222222222222',
          title: 'Best CI tool?',
          options: [
            { id: 'opt1', text: 'GitHub Actions' },
            { id: 'opt2', text: 'GitLab CI' },
          ],
          is_active: true,
        },
      ],
    });

    const res = await request(app)
      .post('/api/polls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Best CI tool?',
        options: ['GitHub Actions', 'GitLab CI'],
      });

    expect(res.status).toBe(201);
    expect(res.body.poll.title).toBe('Best CI tool?');
  });

  it('POST /api/polls rejects unauthenticated requests', async () => {
    const res = await request(app)
      .post('/api/polls')
      .send({ title: 'Test?', options: ['A', 'B'] });
    expect(res.status).toBe(401);
  });
});
