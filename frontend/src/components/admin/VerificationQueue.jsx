import { Clock, Eye, CheckCircle2, AlertOctagon, ChevronLeft, ChevronRight, RefreshCw, User, MapPin, Calendar, TreeDeciduous } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorAlert from '../common/ErrorAlert';
import { PLANTATION_STATUSES } from '../../utils/constants';

const STATUS_TABS = ['All', ...PLANTATION_STATUSES];
const STATUS_BADGES = {
  Pending: { Icon: Clock, color: 'border-amber-200 bg-amber-50 text-amber-900' },
  'Under Review': { Icon: Eye, color: 'border-teal-200 bg-teal-50 text-teal-900' },
  Verified: { Icon: CheckCircle2, color: 'border-forest-200 bg-forest-50 text-forest-800' },
  Rejected: { Icon: AlertOctagon, color: 'border-rose-200 bg-rose-50 text-rose-800' },
};

export default function VerificationQueue({
  trees = [],
  pagination = null,
  activeFilter = 'All',
  onFilterChange,
  onSelectTree,
  loading = false,
  error = null,
  onPageChange,
  onRefresh,
}) {
  const total = pagination?.total ?? trees.length;
  const showResults = !loading && !error;

  return (
    <section data-testid="admin-verification-queue" aria-labelledby="verification-queue-heading" className="overflow-hidden rounded-2xl border border-forest-100 bg-white shadow-card">
      <div className="border-b border-forest-100 bg-forest-50/70 p-4 sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div>
            <h2 id="verification-queue-heading" className="font-serif text-2xl font-semibold text-forest-900">Plantation Verification Queue</h2>
            {showResults && <p className="mt-0.5 text-sm text-charcoal-600">{total.toLocaleString()} {total === 1 ? 'submission' : 'submissions'}</p>}
          </div>
          {onRefresh && (
            <button type="button" onClick={onRefresh} disabled={loading} aria-label="Refresh queue"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-forest-200 bg-white px-3.5 text-sm font-semibold text-forest-800 hover:bg-forest-100 disabled:opacity-50">
              <RefreshCw size={15} aria-hidden="true" /> Refresh
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by verification status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              data-testid={`queue-filter-${tab.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => onFilterChange?.(tab)}
              aria-pressed={activeFilter === tab}
              className={`min-h-10 rounded-full border px-3.5 text-sm font-semibold transition-colors ${activeFilter === tab
                ? 'border-forest-800 bg-forest-800 text-white'
                : 'border-forest-200 bg-white text-forest-800 hover:bg-forest-100'}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div aria-busy={loading}>
        {loading && (
          <div className="py-14"><LoadingSpinner size="lg" message="Loading submissions…" /></div>
        )}

        {!loading && error && (
          <div className="px-4 py-2 sm:px-6">
            <ErrorAlert title="Queue unavailable" message={error.message || 'Unable to retrieve verification records.'} onRetry={onRefresh} />
          </div>
        )}

        {showResults && trees.length === 0 && (
          <div data-testid="empty-queue-notice" className="space-y-2 px-4 py-14 text-center">
            <CheckCircle2 size={27} className="mx-auto mb-3 text-forest-700" aria-hidden="true" />
            <h3 className="font-serif text-xl font-semibold text-forest-900">No submissions found</h3>
            <p className="text-sm text-charcoal-600">{activeFilter === 'All' ? 'New plantings will appear here for review.' : `No plantings match ${activeFilter.toLowerCase()}.`}</p>
          </div>
        )}

        {showResults && trees.length > 0 && (
          <ul className="divide-y divide-forest-100">
            {trees.map((tree) => {
              const { Icon, color } = STATUS_BADGES[tree.status] || { Icon: Clock, color: 'border-warm-300 bg-warm-100 text-charcoal-700' };

              return (
                <li key={tree.id} data-testid={`queue-row-${tree.id}`}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-forest-50/50 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-forest-100 bg-forest-50 text-forest-700">
                      <TreeDeciduous size={21} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                        <h3 className="font-serif text-xl font-semibold leading-none text-forest-900">{tree.species}</h3>
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${color}`}>
                          <Icon size={12} aria-hidden="true" /> {tree.status || 'Unknown status'}
                        </span>
                        {tree.treeId && <span className="font-mono text-xs text-forest-800">{tree.treeId}</span>}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-charcoal-600 sm:text-sm">
                        <span className="inline-flex items-center gap-1.5"><User size={13} aria-hidden="true" className="shrink-0" /><strong className="font-medium">{tree.contributor?.name || 'Anonymous'}</strong></span>
                        <span className="inline-flex items-center gap-1.5"><Calendar size={13} aria-hidden="true" />{tree.plantedOn}</span>
                        <span className="inline-flex items-center gap-1.5 font-mono"><MapPin size={13} aria-hidden="true" />{tree.latitude?.toFixed(4)}, {tree.longitude?.toFixed(4)}</span>
                      </div>
                    </div>
                  </div>
                  <button type="button" data-testid={`inspect-tree-btn-${tree.id}`} onClick={() => onSelectTree?.(tree)}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-forest-200 bg-white px-3.5 text-sm font-semibold text-forest-900 hover:bg-forest-100">
                    <Eye size={16} aria-hidden="true" /> Inspect submission
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {showResults && pagination?.totalPages > 1 && (
        <nav aria-label="Verification queue pages" className="flex flex-wrap items-center justify-between gap-2 border-t border-forest-100 bg-forest-50/70 px-4 py-2.5 text-sm text-charcoal-700 sm:px-6">
          <span>Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong></span>
          <div className="flex gap-2">
            <button type="button" disabled={pagination.page <= 1} onClick={() => onPageChange?.(pagination.page - 1)} aria-label="Previous page"
              className="grid h-11 w-11 place-items-center rounded-xl border border-forest-200 bg-white text-forest-800 hover:bg-forest-100 disabled:opacity-40">
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => onPageChange?.(pagination.page + 1)} aria-label="Next page"
              className="grid h-11 w-11 place-items-center rounded-xl border border-forest-200 bg-white text-forest-800 hover:bg-forest-100 disabled:opacity-40">
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}
