/**
 * Shared UI building blocks: buttons, status pills, the searchable select,
 * toasts, the signature pad and the Crew Tag logo.
 */
import { createPortal } from 'react-dom';
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { IconCheck, IconCheckCircle, IconChevronDown, IconClose, IconSave, IconSearch } from './icons';

export const cx = (...c) => c.filter(Boolean).join(' ');

/* ---------------------------------------------------------------- Logo */

/** The Crew Tag logo (public/crew-tag-logo.png). */
export function Logo({ className }) {
  return <img className={cx('logo-img', className)} src="/crew-tag-logo.png" alt="Crew Tag" width="512" height="512" draggable="false" />;
}

/* ---------------------------------------------------------------- StatusPill */

export function StatusPill({ status }) {
  const key = status.toLowerCase().replace(/[^a-z]/g, '');
  return <span className={`status-pill status-pill--${key}`}>{status || 'Draft'}</span>;
}

/* ---------------------------------------------------------------- ActionBar */

export function ActionBar({ children }) {
  return <div className="action-bar">{children}</div>;
}

/** A small spinning ring for a button that is waiting on eMachine. It keeps turning under "reduce motion" (it is the only sign of progress). */
const ButtonSpinner = () => <span className="btn__spinner" aria-hidden="true" />;

export const SaveButton = ({ onClick, disabled, busy }) => (
  <button className="btn btn--dark" onClick={onClick} disabled={disabled || busy} aria-busy={busy || undefined}>
    {busy ? <ButtonSpinner /> : <IconSave size={20} />} {busy ? 'Saving…' : 'Save'}
  </button>
);

/** `progress` is what the work is doing right now ("Sending…"), shown while busy. */
export const SubmitButton = ({ onClick, disabled, busy, progress, label = 'Submit' }) => (
  <button className={cx('btn btn--dark btn--right', busy && 'is-busy')} onClick={onClick} disabled={disabled || busy} aria-busy={busy || undefined}>
    {busy ? <ButtonSpinner /> : <IconCheckCircle size={22} />}
    <span aria-live="polite">{busy ? progress || 'Working…' : label}</span>
  </button>
);

/* ---------------------------------------------------------------- SearchSelect */

const MAX_RESULTS = 200;

/**
 * Searchable dropdown. Search always covers every option; only `pageSize` rows are drawn at first and
 * the next batch is added when the list is scrolled to the bottom.
 */
export function SearchSelect({
  value, options, onChange, placeholder = 'Select…', searchIcon, loading, allowCustom, ariaLabel, className, disabled,
  pageSize = MAX_RESULTS,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(pageSize);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const listId = useId();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? options.filter((o) => o.label.toLowerCase().includes(q) || o.sub?.toLowerCase().includes(q))
      : options;
    return { total: list.length, rows: list.slice(0, shown) };
  }, [options, query, shown]);

  const onListScroll = (e) => {
    const el = e.currentTarget;
    if (filtered.total > shown && el.scrollTop + el.clientHeight >= el.scrollHeight - 40) setShown((n) => n + pageSize);
  };

  const custom =
    allowCustom && query.trim() && !options.some((o) => o.label.toLowerCase() === query.trim().toLowerCase())
      ? { value: query.trim(), label: query.trim() }
      : null;
  const items = custom ? [...filtered.rows, { ...custom, custom: true }] : filtered.rows;

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target )) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  useEffect(() => {
    setActive(0);
    setShown(pageSize);
  }, [query, open, pageSize]);

  const choose = (o, e) => {
    // Inside a <label>, the click would be forwarded to the input, refocusing it and reopening the list.
    e?.preventDefault();
    e?.stopPropagation();
    onChange({ value: o.value, label: o.label, sub: o.sub });
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      if (active + 1 >= items.length - 1 && filtered.total > shown) setShown((n) => n + pageSize);
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && items[active]) {
        e.preventDefault();
        choose(items[active]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  };

  return (
    <div ref={wrapRef} className={cx('combo', open && 'combo--open', disabled && 'combo--disabled', className)}>
      <div className="combo__control" onClick={() => !disabled && inputRef.current?.focus()}>
        {searchIcon && <IconSearch className="combo__search" size={20} />}
        <input
          ref={inputRef}
          className="combo__input"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          disabled={disabled}
          value={open ? query : value}
          placeholder={open ? value || placeholder : placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKey}
        />
        <IconChevronDown className="combo__chev" size={18} />
      </div>
      {open && (
        <ul className="combo__list" id={listId} role="listbox" onScroll={onListScroll}>
          {loading && !options.length && <li className="combo__empty">Loading…</li>}
          {!loading && !items.length && <li className="combo__empty">No matches</li>}
          {items.map((o, i) => (
            <li
              key={`${o.value}-${i}`}
              role="option"
              aria-selected={o.label === value}
              className={cx('combo__opt', i === active && 'is-active', o.label === value && 'is-selected')}
              onPointerEnter={() => setActive(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={(e) => choose(o, e)}
            >
              {o.custom ? <>Use “<strong>{o.label}</strong>”</> : o.label}
              {o.sub && <span className="combo__sub">{o.sub}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Overlay */

/**
 * Draws pop-ups (dialogs, menus, the photo editor and viewer) straight on <body>. Inside the page layout they
 * would be stuck under sticky bars: the tab area is its own stacking layer, so no z-index could lift them above it.
 */
export function Overlay({ children }) {
  return createPortal(children, document.body);
}

/* ---------------------------------------------------------------- Confirm */

/** Centered yes/no question with ✗ and ✓ (Esc cancels). `onConfirm` may be async; the dialog waits for it. */
export function ConfirmDialog({ text, onCancel, onConfirm, yesLabel = 'Yes, delete', busyLabel = 'Deleting' }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);
  const yes = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Overlay>
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <div className="dialog dialog--confirm" role="alertdialog" aria-modal="true" aria-label={text} aria-busy={busy}>
        <p className="dialog__text">{text}</p>
        <div className="dialog__actions">
          <button className="dialog__btn dialog__btn--no" aria-label="No" disabled={busy} onClick={onCancel}><IconClose size={36} /></button>
          <button className="dialog__btn dialog__btn--yes" aria-label={yesLabel} disabled={busy} onClick={yes}>
            {busy ? <span className="dialog__spinner" role="status" aria-label={busyLabel} /> : <IconCheck size={36} />}
          </button>
        </div>
      </div>
    </div>
    </Overlay>
  );
}

/* ---------------------------------------------------------------- Alert */

/** Centered message with a single OK button (Esc also closes it). */
export function AlertDialog({ text, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <Overlay>
      <div className="alert-backdrop">
        <div className="alert" role="alertdialog" aria-modal="true" aria-label="Notice">
          <p>{text}</p>
          <button className="alert__ok" autoFocus onClick={onClose}>OK</button>
        </div>
      </div>
    </Overlay>
  );
}

/* ---------------------------------------------------------------- Toast */

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(undefined);
  const show = useCallback((msg, kind = 'ok') => {
    window.clearTimeout(timer.current);
    setToast({ msg, kind });
    timer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-host" aria-live="polite">
        {toast && <div className={cx('toast', `toast--${toast.kind}`)}>{toast.msg}</div>}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ---------------------------------------------------------------- SignaturePad */

/** Pointer-driven signature canvas; emits a PNG data URL after each stroke. */
export function SignaturePad({ value, onChange, disabled }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const last = useRef(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  // Size the backing store to the element (and DPR), redrawing the saved image.
  useEffect(() => {
    const canvas = canvasRef.current;
    const fit = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#3a3a3a';
      paint(valueRef.current);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();
    return () => ro.disconnect();
  }, []);

  // Repaint when cleared or loaded from outside.
  useEffect(() => {
    if (!drawing.current) paint(value);
  }, [value]);

  function paint(src) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, width, height);
    if (!src) return;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, width, height);
    img.src = src;
  }

  const pos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <canvas
      ref={canvasRef}
      className={`sig-pad${disabled ? ' is-disabled' : ''}`}
      aria-label="Signature area"
      role="img"
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drawing.current = true;
        last.current = pos(e);
        const ctx = e.currentTarget.getContext('2d');
        ctx.beginPath();
        ctx.arc(last.current.x, last.current.y, 1, 0, Math.PI * 2);
        ctx.fillStyle = '#3a3a3a';
        ctx.fill();
      }}
      onPointerMove={(e) => {
        if (!drawing.current || !last.current) return;
        const ctx = e.currentTarget.getContext('2d');
        const p = pos(e);
        ctx.beginPath();
        ctx.moveTo(last.current.x, last.current.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        last.current = p;
      }}
      onPointerUp={(e) => {
        if (!drawing.current) return;
        drawing.current = false;
        last.current = null;
        onChange(e.currentTarget.toDataURL('image/png'));
      }}
      onPointerCancel={() => {
        drawing.current = false;
        last.current = null;
      }}
    />
  );
}

/* ---------------------------------------------------------------- Banner / Spinner */

export function Banner({ kind = 'info', children, action }) {
  return (
    <div className={`banner banner--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {action}
    </div>
  );
}

export const Spinner = ({ label = 'Loading…' }) => (
  <div className="spinner" role="status">
    <span className="spinner__dot" aria-hidden="true" />
    {label}
  </div>
);
