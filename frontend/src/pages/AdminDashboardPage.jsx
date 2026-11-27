import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trees, CheckCircle2, Award, HeartPulse, RefreshCw, ArrowUpRight, ClipboardList, Hourglass, Eye, MapPin } from 'lucide-react';
import AdminHeader from '../components/admin/AdminHeader';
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
      <AdminHeader
        title="Platform Analytics & Executive Dashboard"
        description="Track planting, verification, and tree health across EcoRevive."
      >
        <button
          type="button"
          onClick={fetchAdminDashboard}
          disabled={loading}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/35 bg-forest-950/50 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-forest-950 focus-visible:outline-forest-200 disabled:opacity-60"
        >
          <RefreshCw size={15} aria-hidden="true" className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
        <Link
          to="/admin/verifications"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#e8f0dc] px-3.5 text-sm font-bold text-[#183726] transition-colors hover:bg-white focus-visible:outline-forest-200"
        >
          <ClipboardList size={16} aria-hidden="true" />
          <span>Verification Queue</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </AdminHeader>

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
          <section aria-label="Plantation metrics" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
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
          </section>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(19rem,1fr)]">
            <PlantationBreakdownCard
              plantations={plantations}
              title="Plantation status"
              showDistribution
            />
            <section className="rounded-2xl border border-forest-100 bg-forest-50 p-4 shadow-card sm:p-5" aria-labelledby="review-priorities">
              <h2 id="review-priorities" className="mb-3 font-serif text-2xl font-semibold text-forest-900">Review priorities</h2>
              <div className="divide-y divide-forest-100 overflow-hidden rounded-xl border border-forest-100 bg-white">
                {[
                  { to: '/admin/verifications?status=Pending', label: 'Pending submissions', count: plantations.pending, Icon: Hourglass },
                  { to: '/admin/verifications?status=Under+Review', label: 'Under review', count: plantations.underReview, Icon: Eye },
                  { to: '/map', label: 'Environmental map', Icon: MapPin },
                ].map(({ to, label, count, Icon }) => (
                  <Link key={to} to={to} className="flex min-h-12 items-center gap-2.5 px-3 py-2 text-sm font-semibold text-forest-900 hover:bg-forest-50 focus-visible:-outline-offset-2">
                    <Icon size={16} className="shrink-0 text-forest-700" aria-hidden="true" />
                    <span className="flex-1">{label}</span>
                    {count != null && <span className="rounded-md bg-forest-100 px-2 py-0.5 font-mono text-xs">{count}</span>}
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
