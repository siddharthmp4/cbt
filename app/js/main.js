/* ==========================================================================
   Sarv Pariksha — app shell + router
   --------------------------------------------------------------------------
   Hash routing, so the whole platform is one static file with no rewrites
   and no server. Every view paints into #view and may return a cleanup
   callback, which runs before the next view mounts — that is how the runner's
   timer, key bindings and beforeunload guard are released.
   ========================================================================== */

import { init, getProfile, getActiveAttempt, remainingSec, storageSize } from './store.js';
import { esc, icon, fmtClock, on, $, closeAllModals } from './ui.js';
import { dashboard, examDetail, runner, result, history, notFound, askName } from './student.js';
import { teacher, builder, analyticsView } from './teacher.js';

const ROUTES = [
  { re: /^\/$/,                       view: () => dashboard,        tab: 'practice' },
  { re: /^\/exam\/([^/]+)$/,          view: (m) => (r) => examDetail(r, decodeURIComponent(m[1])), tab: 'practice' },
  { re: /^\/test\/([^/]+)$/,          view: (m) => (r) => runner(r, decodeURIComponent(m[1])),     tab: null, chromeless: true },
  { re: /^\/result\/([^/]+)$/,        view: (m) => (r) => result(r, decodeURIComponent(m[1])),     tab: 'results' },
  { re: /^\/history$/,                view: () => history,          tab: 'results' },
  { re: /^\/teacher$/,                view: () => teacher,          tab: 'teacher' },
  { re: /^\/builder(?:\/([^/]+))?$/,  view: (m) => (r) => builder(r, m[1] ? decodeURIComponent(m[1]) : null), tab: 'teacher' },
  { re: /^\/analytics\/([^/]+)$/,     view: (m) => (r) => analyticsView(r, decodeURIComponent(m[1])), tab: 'teacher' },
];

let destroy = null;
let lastPath = null;

function path() {
  const h = location.hash.replace(/^#/, '');
  return h === '' ? '/' : (h[0] === '/' ? h : '/' + h);
}

function shell() {
  const p = getProfile();
  const name = p.name || 'Guest';
  const initials = p.name ? p.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() : '?';
  return { name, initials };
}

function paintChrome(activeTab, chromeless) {
  const bar = $('#appbar');
  if (!bar) return;
  bar.hidden = !!chromeless;
  const { name, initials } = shell();
  const active = getActiveAttempt();

  bar.innerHTML =
    '<div class="wrap appbar-in">' +
      '<a class="brand" href="#/" aria-label="Sarv Pariksha — all papers">' +
        '<span class="brand-mark" aria-hidden="true">स</span>' +
        '<span class="brand-txt"><span class="brand-name">Sarv Pariksha</span>' +
          '<span class="brand-sub">Computer-Based Testing</span></span>' +
      '</a>' +
      '<nav class="tabs" aria-label="Sections">' +
        tab('practice', '#/', 'target', 'Practice') +
        tab('results', '#/history', 'chart', 'My results') +
        tab('teacher', '#/teacher', 'edit', 'Teacher') +
      '</nav>' +
      '<div class="appbar-right">' +
        (active
          ? '<a class="pill pill-warn" href="#/test/' + esc(active.id) + '" title="Paper in progress">' +
              icon('pause') + fmtClock(remainingSec(active)) + '</a>'
          : '') +
        '<button class="who" type="button" id="whoBtn" title="Change your name">' +
          '<span class="av">' + esc(initials) + '</span><span class="nm">' + esc(name) + '</span>' +
        '</button>' +
        '<a class="iconbtn" href="/" title="Documentation site" aria-label="Documentation site">' + icon('book') + '</a>' +
      '</div>' +
    '</div>';

  function tab(key, href, ic, label) {
    return '<a class="tab' + (activeTab === key ? ' active' : '') + '" href="' + href + '"' +
      (activeTab === key ? ' aria-current="page"' : '') + '>' + icon(ic) + '<span class="lbl">' + label + '</span></a>';
  }
}

/* `force` is for the cross-tab storage listener, where the route has not
   changed but the data behind it has. Without it, a duplicated hashchange
   (some browsers, and any manual dispatch) would mount the view twice and
   leave two live instances fighting over the same DOM. */
function render(force) {
  if (!force && lastPath !== null && lastPath === path()) return;
  lastPath = path();

  closeAllModals();
  if (typeof destroy === 'function') { try { destroy(); } catch (e) { console.error(e); } }
  destroy = null;

  const p = path();
  let match = null;

  for (const r of ROUTES) {
    const m = p.match(r.re);
    if (m) { match = { route: r, m }; break; }
  }

  const view = $('#view');
  if (!match) {
    lastPath = null;   /* let a later visit to the same bad path re-render */
    paintChrome(null, false);
    notFound(view, 'page');
    window.scrollTo(0, 0);
    return;
  }

  paintChrome(match.route.tab, match.route.chromeless);
  document.body.classList.toggle('in-runner', !!match.route.chromeless);

  try {
    const out = match.route.view(match.m)(view);
    if (typeof out === 'function') destroy = out;
  } catch (err) {
    lastPath = null;
    console.error('[router] view failed', err);
    view.innerHTML =
      '<div class="view"><div class="wrap"><div class="card"><div class="empty">' +
      '<div class="ico-wrap">' + icon('alert') + '</div>' +
      '<h3>Something went wrong rendering that screen</h3>' +
      '<p>' + esc(err && err.message ? err.message : String(err)) + '</p>' +
      '<a class="btn btn-primary" href="#/">' + icon('home') + '<span class="lbl">Back to papers</span></a>' +
      '</div></div></div></div>';
  }

  if (!match.route.chromeless) window.scrollTo(0, 0);
}

function boot() {
  init();

  /* The appbar clock ticks so a running paper stays visible from any screen. */
  setInterval(() => {
    const a = getActiveAttempt();
    const pill = $('#appbar .pill-warn');
    if (a && pill) pill.innerHTML = icon('pause') + fmtClock(remainingSec(a));
  }, 1000);

  /* Wrapped, not passed directly: the Event object would land in render()'s
     `force` parameter and defeat the duplicate-route guard. */
  window.addEventListener('hashchange', () => render());
  window.addEventListener('storage', (e) => {
    /* Another tab wrote to the store — repaint so both stay in agreement. */
    if (!e.key) return;
    render(true);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  render();

  const kb = storageSize();
  console.info(
    '%c Sarv Pariksha %c CBT platform ready — ' + (kb / 1024).toFixed(1) + ' KB stored locally ',
    'background:linear-gradient(140deg,#ff8a1f,#f0523f 52%,#5b3df5);color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:2px 6px',
    'background:#17151f;color:#fff;border-radius:0 4px 4px 0;padding:2px 6px'
  );
}

/* Delegated appbar wiring — the bar is repainted on every navigation, so a
   single listener on document survives all of it. */
on(document, 'click', '#whoBtn', () => askName());

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
