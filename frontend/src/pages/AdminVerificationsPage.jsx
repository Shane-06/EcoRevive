import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AdminHeader from '../components/admin/AdminHeader';
import VerificationQueue from '../components/admin/VerificationQueue';
import VerificationModal from '../components/admin/VerificationModal';
import verificationService from '../services/verification.service';
import { PLANTATION_STATUSES } from '../utils/constants';

/**
 * Admin Verification Workflow Page (M9/M15).
 * Hosts queue management and state transition execution modal.
 */
export default function AdminVerificationsPage() {
  const [trees, setTrees] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [reloadCount, setReloadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTree, setSelectedTree] = useState(null);
  const requestedStatus = searchParams.get('status');
  const activeFilter = PLANTATION_STATUSES.includes(requestedStatus) ? requestedStatus : 'All';
  const pageNumber = Number(searchParams.get('page'));
  const currentPage = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;

  useEffect(() => {
    const controller = new AbortController();
    async function loadQueue() {
      setLoading(true);
      setError(null);
      try {
        const data = await verificationService.getReviewQueue(
          { status: activeFilter, page: currentPage, pageSize: 10 },
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        const totalPages = data?.pagination?.totalPages;
        if (totalPages && currentPage > totalPages) {
          setSearchParams((previous) => {
            const next = new URLSearchParams(previous);
            if (totalPages > 1) next.set('page', String(totalPages));
            else next.delete('page');
            return next;
          }, { replace: true });
          return;
        }
        setTrees(data?.trees || []);
        setPagination(data?.pagination || null);
      } catch (err) {
        if (!controller.signal.aborted) setError(err);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadQueue();
    return () => controller.abort();
  }, [activeFilter, currentPage, reloadCount, setSearchParams]);

  const selectPage = (status, page = 1) => {
    const next = new URLSearchParams();
    if (status !== 'All') next.set('status', status);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next);
  };
  const reloadQueue = () => setReloadCount((count) => count + 1);

  return (
    <div className="space-y-5 sm:space-y-6">
      <AdminHeader
        title="Coordinator Verification Hub"
        description="Review planting locations and field photos before issuing permanent Tree IDs."
      >
        <Link to="/admin/dashboard" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/35 bg-forest-950/50 px-3.5 text-sm font-semibold text-white hover:bg-forest-950 focus-visible:outline-forest-200">
          <ArrowLeft size={16} aria-hidden="true" /> Dashboard
        </Link>
      </AdminHeader>

      {/* Verification Queue Component */}
      <VerificationQueue
        trees={trees}
        pagination={pagination}
        activeFilter={activeFilter}
        onFilterChange={selectPage}
        onSelectTree={setSelectedTree}
        loading={loading}
        error={error}
        onPageChange={(page) => selectPage(activeFilter, page)}
        onRefresh={reloadQueue}
      />

      {/* Selected Tree Inspection Modal */}
      {selectedTree && (
        <VerificationModal
          key={selectedTree.id}
          tree={selectedTree}
          onClose={() => setSelectedTree(null)}
          onStatusUpdated={reloadQueue}
        />
      )}
    </div>
  );
}
