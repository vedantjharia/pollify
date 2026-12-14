export interface User {
  id: string;
  username: string;
  email: string;
  role: 'user' | 'admin';
  created_at: string;
}

export interface PollOption {
  id: string;
  text: string;
}

export interface Poll {
  id: string;
  title: string;
  description?: string;
  options: PollOption[];
  created_by: string;
  creator_username?: string;
  expires_at: string | null;
  is_active: boolean;
  share_code: string;
  created_at: string;
}

export interface PollOptionResult {
  option_id: string;
  text: string;
  votes: number;
  percentage: number;
}

export interface PollResults {
  poll_id: string;
  title: string;
  description?: string;
  is_active: boolean;
  expires_at: string | null;
  total_votes: number;
  results: PollOptionResult[];
  generated_at: string;
}

export interface ServiceHealthItem {
  name: string;
  url: string;
  status: 'healthy' | 'degraded' | 'unreachable';
  latencyMs: number | null;
  version?: string;
  uptimeSeconds?: number;
  error?: string;
}

export interface DevOpsStatus {
  environment: string;
  appVersion: string;
  gitSha: string;
  checkedAt: string;
  services: ServiceHealthItem[];
  integrations: {
    prometheus: {
      configured: boolean;
      reachable: boolean;
      url: string;
      activeTargets?: number;
      error?: string;
    };
    githubActions: {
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
    };
  };
}
