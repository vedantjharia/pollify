import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { config } from '../config';
import { pool } from '../db';
import { AuthenticatedRequest, authenticate } from '../middleware/auth';
import { logger } from '../logger';

const router = Router();

const registerSchema = z.object({
  username: z.string().trim().min(3).max(50),
  email: z.string().trim().email().max(255),
  password: z.string().min(6).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

function signToken(payload: { id: string; username: string; email: string; role: 'user' | 'admin' }) {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
  });
}

router.post('/register', async (req: AuthenticatedRequest, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    return;
  }

  const { username, email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  try {
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [normalizedEmail, username]
    );
    if (existing.rows.length > 0) {
      res.status(409).json({ error: 'Username or email is already registered' });
      return;
    }

    const countRes = await pool.query('SELECT COUNT(*)::int AS count FROM users');
    const isFirstUser = countRes.rows[0].count === 0;
    const role: 'user' | 'admin' = isFirstUser ? 'admin' : 'user';

    const id = uuidv4();
    const passwordHash = await bcrypt.hash(password, 10);

    const inserted = await pool.query(
      `INSERT INTO users (id, username, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, username, email, role, created_at`,
      [id, username, normalizedEmail, passwordHash, role]
    );

    const user = inserted.rows[0];
    const token = signToken({ id: user.id, username: user.username, email: user.email, role: user.role });

    logger.info('User registered', { userId: user.id, correlationId: req.correlationId });
    res.status(201).json({ token, user });
  } catch (err) {
    logger.error('Registration error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', async (req: AuthenticatedRequest, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required' });
    return;
  }

  const { email, password } = parsed.data;
  try {
    const result = await pool.query(
      'SELECT id, username, email, password_hash, role, created_at FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    const row = result.rows[0];
    if (!row) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const user = {
      id: row.id,
      username: row.username,
      email: row.email,
      role: row.role as 'user' | 'admin',
      created_at: row.created_at,
    };
    const token = signToken({ id: user.id, username: user.username, email: user.email, role: user.role });

    logger.info('User logged in', { userId: user.id, correlationId: req.correlationId });
    res.json({ token, user });
  } catch (err) {
    logger.error('Login error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, username, email, role, created_at FROM users WHERE id = $1',
      [req.user!.id]
    );
    if (!result.rows[0]) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: result.rows[0] });
  } catch (err) {
    logger.error('Profile error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/stats', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  try {
    const countRes = await pool.query('SELECT COUNT(*)::int AS total_users FROM users');
    res.json({ totalUsers: countRes.rows[0].total_users });
  } catch (err) {
    logger.error('Admin stats error', { err, correlationId: req.correlationId });
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
