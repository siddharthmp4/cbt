/* ==========================================================================
   Sarv Pariksha — ui helpers
   --------------------------------------------------------------------------
   Views render with template strings and attach behaviour by event
   delegation, which keeps the code short and the DOM cheap to rebuild.

   Every piece of user-authored text (question bodies, options, names) MUST
   pass through esc() before it reaches innerHTML — teacher input is
   untrusted and is stored in localStorage.
   ========================================================================== */

/* -------------------------------------------------------------- escaping */
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[&<>"']/g, (c) => ESC_MAP[c]);
}

/* -------------------------------------------------------------- icons */
const PATHS = {
  play: '<path d="M6 3.5v17l14-8.5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
  chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
  check: '<path d="M20 6.5 9.2 17.5 4 12.3"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  flag: '<path d="M4 22V3"/><path d="M4 4h11l-1.4 3.4L15 11H4"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  up: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  home: '<path d="m3 10.5 9-7.5 9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/><path d="M12 14v3M9 21h6M10 17h4l.6 4H9.4z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m2.5 6.5 9.5 6.5 9.5-6.5"/>',
  hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 8 5-3 5 3-1.5-8"/>',
  spark: '<path d="M12 2.5 14 9l6.5 2-6.5 2-2 6.5-2-6.5L3.5 11 10 9z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
};

export function icon(name, cls) {
  const d = PATHS[name] || PATHS.info;
  const filled = name === 'play' || name === 'flag' || name === 'spark';
  return (
    '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" ' +
    'fill="' + (filled ? 'currentColor' : 'none') + '" stroke="' + (filled ? 'none' : 'currentColor') +
    '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'
  );
}

/* -------------------------------------------------------------- formatting */
export function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? h + ':' + pad(m) + ':' + pad(r) : pad(m) + ':' + pad(r);
}

export function fmtDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60);
  if (m < 60) return m + 'm ' + (s % 60) + 's';
  return Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  const h = d.getHours();
  const ampm = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() +
    ', ' + h12 + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + ampm;
}

export function fmtRelative(ts) {
  if (!ts) return '—';
  const diff = Date.now() - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + ' min ago';
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return hrs + (hrs === 1 ? ' hour ago' : ' hours ago');
  const days = Math.round(hrs / 24);
  if (days < 7) return days + (days === 1 ? ' day ago' : ' days ago');
  return fmtDate(ts);
}

export function signed(n) {
  const v = Math.round(Number(n) * 100) / 100;
  return (v > 0 ? '+' : '') + v;
}

export const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');

/* ------------------------------------------------------------------ toasts */
let toastHost = null;

export function toast(message, kind) {
  if (!toastHost) {
    toastHost = document.createElement('div');
    toastHost.className = 'toasts';
    toastHost.setAttribute('role', 'status');
    toastHost.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastHost);
  }
  const el = document.createElement('div');
  el.className = 'toast toast-' + (kind || 'info');
  el.innerHTML = icon(kind === 'error' ? 'alert' : kind === 'success' ? 'check' : 'info') +
    '<span>' + esc(message) + '</span>';
  toastHost.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => {
    el.classList.remove('in');
    setTimeout(() => el.remove(), 260);
  }, kind === 'error' ? 5200 : 3200);
}

/* ------------------------------------------------------------------ modals */
let modalStack = [];

export function closeModal() {
  const top = modalStack.pop();
  if (!top) return;
  top.overlay.classList.remove('in');
  setTimeout(() => top.overlay.remove(), 200);
  document.body.classList.toggle('no-scroll', modalStack.length > 0);
}

export function closeAllModals() { while (modalStack.length) closeModal(); }

/*
 * openModal({ title, body, size, actions:[{label,kind,onClick,keepOpen}] })
 * `body` may be an HTML string. Returns the overlay element.
 */
export function openModal(opts) {
  const o = opts || {};
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML =
    '<div class="modal modal-' + (o.size || 'md') + '" role="dialog" aria-modal="true">' +
      '<div class="modal-head">' +
        '<h2>' + esc(o.title || '') + '</h2>' +
        '<button class="iconbtn" type="button" data-close aria-label="Close">' + icon('x') + '</button>' +
      '</div>' +
      '<div class="modal-body">' + (o.body || '') + '</div>' +
      (o.actions && o.actions.length
        ? '<div class="modal-foot">' + o.actions.map((a, i) =>
            '<button class="btn btn-' + (a.kind || 'ghost') + '" type="button" data-act="' + i + '">' +
            (a.icon ? icon(a.icon) : '') + esc(a.label) + '</button>').join('') + '</div>'
        : '') +
    '</div>';

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('in'));
  document.body.classList.add('no-scroll');

  const entry = { overlay };
  modalStack.push(entry);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close]')) {
      if (o.onClose) o.onClose();
      closeModal();
      return;
    }
    const act = e.target.closest('[data-act]');
    if (!act || !o.actions) return;
    const cfg = o.actions[Number(act.getAttribute('data-act'))];
    if (!cfg) return;
    const res = cfg.onClick ? cfg.onClick(overlay) : undefined;
    if (!cfg.keepOpen && res !== false) {
      if (o.onClose) o.onClose();
      closeModal();
    }
  });

  const focusable = overlay.querySelector('input,textarea,select,button.btn');
  if (focusable) setTimeout(() => focusable.focus(), 60);
  return overlay;
}

/* confirmDialog(...) resolves true/false instead of using callbacks. */
export function confirmDialog(opts) {
  const o = opts || {};
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };

    openModal({
      title: o.title || 'Are you sure?',
      size: 'sm',
      body: '<p class="modal-msg">' + (o.html || esc(o.message || '')) + '</p>',
      onClose: () => finish(false),
      actions: [
        { label: o.cancelLabel || 'Cancel', kind: 'ghost', onClick: () => finish(false) },
        {
          label: o.confirmLabel || 'Confirm',
          kind: o.danger ? 'danger' : 'primary',
          onClick: () => finish(true),
        },
      ],
    });
  });
}

/* ------------------------------------------------------- event delegation */
/* on(root, 'click', '[data-act]', handler) — one listener per action family. */
export function on(root, type, selector, handler) {
  const el = typeof root === 'string' ? document.querySelector(root) : root;
  if (!el) return () => {};
  const listener = (e) => {
    const target = e.target.closest(selector);
    if (target && el.contains(target)) handler(e, target);
  };
  el.addEventListener(type, listener);
  return () => el.removeEventListener(type, listener);
}

/* ------------------------------------------------------------- small bits */
export const $ = (sel, root) => (root || document).querySelector(sel);
export const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));

export function outcomePill(outcome) {
  const map = {
    correct: ['Correct', 'ok'],
    incorrect: ['Incorrect', 'bad'],
    unattempted: ['Unattempted', 'mute'],
  };
  const [label, kind] = map[outcome] || [outcome, 'mute'];
  return '<span class="pill pill-' + kind + '">' +
    (kind === 'ok' ? icon('check') : kind === 'bad' ? icon('x') : icon('left')) +
    esc(label) + '</span>';
}

export function progressBar(percent, kind) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0));
  return '<div class="bar"><span class="bar-fill bar-' + (kind || 'brand') + '" style="width:' + p + '%"></span></div>';
}
