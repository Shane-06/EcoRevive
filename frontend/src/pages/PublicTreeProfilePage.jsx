import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import WorkspaceHeader from '../components/workspace/WorkspaceHeader';
import TreeProfileCard from '../components/trees/TreeProfileCard';
import QrCodeCard from '../components/trees/QrCodeCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import identityService from '../services/identity.service';
import { ROLES } from '../utils/constants';

/**
 * Public Verified Tree Profile & QR Code Page (M10/M15).
 * Completely public and unauthenticated.
 */
export default function PublicTreeProfilePage({ workspaceRole }) {
  const { treeId } = useParams();
  const isContributor = workspaceRole === ROLES.CONTRIBUTOR;
  const returnPath = isContributor ? '/trees' : '/map';
  const returnLabel = isContributor ? 'Back to My Plantations' : 'Back to Map View';

  const [tree, setTree] = useState(null);
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadTreeIdentity = useCallback(async () => {
    if (!treeId) return;
    setLoading(true);
    setError(null);
    try {
      const [profileRes, qrRes] = await Promise.all([
        identityService.getPublicProfile(treeId),
        identityService.getPublicQr(treeId),
      ]);
      setTree(profileRes?.tree || null);
      setQrData(qrRes || null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [treeId]);

  useEffect(() => {
    loadTreeIdentity();
  }, [loadTreeIdentity]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-16 flex flex-col items-center justify-center">
        <LoadingSpinner size="lg" message={`Retrieving public tree identity for ${treeId}...`} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto py-12 space-y-4">
        <ErrorAlert
          title="Tree Identity Not Available"
          message={
            error.statusCode === 404
              ? `Tree record '${treeId}' was not found or has not been verified yet.`
              : error.message || 'Unable to retrieve public tree profile.'
          }
          onRetry={loadTreeIdentity}
        />
        <div className="text-center pt-2">
          <Link
            to={returnPath}
            className="inline-flex items-center gap-1.5 text-xs text-charcoal-600 hover:text-forest-900 transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isContributor ? returnLabel : 'Return to Interactive Map'}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={workspaceRole ? 'space-y-5 sm:space-y-6' : 'max-w-5xl mx-auto space-y-6'}>
      {workspaceRole ? (
        <WorkspaceHeader
          role={workspaceRole}
          title="Tree Profile & QR Code"
          description="View the verified tree record and share its public QR code."
          compact
        >
          <Link to={returnPath} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/40 bg-forest-950/50 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-forest-950 focus-visible:outline-forest-200">
            <ArrowLeft size={16} aria-hidden="true" /> {returnLabel}
          </Link>
        </WorkspaceHeader>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to={returnPath} className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-charcoal-600 transition-colors hover:text-forest-900">
            <ArrowLeft size={16} aria-hidden="true" /> {returnLabel}
          </Link>
          <span className="text-xs font-mono text-charcoal-500 uppercase tracking-wider">Public Registry View</span>
        </div>
      )}

      <div className={`grid items-start gap-5 ${workspaceRole ? 'xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]' : 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]'}`}>
        <TreeProfileCard tree={tree} />
        <QrCodeCard qrData={qrData} onRefresh={loadTreeIdentity} />
      </div>
    </div>
  );
}
