import { useEffect, useState } from 'react';
import { Overlay } from './ui';

/**
 * "You have unsaved changes": Save and continue, Discard changes, or Cancel (also Esc / tapping outside).
 * `onSave` resolves to true when the save worked; on false the dialog closes and the tag stays open.
 */
export function UnsavedChangesDialog({ label, action, onSave, onDiscard, onCancel }) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  const save = async () => {
    setBusy(true);
    try {
      if (!(await onSave())) onCancel();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay>
      <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
        <div className="dialog dialog--confirm dialog--unsaved" role="alertdialog" aria-modal="true" aria-label="Unsaved changes" aria-busy={busy}>
          <p className="dialog__text">
            <strong>{label}</strong> has unsaved changes. If you {action}, these changes will be lost.
          </p>
          <div className="dialog__choices">
            <button className="btn btn--dark btn--block" disabled={busy} onClick={save}>
              {busy ? <span className="dialog__spinner" role="status" aria-label="Saving" /> : 'Save and continue'}
            </button>
            <button className="btn btn--outline btn--block btn--danger" disabled={busy} onClick={onDiscard}>Discard changes</button>
            <button className="btn btn--outline btn--block" disabled={busy} onClick={onCancel}>Cancel</button>
          </div>
        </div>
      </div>
    </Overlay>
  );
}
