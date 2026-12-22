/**
 * The tag currently open in the editor, so screens outside it (the list's "Add Tag") can ask about
 * its unsaved changes first. Also numbers each "Add Tag" so a fresh new tag never reuses the last one.
 */
let current = null;
let newTagSeq = 0;

/** Register the open tag; returns the unregister function. `handle`: { dirtyRef, label, save, discard }. */
export function setOpenTag(handle) {
  current = handle;
  return () => {
    if (current === handle) current = null;
  };
}

/** The open tag if it has unsaved changes, else null. */
export const openTagWithChanges = () => (current?.dirtyRef.current ? current : null);

export const startNewTag = () => ++newTagSeq;
export const newTagSession = () => newTagSeq;
