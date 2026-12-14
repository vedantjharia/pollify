import request from 'supertest';
import axios from 'axios';
import { createApp } from '../src/app';

jest.mock('axios');
jest.mock('../src/db', () => ({
  pool: { query: jest.fn() },
  initDb: jest.fn(),
  checkDbHealth: jest.fn().mockResolvedValue(true),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('Results Service API', () => {
  const app = createApp();
  const pollId = '22222222-2222-2222-2222-222222222222';

  beforeEach(() => {
    mockedAxios.get.mockReset();
  });

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('results-service');
  });

  it('GET /api/results/:pollId aggregates votes and percentages', async () => {
    mockedAxios.get
      .mockResolvedValueOnce({
        data: {
          poll: {
            id: pollId,
            title: 'Favorite Language?',
            is_active: true,
            expires_at: null,
            options: [
              { id: 'opt1', text: 'TypeScript' },
              { id: 'opt2', text: 'Go' },
            ],
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          poll_id: pollId,
          total_votes: 4,
          tallies: [
            { option_id: 'opt1', votes: 3 },
            { option_id: 'opt2', votes: 1 },
          ],
        },
      });

    const res = await request(app).get(`/api/results/${pollId}`);
    expect(res.status).toBe(200);
    expect(res.body.total_votes).toBe(4);
    expect(res.body.results[0].percentage).toBe(75);
    expect(res.body.results[1].percentage).toBe(25);
  });
});
