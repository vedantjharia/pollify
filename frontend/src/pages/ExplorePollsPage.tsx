import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart2, Check, Clock, Copy, Search, Vote } from 'lucide-react';
import api from '../api/client';
import { Poll } from '../types';

export const ExplorePollsPage: React.FC = () => {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const fetchPolls = async () => {
      try {
        const res = await api.get<{ polls: Poll[] }>('/polls');
        setPolls(res.data.polls);
      } catch {
        setPolls([]);
      } finally {
        setLoading(false);
      }
    };
    fetchPolls();
  }, []);

  const copyShareUrl = (pollId: string) => {
    const url = `${window.location.origin}/polls/${pollId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(pollId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filtered = polls.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    (p.description || '').toLowerCase().includes(search.toLowerCase())
  );

  const isExpired = (poll: Poll) =>
    !poll.is_active || (poll.expires_at ? new Date(poll.expires_at) < new Date() : false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Explore Polls</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Vote on active community polls or inspect live results
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search polls..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card p-6 h-44 animate-pulse bg-slate-200/40 dark:bg-slate-800/40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-12 text-center space-y-3">
          <p className="text-slate-500 dark:text-slate-400">No polls found.</p>
          <Link
            to="/create"
            className="inline-block px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium"
          >
            Create the first poll
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((poll) => {
            const expired = isExpired(poll);
            return (
              <div key={poll.id} className="glass-card p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        expired
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                          : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                      }`}
                    >
                      {expired ? 'Closed' : 'Active'}
                    </span>
                    <button
                      onClick={() => copyShareUrl(poll.id)}
                      title="Copy shareable URL"
                      className="p-1.5 rounded-md text-slate-400 hover:text-brand-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      {copiedId === poll.id ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <h2 className="font-semibold text-base line-clamp-2">{poll.title}</h2>
                  {poll.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {poll.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{poll.options.length} options</span>
                    {poll.expires_at && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(poll.expires_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/polls/${poll.id}`}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
                    >
                      <Vote className="w-3.5 h-3.5" />
                      Vote
                    </Link>
                    <Link
                      to={`/polls/${poll.id}/results`}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold transition"
                    >
                      <BarChart2 className="w-3.5 h-3.5" />
                      Results
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
