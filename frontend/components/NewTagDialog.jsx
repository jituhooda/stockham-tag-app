import { useEffect, useMemo, useState } from 'react';
import { apexApi } from '../lib/apexApi';
import { preloadMasterData, useMasterData } from '../hooks/useMasterData';
import { useApp } from '../state/AppContext';
import { divisionCodes, jobFields, jobInDivisions } from '../services/tagModel';
import { IconCheck, IconClose } from './icons';
import { ConfirmDialog, SearchSelect, Overlay } from './ui';

const JOBS_PAGE = 30;

/**
 * "Add Tag": pick the job, then ✓. The job must exist as a project in Autodesk Forma;
 * a missing project only produces a warning on the new tag page; the tag can still be created.
 * Every division's jobs are offered, the user's own divisions first; a job from another division asks Yes/No.
 */
export function NewTagDialog({ onCancel, onConfirm }) {
  const { divisions, refreshDivisions } = useApp();
  // The division is read again each time the dialog opens, so a change in eMachine applies at once.
  const [freshDivisions] = useState(() => refreshDivisions());
  const jobs = useMasterData('jobs');
  const [job, setJob] = useState(null);
  const [busy, setBusy] = useState(false);
  const [askOther, setAskOther] = useState(false);

  const options = useMemo(() => {
    const all = jobs.data.map((j, i) => ({ value: String(i), label: j.label, sub: [j.customerName, j.address].filter(Boolean).join(' · '), mine: jobInDivisions(j.division, divisions) }));
    return [...all.filter((o) => o.mine), ...all.filter((o) => !o.mine)];
  }, [jobs.data, divisions]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && !askOther && onCancel();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, askOther, onCancel]);

  const create = async () => {
    setBusy(true);
    const latest = (await freshDivisions) || divisions;
    setBusy(false);
    if (!jobInDivisions(job.row.division, latest)) setAskOther(true);
    else confirm();
  };

  const confirm = async () => {
    setAskOther(false);
    const row = job.row;
    setBusy(true);
    try {
      // Fresh job details + Forma check; the trade list is warmed for the Cost tab.
      const [result] = await Promise.all([apexApi.tags.prepareNew(row), preloadMasterData('trades')]);
      const fields = jobFields(row);
      for (const k of ['customerId', 'pmEmail', 'address']) if (result.details?.[k]) fields[k] = result.details[k];
      // The tag can be created either way; a warning is shown on the new tag page.
      const warning = result.error
        ? result.error.message
        : result.found ? '' : `Could not find project ${row.jobNo} in Autodesk Forma. Please contact the office.`;
      onConfirm(fields, warning);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay>
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label="New tag" aria-busy={busy}>
        <div className="field">
          <span className="field-label">Job</span>
          <SearchSelect
            value={job ? job.label : ''}
            options={options}
            pageSize={JOBS_PAGE}
            loading={jobs.loading}
            searchIcon
            disabled={busy}
            ariaLabel="Job"
            placeholder={jobs.error ? 'Jobs unavailable' : 'Search jobs'}
            onChange={(o) => setJob({ label: o.label, row: jobs.data[Number(o.value)] })}
          />
        </div>
        <div className="dialog__actions">
          <button className="dialog__btn dialog__btn--no" aria-label="Cancel" disabled={busy} onClick={onCancel}><IconClose size={36} /></button>
          <button className="dialog__btn dialog__btn--yes" aria-label="Create tag for this job" disabled={!job?.row || busy} onClick={create}>
            {busy ? <span className="dialog__spinner" role="status" aria-label="Checking project" /> : <IconCheck size={36} />}
          </button>
        </div>
      </div>
    </div>
    {askOther && (
      <ConfirmDialog
        text={`${job.row.jobNo} is in another division${job.row.division ? ` (${job.row.division.replace(/'\s*,\s*'/g, ', ')})` : ''}, not ${divisionCodes(divisions).join(', ') || 'yours'}. Create a tag for it anyway?`}
        yesLabel="Yes, create tag"
        busyLabel="Creating"
        onCancel={() => setAskOther(false)}
        onConfirm={confirm}
      />
    )}
    </Overlay>
  );
}
