import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, RefreshCw, Sprout } from 'lucide-react';
import WorkspaceHeader from '../components/workspace/WorkspaceHeader';
import { ROLES } from '../utils/constants';
import RewardPointsCard from '../components/rewards/RewardPointsCard';
import RewardActivityTable from '../components/rewards/RewardActivityTable';
import ErrorAlert from '../components/common/ErrorAlert';
import rewardService from '../services/reward.service';

/**
 * Contributor Environmental Rewards Page (M12/M16).
 * Access: Authenticated users.
 */
export default function RewardsPage({ workspaceRole = ROLES.CONTRIBUTOR }) {
  const [totalPoints, setTotalPoints] = useState(0);
  const [activities, setActivities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRewards = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const data = await rewardService.getMyRewards({ page, pageSize: 20 });
      setTotalPoints(data?.totalPoints || 0);
      setActivities(data?.activities || []);
      setPagination(data?.pagination || { page: 1, pageSize: 20, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRewards(1);
  }, [fetchRewards]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <WorkspaceHeader role={workspaceRole} title="Rewards & Contribution Points" description="See the rewards you've earned from verified plantings." compact>
        <button
          type="button"
          onClick={() => fetchRewards(pagination.page)}
          disabled={loading}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/40 bg-forest-950/50 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-forest-950 focus-visible:outline-forest-200 disabled:opacity-60"
        >
          <RefreshCw size={16} aria-hidden="true" className={loading ? 'motion-safe:animate-spin' : ''} /> Refresh
        </button>
        {workspaceRole === ROLES.CONTRIBUTOR && (
          <Link to="/trees?view=register" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#e8edcb] px-3.5 text-sm font-bold text-forest-900 hover:bg-white focus-visible:outline-forest-200">
            <Sprout size={17} aria-hidden="true" /> Plant New Tree <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        )}
      </WorkspaceHeader>

      {error && (
        <ErrorAlert
          title="Failed to Load Rewards"
          message={error.message || 'Unable to retrieve reward point ledger.'}
          onRetry={() => fetchRewards(pagination.page)}
        />
      )}

      {/* Grid: Points Summary + Activities Ledger */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-4">
          <RewardPointsCard totalPoints={totalPoints} loading={loading} />
        </div>

        <div className="xl:col-span-8">
          <RewardActivityTable
            activities={activities}
            pagination={pagination}
            loading={loading}
            onPageChange={(newPage) => fetchRewards(newPage)}
          />
        </div>
      </div>
    </div>
  );
}
