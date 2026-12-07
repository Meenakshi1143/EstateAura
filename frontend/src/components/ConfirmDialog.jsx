import { useEffect, useRef, useState } from 'react';

/**
 * Small confirmation dialog. Pass `withReason` to ask for a short text
 * (used for rejection reasons). Calls onConfirm(reason) or onCancel().
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'primary',
  withReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = '',
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState('');
  const firstField = useRef(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setTimeout(() => firstField.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  const needsReason = withReason && !reason.trim();

  return (
    <div className="ea-dialog-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="ea-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ea-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="ea-dialog-title" className="h5 fw-bold mb-2 ea-heading-inherit">{title}</h2>
        {message && <p className="small text-muted-luxury mb-3">{message}</p>}
        {withReason && (
          <div className="mb-3">
            <label htmlFor="ea-dialog-reason" className="form-label small fw-semibold">{reasonLabel}</label>
            <textarea
              id="ea-dialog-reason"
              ref={firstField}
              className="form-control"
              rows="3"
              maxLength={300}
              placeholder={reasonPlaceholder}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        )}
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-outline-dark-luxury btn-sm" onClick={onCancel} ref={withReason ? null : firstField}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tone === 'danger' ? 'btn-danger rounded-pill px-3' : 'btn-gold'}`}
            disabled={needsReason}
            onClick={() => onConfirm(reason.trim())}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
