import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ClipboardCheck, MapPin, Search } from 'lucide-react';
import WorkspaceHeader from '../components/workspace/WorkspaceHeader';
import HealthLogForm from '../components/health/HealthLogForm';
import HealthHistoryList from '../components/health/HealthHistoryList';
import healthService from '../services/health.service';
import ErrorAlert from '../components/common/ErrorAlert';
import { ROLES } from '../utils/constants';

export default function MonitorPage({ workspaceRole = ROLES.CARETAKER }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTreeId = (searchParams.get('treeId') || '').trim().toUpperCase();
  const [inputTreeId, setInputTreeId] = useState(activeTreeId);
  const [history, setHistory] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    setInputTreeId(activeTreeId);
  }, [activeTreeId]);

  useEffect(() => {
    if (!activeTreeId) return;

    const controller = new AbortController();
    setHistory(null);
    async function fetchHistory() {
      try {
        const data = await healthService.getHealthHistory(activeTreeId, { signal: controller.signal });
        if (!controller.signal.aborted) setHistory({ treeId: activeTreeId, logs: data?.healthLogs || [] });
      } catch (error) {
        if (!controller.signal.aborted) setHistory({ treeId: activeTreeId, error });
      }
    }
    fetchHistory();
    return () => controller.abort();
  }, [activeTreeId, refreshCount]);

  const currentHistory = history?.treeId === activeTreeId ? history : null;
  const refreshHistory = () => setRefreshCount((count) => count + 1);

  function selectTree(treeId) {
    if (treeId === activeTreeId) {
      if (treeId) refreshHistory();
      return;
    }

    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (treeId) next.set('treeId', treeId);
      else next.delete('treeId');
      return next;
    });
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <WorkspaceHeader
        role={workspaceRole}
        title="Tree Health Monitoring Hub"
        description="Look up a verified tree, review its field history, and record what you observe on site."
      >
        <Link to="/map" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/40 bg-forest-950/50 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-forest-950 focus-visible:outline-forest-200">
          <MapPin size={16} aria-hidden="true" /> Find trees on the map
        </Link>
      </WorkspaceHeader>

      <section className="rounded-2xl border border-[#d1e1d7] bg-white p-4 shadow-card sm:p-6" aria-labelledby="tree-lookup-title">
        <h2 id="tree-lookup-title" className="font-serif text-2xl font-semibold text-[#173733]">Find a verified tree</h2>
        <p className="mb-4 mt-1 text-sm text-charcoal-600">Enter the Tree ID from its field tag or QR profile.</p>
        <form onSubmit={(event) => {
          event.preventDefault();
          selectTree(inputTreeId.trim().toUpperCase());
        }} className="flex flex-col items-stretch gap-2.5 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-3.5 text-forest-700" aria-hidden="true" />
            <input
              aria-label="Verified Tree ID"
              type="text"
              value={inputTreeId}
              onChange={(event) => setInputTreeId(event.target.value)}
              placeholder="e.g. ER-PLT-00001"
              className="min-h-11 w-full rounded-xl border border-forest-200 bg-forest-50 py-2 pl-10 pr-4 font-mono text-base text-charcoal-900 placeholder:text-charcoal-500"
            />
          </div>
          <button type="submit" className="min-h-11 rounded-xl bg-[#214a43] px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-900">
            Load Tree History
          </button>
        </form>
      </section>

      <div className={`grid items-start gap-5 ${workspaceRole === ROLES.CARETAKER ? 'xl:grid-cols-2 2xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]' : ''}`}>
        {workspaceRole === ROLES.CARETAKER && (
          <div className="min-w-0 space-y-4">
            <HealthLogForm
              defaultTreeId={activeTreeId}
              onSuccess={(log) => log?.treeId ? selectTree(log.treeId.toUpperCase()) : refreshHistory()}
            />
            <div className="flex items-start gap-3 rounded-2xl border border-[#d1e1d7] bg-[#e6efea] p-4 text-sm text-forest-900">
              <ClipboardCheck size={19} className="shrink-0 text-[#214a43]" aria-hidden="true" />
              <p>Record visible changes to leaves, branches, or soil. Each observation is linked to the verified tree and timestamped when it is saved.</p>
            </div>
          </div>
        )}

        <div className="min-w-0">
          {currentHistory?.error ? (
            <ErrorAlert
              title={currentHistory.error.statusCode === 404 ? 'Verified tree not found' : 'Unable to Load Health History'}
              message={currentHistory.error.statusCode === 404 ? 'Check the Tree ID and look it up again.' : currentHistory.error.message}
              onRetry={refreshHistory}
            />
          ) : (
            <HealthHistoryList
              healthLogs={currentHistory?.logs}
              loading={Boolean(activeTreeId && !currentHistory)}
              treeId={activeTreeId}
              onRefresh={activeTreeId ? refreshHistory : undefined}
            />
          )}
        </div>
      </div>
    </div>
  );
}
