import { useEffect, useState } from 'react';
import { useBlocker } from 'react-router-dom';

/**
 * Stop in-app navigation away from the current tag while it has unsaved edits, and warn on tab close.
 * Moving between the same tag's tabs is allowed. `dirtyRef` is a ref so a save immediately followed by
 * navigation isn't blocked by a stale value. Returns `leaving` (where the user tried to go, or null)
 * for the page to show its Save / Discard / Cancel dialog, and `stay` to close it.
 */
export function useUnsavedChangesGuard(dirtyRef, tagPathPrefix) {
  const [leaving, setLeaving] = useState(null);
  const blocker = useBlocker(
    ({ nextLocation }) => dirtyRef.current && !nextLocation.pathname.startsWith(tagPathPrefix),
  );

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    setLeaving(blocker.location);
    blocker.reset();
  }, [blocker]);

  useEffect(() => {
    const warn = (e) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirtyRef]);

  return { leaving, stay: () => setLeaving(null) };
}
