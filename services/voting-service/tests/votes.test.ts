import request from 'supertest';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app';
import { pool } from '../src/db';
import { config } from '../src/config';

jest.mock('axios');
jest.mock('../src/db', () => ({
  pool: { query: jest.fn() },
  initDb: jest.fn(),
  checkDbHealth: jest.fn().mockResolvedValue(true),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockedQuery = pool.query as jest.Mock;

describe('Voting Service API', () => {
  const app = createApp();
  const pollId = '22222222-2222-4222-8222-222222222222';
  const optionId = '33333333-3333-4333-8333-333333333333';
  const token = jwt.sign(
    { id: '11111111-1111-1111-1111-111111111111', username: 'alice', email: 'a@b.com', role: 'user' },
    config.jwtSecret
  );

  beforeEach(() => {
    mockedQuery.mockReset();
    mockedAxios.get.mockReset();
  });

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('voting-service');
  });

  it('POST /api/votes records a valid vote', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        poll: {
          id: pollId,
          is_active: true,
          expires_at: null,
          options: [{ id: optionId, text: 'Yes' }],
        },
      },
    });
    mockedQuery.mockResolvedValueOnce({
      rows: [{ id: '44444444-4444-4444-4444-444444444444', poll_id: pollId, option_id: optionId }],
    });

    const res = await request(app)
      .post('/api/votes')
      .set('Authorization', `Bearer ${token}`)
      .send({ poll_id: pollId, option_id: optionId });

    expect(res.status).toBe(201);
    expect(res.body.vote.option_id).toBe(optionId);
  });

  it('POST /api/votes returns 409 on duplicate vote', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        poll: {
          id: pollId,
          is_active: true,
          expires_at: null,
          options: [{ id: optionId, text: 'Yes' }],
        },
      },
    });
    mockedQuery.mockRejectedValueOnce({ code: '23505' });

    const res = await request(app)
      .post('/api/votes')
      .set('Authorization', `Bearer ${token}`)
      .send({ poll_id: pollId, option_id: optionId });

    expect(res.status).toBe(409);
  });
});
