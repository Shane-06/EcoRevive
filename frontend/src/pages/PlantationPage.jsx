import { useState, useEffect, useCallback } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { CheckCircle2, PlusCircle, Trees } from 'lucide-react';
import WorkspaceHeader from '../components/workspace/WorkspaceHeader';
import PlantationForm from '../components/trees/PlantationForm';
import PlantationList from '../components/trees/PlantationList';
import treeService from '../services/tree.service';
import { ROLES } from '../utils/constants';

/**
 * Contributor Plantation Workspace Page (M5/M15).
 * Hosts plantation registration form and personal plantation tracking list.
 */
export default function PlantationPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCoords = location.state?.coords || null;
  const view = searchParams.get('view');
  const activeTab = view === 'register' || (!view && initialCoords) ? 'register' : 'list';
  const [submitted, setSubmitted] = useState(false);
  const [trees, setTrees] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const loadMyPlantations = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const data = await treeService.getMyPlantations({ page, pageSize: 10 });
      setTrees(data?.trees || []);
      setPagination(data?.pagination || null);
      setCurrentPage(page);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyPlantations(1);
  }, [loadMyPlantations]);

  const handleFormSuccess = () => {
    setSubmitted(true);
    loadMyPlantations(1);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <WorkspaceHeader role={ROLES.CONTRIBUTOR} title="Contributor Plantation Hub" description="Submit planting records and photo evidence, then follow each tree through verification." compact />

      <div role="group" aria-label="Plantation view" className="flex flex-wrap gap-1 rounded-xl border border-warm-300 bg-white p-1.5 shadow-subtle sm:w-fit">
          <button
            type="button"
            data-testid="tab-register-plantation"
            onClick={() => {
              setSubmitted(false);
              setSearchParams({ view: 'register' }, { state: location.state });
            }}
            aria-pressed={activeTab === 'register'}
            className={`min-h-11 px-3 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${
              activeTab === 'register'
                ? 'bg-forest-900 text-white'
                : 'text-forest-800 hover:bg-forest-50'
            }`}
          >
            <PlusCircle size={16} aria-hidden="true" />
            <span>Register Plantation</span>
          </button>
          <button
            type="button"
            data-testid="tab-my-plantations"
            onClick={() => setSearchParams({}, { state: null })}
            aria-pressed={activeTab === 'list'}
            className={`min-h-11 px-3 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${
              activeTab === 'list'
                ? 'bg-forest-900 text-white'
                : 'text-forest-800 hover:bg-forest-50'
            }`}
          >
            <Trees size={16} aria-hidden="true" />
            <span>My Plantations ({pagination?.total ?? trees.length})</span>
          </button>
      </div>

      {submitted && activeTab === 'list' && (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-forest-200 bg-forest-50 px-4 py-3 text-sm font-medium text-forest-900">
          <CheckCircle2 size={17} className="shrink-0" aria-hidden="true" /> Plantation submitted for verification.
        </p>
      )}

      {/* Main Content Area */}
      <div>
        {activeTab === 'register' && (
          <div className="max-w-3xl">
            <PlantationForm initialCoords={initialCoords} onSuccess={handleFormSuccess} />
          </div>
        )}

        {activeTab === 'list' && (
          <PlantationList
            trees={trees}
            pagination={pagination}
            loading={loading}
            error={error}
            onPageChange={(p) => loadMyPlantations(p)}
            onRefresh={() => loadMyPlantations(currentPage)}
          />
        )}
      </div>
    </div>
  );
}
