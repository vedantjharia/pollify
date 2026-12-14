import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  GitBranch,
  RefreshCw,
  Server,
  Shield,
  Trash2,
} from 'lucide-react';
import api from '../api/client';
import { DevOpsStatus, Poll } from '../types';

export const AdminDashboardPage: React.FC = () => {
  const [tab, setTab] = useState<'polls' | 'devops'>('devops');
  const [polls, setPolls] = useState<Poll[]>([]);
  const [devops, setDevops] = useState<DevOpsStatus | null>(null);
  const [devopsError, setDevopsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pollsRes, devopsRes] = await Promise.allSettled([
        api.get<{ polls: Poll[] }>('/polls'),
        api.get<DevOpsStatus>('/results/devops/status'),
      ]);

      if (pollsRes.status === 'fulfilled') {
        setPolls(pollsRes.value.data.polls);
      }
      if (devopsRes.status === 'fulfilled') {
        setDevops(devopsRes.value.data);
        setDevopsError(null);
      } else {
        setDevopsError('Unable to reach Results Service DevOps status endpoint.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeletePoll = async (id: string) => {
    try {
      await api.delete(`/polls/${id}`);
      setPolls((prev) => prev.filter((p) => p.id !== id));
    } catch {
      // ignore
    }
  };

  const healthyCount = devops?.services.filter((s) => s.status === 'healthy').length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Admin & DevOps Control Plane</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage platform polls and inspect live microservice health & pipeline integrations
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 flex">
            <button
              onClick={() => setTab('devops')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                tab === 'devops'
                  ? 'bg-white dark:bg-slate-900 text-brand-500 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              DevOps Overview
            </button>
            <button
              onClick={() => setTab('polls')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                tab === 'polls'
                  ? 'bg-white dark:bg-slate-900 text-brand-500 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Manage Polls ({polls.length})
            </button>
          </div>
          <button
            onClick={loadData}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {tab === 'devops' ? (
        <div className="space-y-6">
          {devopsError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {devopsError}
            </div>
          )}

          {devops && (
            <>
              {/* Build & Environment Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-card p-5 space-y-1">
                  <span className="text-xs text-slate-500 uppercase">Services Healthy</span>
                  <p className="text-2xl font-bold">
                    {healthyCount} / {devops.services.length}
                  </p>
                </div>
                <div className="glass-card p-5 space-y-1">
                  <span className="text-xs text-slate-500 uppercase">App Version</span>
                  <p className="text-2xl font-bold font-mono">{devops.appVersion}</p>
                </div>
                <div className="glass-card p-5 space-y-1">
                  <span className="text-xs text-slate-500 uppercase">Git Commit SHA</span>
                  <p className="text-lg font-bold font-mono truncate">{devops.gitSha}</p>
                </div>
                <div className="glass-card p-5 space-y-1">
                  <span className="text-xs text-slate-500 uppercase">Environment</span>
                  <p className="text-2xl font-bold capitalize">{devops.environment}</p>
                </div>
              </div>

              {/* Microservice Health Grid */}
              <div className="glass-card p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Server className="w-4 h-4 text-brand-400" />
                  <h2 className="font-semibold text-base">Live Microservice Health Probes</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {devops.services.map((svc) => (
                    <div
                      key={svc.name}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {svc.status === 'healthy' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-rose-500" />
                          )}
                          <span className="font-semibold text-sm">{svc.name}</span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono">{svc.url}</p>
                        {svc.error && <p className="text-xs text-rose-400">{svc.error}</p>}
                      </div>
                      <div className="text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            svc.status === 'healthy'
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : 'bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          {svc.status}
                        </span>
                        {svc.latencyMs !== null && (
                          <p className="text-xs text-slate-500 mt-1 font-mono">{svc.latencyMs} ms</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* External Integrations (Honest status — no fabricated data) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="glass-card p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-amber-400" />
                    <h3 className="font-semibold text-base">Prometheus Integration</h3>
                  </div>
                  <p className="text-xs text-slate-500 font-mono">
                    {devops.integrations.prometheus.url}
                  </p>
                  {devops.integrations.prometheus.reachable ? (
                    <p className="text-sm text-emerald-400">
                      Connected — {devops.integrations.prometheus.activeTargets ?? 0} active scrape
                      targets.
                    </p>
                  ) : (
                    <p className="text-sm text-amber-400">
                      Not reachable from this environment:{' '}
                      {devops.integrations.prometheus.error || 'Prometheus not running.'}
                    </p>
                  )}
                </div>

                <div className="glass-card p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-brand-400" />
                    <h3 className="font-semibold text-base">GitHub Actions CI/CD</h3>
                  </div>
                  {devops.integrations.githubActions.configured &&
                  devops.integrations.githubActions.latestRun ? (
                    <div className="space-y-1 text-sm">
                      <p className="font-medium">
                        {devops.integrations.githubActions.latestRun.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        Status: {devops.integrations.githubActions.latestRun.status} (
                        {devops.integrations.githubActions.latestRun.conclusion || 'in progress'})
                      </p>
                      <a
                        href={devops.integrations.githubActions.latestRun.html_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-brand-400 underline"
                      >
                        View Workflow Run
                      </a>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 text-sm text-slate-400">
                      <Shield className="w-4 h-4 shrink-0 mt-0.5 text-slate-500" />
                      <span>{devops.integrations.githubActions.note}</span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Title</th>
                <th className="px-5 py-3.5">Options</th>
                <th className="px-5 py-3.5">Created</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {polls.map((poll) => (
                <tr key={poll.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-4 font-medium">{poll.title}</td>
                  <td className="px-5 py-4 text-slate-500">{poll.options.length}</td>
                  <td className="px-5 py-4 text-slate-500">
                    {new Date(poll.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => handleDeletePoll(poll.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-rose-500 hover:bg-rose-500/10 text-xs font-medium"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
