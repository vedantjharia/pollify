import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { pool } from '../db';
import { logger } from '../logger';
import { AuthenticatedRequest, authenticate } from '../middleware/auth';

const router = Router();

const createPollSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(500).optional(),
  options: z.array(z.string().trim().min(1).max(150)).min(2).max(10),
  expires_at: z.string().datetime().nullable().optional(),
});

const updatePollSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  is_active: z.boolean().optional(),
  expires_at: z.string().datetime().nullable().optional(),
});

router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM polls ORDER BY created_at DESC LIMIT 100'
    );
    res.json({ polls: result.rows });
  } catch (err) {
    logger.error('List polls error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/mine', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM polls WHERE created_by = $1 ORDER BY created_at DESC',
      [req.user!.id]
    );
    res.json({ polls: result.rows });
  } catch (err) {
    logger.error('List my polls error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    const result = await pool.query(
      isUuid ? 'SELECT * FROM polls WHERE id = $1' : 'SELECT * FROM polls WHERE share_code = $1',
      [id]
    );
    if (!result.rows[0]) {
      res.status(404).json({ error: 'Poll not found' });
      return;
    }
    res.json({ poll: result.rows[0] });
  } catch (err) {
    logger.error('Get poll error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = createPollSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid poll data' });
    return;
  }

  const { title, description, options, expires_at } = parsed.data;
  const pollId = uuidv4();
  const shareCode = uuidv4().slice(0, 8);
  const formattedOptions = options.map((text) => ({ id: uuidv4(), text }));

  try {
    const result = await pool.query(
      `INSERT INTO polls (id, title, description, options, created_by, creator_username, expires_at, share_code)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8)
       RETURNING *`,
      [
        pollId,
        title,
        description || null,
        JSON.stringify(formattedOptions),
        req.user!.id,
        req.user!.username,
        expires_at || null,
        shareCode,
      ]
    );

    logger.info('Poll created', { pollId, userId: req.user!.id, correlationId: req.correlationId });
    res.status(201).json({ poll: result.rows[0] });
  } catch (err) {
    logger.error('Create poll error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = updatePollSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload' });
    return;
  }

  try {
    const existing = await pool.query('SELECT * FROM polls WHERE id = $1', [req.params.id]);
    const poll = existing.rows[0];
    if (!poll) {
      res.status(404).json({ error: 'Poll not found' });
      return;
    }
    if (poll.created_by !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const updated = await pool.query(
      `UPDATE polls
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           is_active = COALESCE($3, is_active),
           expires_at = COALESCE($4, expires_at)
       WHERE id = $5
       RETURNING *`,
      [
        parsed.data.title ?? null,
        parsed.data.description ?? null,
        parsed.data.is_active ?? null,
        parsed.data.expires_at ?? null,
        req.params.id,
      ]
    );
    res.json({ poll: updated.rows[0] });
  } catch (err) {
    logger.error('Update poll error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT created_by FROM polls WHERE id = $1', [req.params.id]);
    const poll = existing.rows[0];
    if (!poll) {
      res.status(404).json({ error: 'Poll not found' });
      return;
    }
    if (poll.created_by !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    await pool.query('DELETE FROM polls WHERE id = $1', [req.params.id]);
    logger.info('Poll deleted', { pollId: req.params.id, correlationId: req.correlationId });
    res.status(204).send();
  } catch (err) {
    logger.error('Delete poll error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
