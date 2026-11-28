import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trees, CheckCircle2, Award, HeartPulse, RefreshCw, ArrowUpRight, ClipboardList, Hourglass, Eye } from 'lucide-react';
import WorkspaceHeader from '../components/workspace/WorkspaceHeader';
import StatCard from '../components/dashboard/StatCard';
import PlantationBreakdownCard from '../components/dashboard/PlantationBreakdownCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import dashboardService from '../services/dashboard.service';

/**
 * System-Wide Coordinator/Admin Dashboard Page (M12/M16).
 * Access: Restricted strictly to authenticated admin role.
 */
export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAdminDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await dashboardService.getAdminDashboard();
      setMetrics(data || null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdminDashboard();
  }, [fetchAdminDashboard]);

  const plantations = metrics?.plantations || {
    total: 0,
    verified: 0,
    pending: 0,
    underReview: 0,
    rejected: 0,
  };

  const health = metrics?.health || {
    treesWithHealthLogs: 0,
  };

  const rewards = metrics?.rewards || {
    totalPointsIssued: 0,
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <WorkspaceHeader
        title="Platform Analytics & Executive Dashboard"
        description="Track planting, verification, and tree health across EcoRevive."
      >
        <Link
          to="/admin/verifications"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#e8f0dc] px-3.5 text-sm font-bold text-[#183726] transition-colors hover:bg-white focus-visible:outline-forest-200"
        >
          <ClipboardList size={16} aria-hidden="true" />
          <span>Verification Queue</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </WorkspaceHeader>

      {loading && !metrics && (
        <div className="rounded-2xl border border-forest-100 bg-white py-16">
          <LoadingSpinner size="lg" message="Loading dashboard metrics…" />
        </div>
      )}

      {error && (
        <ErrorAlert
          title="Dashboard metrics unavailable"
          message={error.message || 'Unable to retrieve system dashboard metrics.'}
          onRetry={fetchAdminDashboard}
        />
      )}

      {metrics && (
        <>
          <section aria-labelledby="plantation-metrics" aria-busy={loading}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="plantation-metrics" className="font-serif text-[1.7rem] font-semibold leading-tight text-forest-900">Plantation metrics</h2>
              <button
                type="button"
                onClick={fetchAdminDashboard}
                disabled={loading}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-forest-200 bg-white px-3.5 text-sm font-semibold text-forest-800 transition-colors hover:bg-forest-50 disabled:opacity-60"
              >
                <RefreshCw size={15} aria-hidden="true" className={loading ? 'motion-safe:animate-spin' : ''} />
                Refresh
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:max-lg:grid-cols-4 xl:grid-cols-4 xl:gap-4">
              <StatCard
                title="Total Plantations"
                value={plantations.total}
                icon={Trees}
                accentColor="teal"
                subtitle="Registered tree plantings"
                testId="admin-stat-total-plantations"
              />
              <StatCard
                title="Verified Trees"
                value={plantations.verified}
                icon={CheckCircle2}
                accentColor="emerald"
                subtitle="Approved plantings"
                testId="admin-stat-verified-trees"
              />
              <StatCard
                title="Trees Monitored"
                value={health.treesWithHealthLogs}
                icon={HeartPulse}
                accentColor="blue"
                subtitle="Trees with health observations"
                testId="admin-stat-monitored-trees"
              />
              <StatCard
                title="Total Points Issued"
                value={rewards.totalPointsIssued}
                icon={Award}
                accentColor="amber"
                subtitle="Reward points awarded"
                testId="admin-stat-total-points-issued"
              />
            </div>
          </section>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(16rem,1fr)]">
            <PlantationBreakdownCard
              plantations={plantations}
              title="Plantation status"
              showDistribution
            />
            <section className="rounded-2xl border border-[#d8e3d2] bg-[#eaf0e4] p-4 shadow-card sm:p-5" aria-labelledby="review-priorities">
              <h2 id="review-priorities" className="mb-3 font-serif text-[1.7rem] font-semibold leading-tight text-forest-900">Review priorities</h2>
              <div className="grid gap-2.5 sm:max-xl:grid-cols-2">
                {[
                  { to: '/admin/verifications?status=Pending', label: 'Pending submissions', count: plantations.pending, Icon: Hourglass, color: 'bg-amber-50 text-amber-800' },
                  { to: '/admin/verifications?status=Under+Review', label: 'Under review', count: plantations.underReview, Icon: Eye, color: 'bg-sky-50 text-sky-800' },
                ].map(({ to, label, count, Icon, color }) => (
                  <Link key={to} to={to} className="flex min-h-14 items-center gap-2.5 rounded-xl border border-forest-100 bg-white p-2.5 text-sm font-semibold text-forest-900 transition-colors hover:border-forest-300 hover:bg-forest-50">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${color}`}><Icon size={16} aria-hidden="true" /></span>
                    <span className="flex-1">{label}</span>
                    <span className="font-mono text-base tabular-nums">{(count ?? 0).toLocaleString()}</span>
                    <ArrowUpRight size={15} aria-hidden="true" className="shrink-0 text-forest-700" />
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
