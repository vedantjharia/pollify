import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart2, PlusCircle, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Poll } from '../types';

export const UserDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [myPolls, setMyPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMyPolls = async () => {
    try {
      const res = await api.get<{ polls: Poll[] }>('/polls/mine');
      setMyPolls(res.data.polls);
    } catch {
      setMyPolls([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyPolls();
  }, []);

  const deletePoll = async (pollId: string) => {
    try {
      await api.delete(`/polls/${pollId}`);
      setMyPolls((prev) => prev.filter((p) => p.id !== pollId));
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Welcome, {user?.username}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage the polls you have created and inspect their performance
          </p>
        </div>
        <Link
          to="/create"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
        >
          <PlusCircle className="w-4 h-4" />
          New Poll
        </Link>
      </div>

      {loading ? (
        <div className="glass-card p-8 animate-pulse h-48" />
      ) : myPolls.length === 0 ? (
        <div className="glass-card p-10 text-center space-y-3">
          <p className="text-slate-500">You haven't created any polls yet.</p>
          <Link to="/create" className="text-sm text-brand-400 font-semibold underline">
            Create your first poll
          </Link>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Poll Title</th>
                <th className="px-5 py-3.5">Options</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {myPolls.map((poll) => (
                <tr key={poll.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-4 font-medium">{poll.title}</td>
                  <td className="px-5 py-4 text-slate-500">{poll.options.length}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        poll.is_active
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : 'bg-slate-500/10 text-slate-400'
                      }`}
                    >
                      {poll.is_active ? 'Active' : 'Closed'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right space-x-2">
                    <Link
                      to={`/polls/${poll.id}/results`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium"
                    >
                      <BarChart2 className="w-3.5 h-3.5" /> Results
                    </Link>
                    <button
                      onClick={() => deletePoll(poll.id)}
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
