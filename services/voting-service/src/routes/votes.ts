import { Router, Response } from 'express';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { config } from '../config';
import { pool } from '../db';
import { logger } from '../logger';
import { AuthenticatedRequest, authenticate } from '../middleware/auth';

const router = Router();

const voteSchema = z.object({
  poll_id: z.string().uuid(),
  option_id: z.string().uuid(),
});

interface PollOption {
  id: string;
  text: string;
}

interface PollResponse {
  poll: {
    id: string;
    is_active: boolean;
    expires_at: string | null;
    options: PollOption[];
  };
}

router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = voteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid poll_id and option_id UUIDs are required' });
    return;
  }

  const { poll_id, option_id } = parsed.data;
  const userId = req.user!.id;

  try {
    // Validate poll status and option via Poll Service
    let pollData: PollResponse['poll'];
    try {
      const pollRes = await axios.get<PollResponse>(`${config.pollServiceUrl}/api/polls/${poll_id}`, {
        timeout: 4000,
        headers: { 'X-Correlation-ID': req.correlationId || '' },
      });
      pollData = pollRes.data.poll;
    } catch {
      res.status(404).json({ error: 'Poll not found or Poll Service unavailable' });
      return;
    }

    if (!pollData.is_active) {
      res.status(400).json({ error: 'This poll is closed' });
      return;
    }
    if (pollData.expires_at && new Date(pollData.expires_at) < new Date()) {
      res.status(400).json({ error: 'This poll has expired' });
      return;
    }

    const optionExists = pollData.options.some((opt) => opt.id === option_id);
    if (!optionExists) {
      res.status(400).json({ error: 'Invalid option_id for this poll' });
      return;
    }

    const voteId = uuidv4();
    const inserted = await pool.query(
      `INSERT INTO votes (id, poll_id, option_id, user_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, poll_id, option_id, user_id, created_at`,
      [voteId, poll_id, option_id, userId]
    );

    logger.info('Vote recorded', { pollId: poll_id, userId, correlationId: req.correlationId });
    res.status(201).json({ vote: inserted.rows[0] });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === '23505') {
      res.status(409).json({ error: 'You have already voted on this poll' });
      return;
    }
    logger.error('Vote submission error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/status/:pollId', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT option_id FROM votes WHERE poll_id = $1 AND user_id = $2',
      [req.params.pollId, req.user!.id]
    );
    if (result.rows[0]) {
      res.json({ hasVoted: true, optionId: result.rows[0].option_id });
      return;
    }
    res.json({ hasVoted: false });
  } catch (err) {
    logger.error('Vote status check error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/tallies/:pollId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT option_id, COUNT(*)::int AS votes
       FROM votes
       WHERE poll_id = $1
       GROUP BY option_id`,
      [req.params.pollId]
    );
    const totalVotes = result.rows.reduce((sum, r) => sum + Number(r.votes), 0);
    res.json({
      poll_id: req.params.pollId,
      total_votes: totalVotes,
      tallies: result.rows,
    });
  } catch (err) {
    logger.error('Vote tallies error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
