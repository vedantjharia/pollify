import { Router, Request, Response } from 'express';
import axios from 'axios';
import { config } from '../config';
import { checkDbHealth } from '../db';
import { logger } from '../logger';

const router = Router();

interface PollOption {
  id: string;
  text: string;
}

interface PollPayload {
  poll: {
    id: string;
    title: string;
    description?: string;
    is_active: boolean;
    expires_at: string | null;
    options: PollOption[];
  };
}

interface TalliesPayload {
  poll_id: string;
  total_votes: number;
  tallies: { option_id: string; votes: number }[];
}

async function probeService(name: string, url: string) {
  const start = Date.now();
  try {
    const res = await axios.get<{ status: string; version?: string; uptimeSeconds?: number }>(
      `${url}/health`,
      { timeout: 2500 }
    );
    return {
      name,
      url,
      status: res.data.status === 'ok' ? ('healthy' as const) : ('degraded' as const),
      latencyMs: Date.now() - start,
      version: res.data.version,
      uptimeSeconds: res.data.uptimeSeconds,
    };
  } catch (err: unknown) {
    return {
      name,
      url,
      status: 'unreachable' as const,
      latencyMs: null,
      error: (err as Error).message,
    };
  }
}

router.get('/devops/status', async (_req: Request, res: Response) => {
  const [userSvc, pollSvc, votingSvc, selfDbOk] = await Promise.all([
    probeService('user-service', config.userServiceUrl),
    probeService('poll-service', config.pollServiceUrl),
    probeService('voting-service', config.votingServiceUrl),
    checkDbHealth(),
  ]);

  const selfSvc = {
    name: 'results-service',
    url: `http://localhost:${config.port}`,
    status: selfDbOk ? ('healthy' as const) : ('degraded' as const),
    latencyMs: 1,
    version: config.appVersion,
    uptimeSeconds: Math.floor(process.uptime()),
  };

  let prometheusStatus: {
    configured: boolean;
    reachable: boolean;
    url: string;
    activeTargets?: number;
    error?: string;
  } = {
    configured: Boolean(config.prometheusUrl),
    reachable: false,
    url: config.prometheusUrl,
  };

  if (config.prometheusUrl) {
    try {
      const promRes = await axios.get<{ data?: { activeTargets?: unknown[] } }>(
        `${config.prometheusUrl}/api/v1/targets`,
        { timeout: 2000 }
      );
      prometheusStatus = {
        configured: true,
        reachable: true,
        url: config.prometheusUrl,
        activeTargets: promRes.data?.data?.activeTargets?.length ?? 0,
      };
    } catch (err: unknown) {
      prometheusStatus.error = (err as Error).message;
    }
  }

  let githubStatus: {
    configured: boolean;
    repo: string | null;
    note: string;
    latestRun?: {
      id: number;
      name: string;
      status: string;
      conclusion: string | null;
      html_url: string;
      created_at: string;
    };
    error?: string;
  } = {
    configured: false,
    repo: null,
    note: 'GitHub Actions integration is not configured. Set GITHUB_REPO (owner/repo) and optional GITHUB_TOKEN to display live workflow runs.',
  };

  if (config.githubRepo) {
    try {
      const headers: Record<string, string> = { Accept: 'application/vnd.github+json' };
      if (config.githubToken) headers.Authorization = `Bearer ${config.githubToken}`;
      const ghRes = await axios.get<{
        workflow_runs?: Array<{
          id: number;
          name: string;
          status: string;
          conclusion: string | null;
          html_url: string;
          created_at: string;
        }>;
      }>(`https://api.github.com/repos/${config.githubRepo}/actions/runs?per_page=1`, {
        timeout: 3000,
        headers,
      });
      const latest = ghRes.data.workflow_runs?.[0];
      githubStatus = {
        configured: true,
        repo: config.githubRepo,
        note: latest ? 'Connected to GitHub Actions API' : 'No workflow runs found yet',
        latestRun: latest,
      };
    } catch (err: unknown) {
      githubStatus = {
        configured: true,
        repo: config.githubRepo,
        note: 'Failed to query GitHub Actions API',
        error: (err as Error).message,
      };
    }
  }

  res.json({
    environment: config.nodeEnv,
    appVersion: config.appVersion,
    gitSha: config.gitSha,
    checkedAt: new Date().toISOString(),
    services: [userSvc, pollSvc, votingSvc, selfSvc],
    integrations: {
      prometheus: prometheusStatus,
      githubActions: githubStatus,
    },
  });
});

router.get('/:pollId', async (req: Request, res: Response) => {
  const { pollId } = req.params;
  const correlationId = (req.headers['x-correlation-id'] as string) || '';

  try {
    const [pollRes, talliesRes] = await Promise.all([
      axios.get<PollPayload>(`${config.pollServiceUrl}/api/polls/${pollId}`, {
        timeout: 4000,
        headers: { 'X-Correlation-ID': correlationId },
      }),
      axios.get<TalliesPayload>(`${config.votingServiceUrl}/api/votes/tallies/${pollId}`, {
        timeout: 4000,
        headers: { 'X-Correlation-ID': correlationId },
      }),
    ]);

    const poll = pollRes.data.poll;
    const totalVotes = talliesRes.data.total_votes;
    const voteMap = new Map<string, number>();
    for (const row of talliesRes.data.tallies) {
      voteMap.set(row.option_id, Number(row.votes));
    }

    const results = poll.options.map((opt) => {
      const votes = voteMap.get(opt.id) || 0;
      const percentage = totalVotes > 0 ? Number(((votes / totalVotes) * 100).toFixed(2)) : 0;
      return {
        option_id: opt.id,
        text: opt.text,
        votes,
        percentage,
      };
    });

    res.json({
      poll_id: poll.id,
      title: poll.title,
      description: poll.description,
      is_active: poll.is_active,
      expires_at: poll.expires_at,
      total_votes: totalVotes,
      results,
      generated_at: new Date().toISOString(),
    });
  } catch (err) {
    logger.error('Failed to aggregate poll results', { pollId, err, correlationId });
    res.status(404).json({ error: 'Poll or results not available' });
  }
});

export default router;
