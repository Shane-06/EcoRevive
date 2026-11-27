import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, CheckCircle2, AlertOctagon, Clock, Eye, Leaf, Calendar, MapPin, User, QrCode, AlertCircle, Image } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorAlert from '../common/ErrorAlert';
import verificationService from '../../services/verification.service';

/**
 * Admin Verification Inspection & Action Modal (M9/M10/M15).
 */
export default function VerificationModal({ tree, onClose, onStatusUpdated }) {
  const [currentTree, setCurrentTree] = useState(tree);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [validationError, setValidationError] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => {
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog.removeAttribute('open');
    };
  }, []);

  if (!currentTree) return null;

  const handleLoadPhoto = async () => {
    setPhotoLoading(true);
    setPhotoError(null);
    try {
      setPhotoUrl(await verificationService.getVerificationPhoto(currentTree.id));
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleStartReview = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const result = await verificationService.startReview(currentTree.id);
      const updated = { ...currentTree, status: result.tree?.status || 'Under Review' };
      setCurrentTree(updated);
      if (onStatusUpdated) onStatusUpdated(updated);
    } catch (err) {
      setActionError(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const result = await verificationService.approveVerification(currentTree.id);
      const treeId = result.identity?.treeId || result.tree?.treeId;
      const updated = {
        ...currentTree,
        status: result.tree?.status || 'Verified',
        treeId,
      };
      setCurrentTree(updated);
      if (onStatusUpdated) onStatusUpdated(updated);
    } catch (err) {
      setActionError(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectionReason || rejectionReason.trim() === '') {
      setValidationError('Rejection reason is mandatory and cannot be blank.');
      return;
    }
    setValidationError(null);
    setActionLoading(true);
    setActionError(null);

    try {
      const result = await verificationService.rejectVerification(currentTree.id, {
        reason: rejectionReason.trim(),
      });
      const updated = {
        ...currentTree,
        status: result.tree?.status || 'Rejected',
        rejectionReason: result.tree?.reason || rejectionReason.trim(),
      };
      setCurrentTree(updated);
      if (onStatusUpdated) onStatusUpdated(updated);
    } catch (err) {
      setActionError(err);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      data-testid="verification-modal"
      aria-labelledby="verification-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      className="fixed inset-0 z-50 m-auto w-[calc(100%_-_1.5rem)] max-w-3xl overflow-hidden rounded-2xl border border-forest-100 bg-warm-50 p-0 text-charcoal-900 shadow-modal backdrop:bg-forest-950/65 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex shrink-0 items-start justify-between gap-3 bg-[#153a29] px-4 py-4 text-white sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15 text-forest-100"><Leaf size={20} aria-hidden="true" /></div>
            <div>
              <h2 id="verification-dialog-title" className="font-serif text-2xl font-semibold leading-tight">Verification inspection</h2>
              <p className="mt-0.5 text-sm text-forest-100">{currentTree.species}</p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-modal-btn"
            aria-label="Close inspection"
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-forest-100 hover:bg-white/15 focus-visible:outline-forest-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="min-h-0 space-y-4 overflow-y-auto p-4 sm:p-6">
          {actionError && (
            <ErrorAlert
              title="Verification Action Error"
              message={actionError.message || 'Operation failed. If conflict occurred, status may have changed.'}
            />
          )}

          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-forest-100 bg-white p-4 text-sm">
              <div>
                <dt className="text-xs text-charcoal-600">Status</dt>
                <dd className="mt-1 font-semibold text-forest-900">{currentTree.status}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-charcoal-600"><User size={13} aria-hidden="true" /> Contributor</dt>
                <dd className="mt-1 break-words">{currentTree.contributor?.name || 'Anonymous'}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-charcoal-600"><Calendar size={13} aria-hidden="true" /> Planted</dt>
                <dd className="mt-1">{currentTree.plantedOn}</dd>
              </div>
              <div className="col-span-2">
                <dt className="flex items-center gap-1 text-xs text-charcoal-600"><MapPin size={13} aria-hidden="true" /> Latitude, longitude</dt>
                <dd className="mt-1 font-mono text-xs">{currentTree.latitude?.toFixed(6)}, {currentTree.longitude?.toFixed(6)}</dd>
              </div>
            </dl>

            <section className="space-y-2 rounded-xl border border-forest-100 bg-forest-50 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-forest-900"><Image size={16} aria-hidden="true" /> Photo evidence</h3>
              {currentTree.photoReference ? (
                <>
                  <button
                    type="button"
                    onClick={handleLoadPhoto}
                    disabled={photoLoading}
                    className="min-h-11 rounded-lg border border-forest-200 bg-white px-3 text-sm font-semibold text-forest-800 hover:bg-forest-100 disabled:opacity-50"
                  >
                    {photoLoading ? 'Loading photo…' : 'Load evidence photo'}
                  </button>
                  {photoError && <ErrorAlert message={photoError} />}
                  {photoUrl && (
                    <img
                      src={photoUrl}
                      alt={`Plantation evidence for ${currentTree.species}`}
                      className="max-h-64 w-full object-contain rounded-lg bg-white"
                      referrerPolicy="no-referrer"
                      onError={() => {
                        setPhotoUrl(null);
                        setPhotoError('The photo could not be displayed.');
                      }}
                    />
                  )}
                </>
              ) : (
                <p className="text-sm text-charcoal-600">No photo evidence provided.</p>
              )}
            </section>
          </div>


          {currentTree.status === 'Pending' && (
            <div className="p-4 rounded-2xl bg-[#fef9ed] border border-[#f0dda2] space-y-3">
              <div className="flex items-center gap-2 text-[#855b11] text-xs font-semibold">
                <Clock className="w-4 h-4 text-[#855b11]" />
                <span>Start reviewing this submission to approve or reject it.</span>
              </div>
              <button
                type="button"
                data-testid="start-review-button"
                disabled={actionLoading}
                onClick={handleStartReview}
                className="min-h-11 w-full py-2.5 px-4 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-xs font-semibold shadow-subtle transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {actionLoading ? <LoadingSpinner size="sm" inline message="Starting review…" /> : <><Eye className="w-4 h-4 text-forest-200" /><span>Start Review</span></>}
              </button>
            </div>
          )}

          {currentTree.status === 'Under Review' && (
            <div className="grid items-start gap-3 sm:grid-cols-2">
              {/* Approval Box */}
              <div className="p-4 rounded-2xl bg-[#edf7ee] border border-[#b4dbbe] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#194c25] text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-[#194c25]" />
                    <span>Approve Verification & Issue Tree ID</span>
                  </div>
                </div>
                <p className="text-sm text-charcoal-600">
                  Approval verifies the planting and issues its permanent Tree ID.
                </p>
                <button
                  type="button"
                  data-testid="approve-verification-button"
                  disabled={actionLoading}
                  onClick={handleApprove}
                  className="min-h-11 w-full py-2.5 px-4 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-xs font-semibold shadow-subtle transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {actionLoading ? <LoadingSpinner size="sm" inline message="Approving..." /> : <><CheckCircle2 className="w-4 h-4 text-forest-200" /><span>Confirm Approval</span></>}
                </button>
              </div>

              {/* Rejection Form */}
              <form onSubmit={handleReject} className="p-4 rounded-2xl bg-[#fdf2f2] border border-[#f6c6c6] space-y-3">
                <div className="flex items-center gap-2 text-[#992222] text-xs font-bold">
                  <AlertOctagon className="w-4 h-4 text-[#b91c1c]" />
                  <span>Reject Verification</span>
                </div>
                <div>
                  <label htmlFor="rejection-reason" className="block text-[11px] font-semibold text-charcoal-700 mb-1">
                    Mandatory Rejection Reason <span className="text-rose-700">*</span>
                  </label>
                  <textarea
                    id="rejection-reason"
                    data-testid="rejection-reason-textarea"
                    rows={2}
                    placeholder="Provide specific feedback (e.g. Photo evidence is too blurry to identify species)."
                    value={rejectionReason}
                    onChange={(event) => {
                      setRejectionReason(event.target.value);
                      setValidationError(null);
                    }}
                    aria-invalid={Boolean(validationError)}
                    aria-describedby={validationError ? 'rejection-reason-error' : undefined}
                    className="w-full rounded-xl border border-[#e5a8a8] bg-white px-3 py-2 text-base text-charcoal-900 focus:border-rose-600 focus-visible:outline-rose-600"
                  />
                  {validationError && (
                    <p id="rejection-reason-error" role="alert" className="mt-1 flex items-center gap-1 text-xs text-rose-700">
                      <AlertCircle className="w-3 h-3" /> {validationError}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  data-testid="reject-verification-button"
                  disabled={actionLoading}
                  className="min-h-11 w-full py-2.5 px-4 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold shadow-subtle transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {actionLoading ? <LoadingSpinner size="sm" inline message="Rejecting..." /> : <><AlertOctagon className="w-4 h-4 text-rose-200" /><span>Confirm Rejection</span></>}
                </button>
              </form>
            </div>
          )}

          {currentTree.status === 'Verified' && (
            <div data-testid="verified-success-box" className="p-5 rounded-2xl bg-[#edf7ee] border border-[#b4dbbe] space-y-3">
              <div className="flex items-center gap-2 text-[#194c25] font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-forest-700" />
                <span>Planting verified</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#b4dbbe] flex items-center justify-between">
                <span className="text-xs text-charcoal-600 font-sans">Permanent Tree ID:</span>
                <span data-testid="authoritative-tree-id-display" className="text-base font-bold font-mono text-forest-900">
                  {currentTree.treeId || 'Unavailable'}
                </span>
              </div>
              {currentTree.treeId && (
                <div className="pt-1">
                  <Link
                    to={`/tree/${encodeURIComponent(currentTree.treeId)}`}
                    className="w-full py-2 px-3 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-subtle transition-colors"
                  >
                    <QrCode className="w-4 h-4 text-forest-200" />
                    <span>Open Public Profile & QR Identity</span>
                  </Link>
                </div>
              )}
            </div>
          )}

          {currentTree.status === 'Rejected' && (
            <div className="p-4 rounded-2xl bg-[#fdf2f2] border border-[#f6c6c6] space-y-2">
              <div className="flex items-center gap-2 text-[#992222] font-bold text-xs">
                <AlertOctagon className="w-4 h-4 text-[#b91c1c]" />
                <span>Verification Rejected</span>
              </div>
              <p className="text-xs text-[#7f1d1d] leading-relaxed pl-6">
                Reason: {currentTree.rejectionReason || currentTree.reason || 'Plantation verification was rejected.'}
              </p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 justify-end border-t border-forest-100 bg-white px-4 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-forest-200 bg-white px-4 text-sm font-semibold text-forest-800 transition-colors hover:bg-forest-100"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
