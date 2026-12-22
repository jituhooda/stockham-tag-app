import { useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { IconAlert, IconBox, IconCalendar, IconChevronRight, IconDollar, IconMenu, IconPlus, IconUsers, IconWrench } from '../components/icons';
import { MenuDrawer } from '../components/MenuDrawer';
import { NewTagDialog } from '../components/NewTagDialog';
import { UnsavedChangesDialog } from '../components/UnsavedChangesDialog';
import { Banner, Logo, StatusPill } from '../components/ui';
import { openTagWithChanges, startNewTag } from '../lib/openTag';
import { tagPath } from '../routes/router';
import { NEW_TAG_ID } from '../services/tagModel';
import { useApp } from '../state/AppContext';
import { useTagList } from '../state/TagListContext';

const BASE_STATUSES = ['Draft', 'Submitted', 'Signed', 'Approved', 'Rejected'];

export function TagListPage() {
  const { config, user, settings } = useApp();
  const { items, loading, error, refresh } = useTagList();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [menu, setMenu] = useState(false);
  const [adding, setAdding] = useState(false);
  const [unsaved, setUnsaved] = useState(null);
  const navigate = useNavigate();

  const statuses = useMemo(() => [...new Set([...BASE_STATUSES, ...items.map((t) => t.status).filter(Boolean)])], [items]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((t) => {
      if (status !== 'All' && t.status.toLowerCase() !== status.toLowerCase()) return false;
      if (!needle) return true;
      return [t.tagNumber, t.jobName, t.jobNo, t.description].some((s) => (s || '').toLowerCase().includes(needle));
    });
  }, [items, q, status]);

  return (
    <div className="list-page">
      <header className="list-head">
        <div className="list-head__top">
          <Logo className="list-head__logo" />
          <div className="list-head__title">
            <h1>{config.branding.appTitle || 'Change Order Tags'}</h1>
            {config.branding.appSubtitle && <span>{config.branding.appSubtitle}</span>}
          </div>
          <button className="icon-btn" aria-label="Open menu" onClick={() => setMenu(true)}>
            <IconMenu size={28} />
          </button>
        </div>
        <div className="list-head__filters">
          <input className="pill-input" type="search" placeholder="Search Tags" aria-label="Search tags" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="pill-input pill-select" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option>All</option>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button
          className="add-tag"
          onClick={() => {
            const open = openTagWithChanges();
            if (open) setUnsaved(open);
            else setAdding(true);
          }}
        >
          <IconPlus size={22} /> Add Tag
        </button>
      </header>

      <div className="list-body">
        {error && (
          <Banner kind="error" action={<button className="link-btn" onClick={refresh}>Retry</button>}>
            <IconAlert size={18} /> Couldn’t load tags: {error}
          </Banner>
        )}
        {loading && !items.length && Array.from({ length: 3 }, (_, i) => <div key={i} className="tag-card skeleton" />)}
        {!loading && !error && !visible.length && (
          <p className="empty">{items.length ? 'No tags match your search.' : 'No tags yet. Tap “Add Tag” to create one.'}</p>
        )}
        <div className="tag-grid">
          {visible.map((t) => <TagCard key={t.id} tag={t} />)}
        </div>
      </div>

      <MenuDrawer open={menu} onClose={() => setMenu(false)} />
      {unsaved && (
        <UnsavedChangesDialog
          label={unsaved.label}
          action="create a new tag"
          onCancel={() => setUnsaved(null)}
          onDiscard={() => {
            unsaved.discard();
            setUnsaved(null);
            setAdding(true);
          }}
          onSave={async () => {
            if (!(await unsaved.save())) return false;
            setUnsaved(null);
            setAdding(true);
            return true;
          }}
        />
      )}
      {adding && (
        <NewTagDialog
          onCancel={() => setAdding(false)}
          onConfirm={(job, warning) => {
            setAdding(false);
            startNewTag();
            navigate(tagPath(NEW_TAG_ID), { state: { job: { ...job, createdBy: settings.employeeName || user.name }, warning } });
          }}
        />
      )}
    </div>
  );
}

function TagCard({ tag }) {
  return (
    <NavLink to={tagPath(tag.id)} className={({ isActive }) => `tag-card${isActive ? ' is-active' : ''}`}>
      <div className="tag-card__row">
        <span className="tag-card__num">{tag.tagNumber || '—'}</span>
        <StatusPill status={tag.status} />
        <IconChevronRight className="tag-card__chev" size={20} />
      </div>
      <div className="tag-card__job">
        <span>{tag.jobName || 'No job selected'}</span>
        {tag.jobNo && <span className="tag-card__jobno">{tag.jobNo}</span>}
      </div>
      {tag.description && <p className="tag-card__desc">{tag.description}</p>}
      <div className="tag-card__meta">
        <span title="Tag date"><IconCalendar size={18} />{tag.tagDate || '—'}</span>
        <span title="Labor"><IconUsers size={18} />{tag.counts.labor}</span>
        <span title="Materials"><IconBox size={18} />{tag.counts.material}</span>
        <span title="Equipment"><IconWrench size={18} />{tag.counts.equipment}</span>
        <span title="Expenses"><IconDollar size={18} />{tag.counts.expense}</span>
      </div>
    </NavLink>
  );
}
