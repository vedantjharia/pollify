import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BarChart2, Check, CheckCircle2, Clock, Copy, Lock } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Poll } from '../types';

export const PollVotePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [poll, setPoll] = useState<Poll | null>(null);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const loadPoll = async () => {
      try {
        const res = await api.get<{ poll: Poll }>(`/polls/${id}`);
        setPoll(res.data.poll);
        if (user) {
          try {
            const voteCheck = await api.get<{ hasVoted: boolean; optionId?: string }>(
              `/votes/status/${id}`
            );
            setHasVoted(voteCheck.data.hasVoted);
            if (voteCheck.data.optionId) setSelectedOption(voteCheck.data.optionId);
          } catch {
            // ignore if check fails
          }
        }
      } catch {
        setError('Poll not found.');
      } finally {
        setLoading(false);
      }
    };
    loadPoll();
  }, [id, user]);

  const handleVote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOption || !poll) return;
    setError(null);
    setSubmitting(true);
    try {
      await api.post('/votes', {
        poll_id: poll.id,
        option_id: selectedOption,
      });
      setHasVoted(true);
      navigate(`/polls/${poll.id}/results`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Unable to submit vote.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const copyUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return <div className="glass-card p-8 max-w-2xl mx-auto animate-pulse h-64" />;
  }

  if (!poll) {
    return (
      <div className="glass-card p-8 max-w-2xl mx-auto text-center space-y-3">
        <p className="text-rose-400">{error || 'Poll not found.'}</p>
        <Link to="/explore" className="text-sm text-brand-400 underline">
          Back to Explore
        </Link>
      </div>
    );
  }

  const expired = !poll.is_active || (poll.expires_at ? new Date(poll.expires_at) < new Date() : false);

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="glass-card p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  expired
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    : 'bg-emerald-500/10 text-emerald-500'
                }`}
              >
                {expired ? 'Closed' : 'Active Poll'}
              </span>
              {poll.expires_at && (
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Expires {new Date(poll.expires_at).toLocaleString()}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold">{poll.title}</h1>
            {poll.description && (
              <p className="text-sm text-slate-600 dark:text-slate-400">{poll.description}</p>
            )}
          </div>

          <button
            onClick={copyUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Share'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
            {error}
          </div>
        )}

        {hasVoted && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            You have already voted on this poll. Duplicate voting is blocked.
          </div>
        )}

        {!user && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" /> Sign in required to cast a verified vote.
            </span>
            <Link to="/auth" className="font-semibold underline shrink-0">
              Sign In
            </Link>
          </div>
        )}

        <form onSubmit={handleVote} className="space-y-3">
          {poll.options.map((opt) => (
            <label
              key={opt.id}
              className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition ${
                selectedOption === opt.id
                  ? 'border-brand-500 bg-brand-500/10'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <input
                type="radio"
                name="poll_option"
                value={opt.id}
                disabled={expired || hasVoted || !user}
                checked={selectedOption === opt.id}
                onChange={() => setSelectedOption(opt.id)}
                className="w-4 h-4 text-brand-600 focus:ring-brand-500"
              />
              <span className="font-medium text-sm">{opt.text}</span>
            </label>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
            <Link
              to={`/polls/${poll.id}/results`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-400 transition"
            >
              <BarChart2 className="w-4 h-4" />
              View Live Results
            </Link>
            <button
              type="submit"
              disabled={!user || expired || hasVoted || !selectedOption || submitting}
              className="px-6 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-sm font-semibold transition"
            >
              {submitting ? 'Submitting...' : hasVoted ? 'Vote Recorded' : 'Submit Vote'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
