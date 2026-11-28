import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Award, CheckCircle2, HeartPulse, RefreshCw, Sprout, Trees } from 'lucide-react';
import WorkspaceHeader from '../components/workspace/WorkspaceHeader';
import StatCard from '../components/dashboard/StatCard';
import PlantationBreakdownCard from '../components/dashboard/PlantationBreakdownCard';
import RecentActivityCard from '../components/dashboard/RecentActivityCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import dashboardService from '../services/dashboard.service';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';

export default function DashboardPage() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMetrics(await dashboardService.getMyDashboard());
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const { plantations, health, rewards } = metrics || {};

  return (
    <div className="space-y-5 sm:space-y-6">
      <WorkspaceHeader
        role={ROLES.CONTRIBUTOR}
        title={`Welcome back, ${user?.name || 'Contributor'}`}
        description="Register new plantings and track their verification, health, and rewards."
      >
        <Link to="/trees?view=register" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#e8edcb] px-3.5 text-sm font-bold text-forest-900 transition-colors hover:bg-white focus-visible:outline-forest-200">
          <Sprout size={17} aria-hidden="true" /> Register Plantation <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </WorkspaceHeader>

      {loading && !metrics && (
        <div className="rounded-2xl border border-warm-300 bg-white py-14">
          <LoadingSpinner size="lg" message="Loading your plantation dashboard…" />
        </div>
      )}

      {error && (
        <ErrorAlert
          title="Dashboard Sync Failed"
          message={error.message || 'Unable to retrieve latest contributor metrics.'}
          onRetry={fetchDashboard}
        />
      )}

      {metrics && (
        <>
          <section aria-labelledby="contributor-metrics" aria-busy={loading}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="contributor-metrics" className="font-serif text-3xl font-semibold text-forest-900">Your planting impact</h2>
              <button
                type="button"
                onClick={fetchDashboard}
                disabled={loading}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-forest-200 bg-white px-3.5 text-sm font-semibold text-forest-800 transition-colors hover:bg-forest-50 disabled:opacity-60"
              >
                <RefreshCw size={15} aria-hidden="true" className={loading ? 'motion-safe:animate-spin' : ''} /> Refresh
              </button>
            </div>
            <div className="grid gap-3 min-[420px]:grid-cols-2 md:max-lg:grid-cols-4 xl:grid-cols-4 xl:gap-4">
              <StatCard title="Total Plantations" value={plantations?.total} icon={Trees} subtitle="Registered by your account" testId="dashboard-stat-total-plantations" />
              <StatCard title="Verified Trees" value={plantations?.verified} icon={CheckCircle2} accentColor="teal" subtitle="Permanent IDs issued" testId="dashboard-stat-verified-trees" />
              <StatCard title="Monitored Trees" value={health?.monitoredTrees} icon={HeartPulse} accentColor="blue" subtitle="Inspected by caretakers" testId="dashboard-stat-monitored-trees" />
              <StatCard title="Reward Points" value={rewards?.totalPoints} icon={Award} accentColor="amber" subtitle="Earned from verified plantings" testId="dashboard-stat-total-points" />
            </div>
          </section>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <PlantationBreakdownCard plantations={plantations} title="My Plantations Status Breakdown" showDistribution />
            <RecentActivityCard recentActivities={rewards?.recentActivities} />
          </div>
        </>
      )}
    </div>
  );
}
