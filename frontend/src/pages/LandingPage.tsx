import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, BarChart3, Lock, Server, ShieldCheck, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  const features = [
    {
      icon: Zap,
      title: 'Live Auto-Refreshing Results',
      desc: 'Watch vote counts and percentage breakdowns update in real time with interactive charts.',
    },
    {
      icon: Lock,
      title: 'Duplicate-Vote Protection',
      desc: 'Authenticated user identity and database-level constraints guarantee one vote per user.',
    },
    {
      icon: Server,
      title: '4 Independent Microservices',
      desc: 'User, Poll, Voting, and Results services behind an Nginx API Gateway with isolated DBs.',
    },
    {
      icon: ShieldCheck,
      title: 'DevSecOps & Observability',
      desc: 'GitHub Actions CI/CD, Trivy scanning, Kubernetes manifests, Prometheus, and Grafana.',
    },
  ];

  return (
    <div className="space-y-16 py-6">
      {/* Hero */}
      <section className="text-center max-w-3xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-brand-500/10 text-brand-400 border border-brand-500/20">
          <Activity className="w-3.5 h-3.5" />
          Microservices Polling Platform with Full DevOps Automation
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
          Create, Share, and Analyze Polls{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-cyan-400">
            at Production Scale
          </span>
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400">
          Pollify combines a modern React SaaS interface with four containerized TypeScript
          microservices, PostgreSQL persistence, automated CI/CD, Kubernetes orchestration, and
          Prometheus + Grafana observability.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold shadow-lg shadow-brand-600/25 transition"
          >
            Explore Active Polls
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to={user ? '/create' : '/auth'}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition"
          >
            <BarChart3 className="w-4 h-4" />
            {user ? 'Create a Poll' : 'Get Started'}
          </Link>
        </div>
      </section>

      {/* Features Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="glass-card p-6 space-y-3 hover:border-brand-500/40 transition">
              <div className="w-10 h-10 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-base">{f.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
};
