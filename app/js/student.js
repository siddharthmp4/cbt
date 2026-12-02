/* ==========================================================================
   Sarv Pariksha — student views
   --------------------------------------------------------------------------
   dashboard · examDetail · runner · result · history

   Each view is a plain function (root, params) that paints into #view and
   returns an optional cleanup callback. The router calls that callback before
   mounting the next view, which is how the runner's timer, key bindings and
   beforeunload guard get torn down without leaking.
   ========================================================================== */

import {
  getExams, getExam, getPaper, examStats, getProfile, setProfile,
  startAttempt, getActiveAttempt, getAttempt, attemptView, remainingSec, elapsedSec,
  setResponse, clearResponse, toggleFlag, markVisited, addQuestionTime, flush,
  submitAttempt, getResult, getSubmittedAttempts, getAttempts, deleteAttempt,
  getQuestion, ATTEMPT_STATES as S,
} from './store.js';
import {
  esc, icon, fmtClock, fmtDuration, fmtDate, fmtRelative, signed, plural,
  toast, openModal, confirmDialog, closeModal, on, $, $$, progressBar,
} from './ui.js';

const LETTERS = ['A', 'B', 'C', 'D'];

/* ============================================================ exam card */
function examCard(exam) {
  const st = examStats(exam.id);
  const attempts = getSubmittedAttempts().filter((a) => a.examId === exam.id);
  const best = attempts.length ? Math.max(...attempts.map((a) => a.result ? a.result.score : 0)) : null;

  return (
    '<article class="exam" data-type="' + esc(exam.examType) + '">' +
      '<div class="exam-top">' +
        '<span class="exam-badge" title="' + esc(exam.examType) + '">' + esc(exam.examType.slice(0, 4)) + '</span>' +
        '<div style="min-width:0">' +
          '<p class="etype">' + esc(exam.examType) + (exam.custom ? ' · Your paper' : '') + '</p>' +
          '<h3>' + esc(exam.title) + '</h3>' +
        '</div>' +
      '</div>' +
      (exam.description ? '<p>' + esc(exam.description) + '</p>' : '') +
      '<div class="exam-facts">' +
        '<span class="fact">' + icon('hash') + st.questions + ' Qs</span>' +
        '<span class="fact">' + icon('clock') + exam.durationMin + ' min</span>' +
        '<span class="fact">' + icon('layers') + st.sections + (st.sections === 1 ? ' section' : ' sections') + '</span>' +
        (st.numerical ? '<span class="fact">' + icon('edit') + st.numerical + ' numerical</span>' : '') +
      '</div>' +
      '<div class="exam-marking">' +
        '<span>Correct <b>' + signed(exam.marking.correct) + '</b></span>' +
        '<span class="neg">Wrong <b>' + signed(exam.marking.incorrect) + '</b></span>' +
        '<span>Max <b>' + st.totalMarks + '</b></span>' +
        '<span>~' + st.perQuestion + 's / question</span>' +
      '</div>' +
      '<div class="exam-foot">' +
        '<a class="btn btn-primary" href="#/exam/' + esc(exam.id) + '">' + icon('play') +
          '<span class="lbl">' + (attempts.length ? 'Attempt again' : 'Start test') + '</span></a>' +
        (attempts.length
          ? '<a class="btn btn-ghost" href="#/history" title="Best score ' + best + ' / ' + st.totalMarks + '">' +
              icon('trophy') + '<span class="lbl">' + best + '</span></a>'
          : '') +
      '</div>' +
    '</article>'
  );
}

/* ============================================================== dashboard */
export function dashboard(root) {
  const exams = getExams();
  const profile = getProfile();
  const done = getSubmittedAttempts();
  const active = getActiveAttempt();

  const totalQs = done.reduce((n, a) => n + (a.result ? a.result.total : 0), 0);
  const totalCorrect = done.reduce((n, a) => n + (a.result ? a.result.correct : 0), 0);
  const bestPct = done.length ? Math.max(...done.map((a) => (a.result ? a.result.percent : 0))) : 0;
  const avgAcc = done.length
    ? Math.round(done.reduce((n, a) => n + (a.result ? a.result.accuracy : 0), 0) / done.length * 10) / 10
    : 0;
  const timeSpent = done.reduce((n, a) => n + (a.result ? a.result.timeSpent : 0), 0);

  const name = profile.name || '';
  const initials = name ? name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() : '?';

  root.innerHTML =
    '<div class="view"><div class="wrap">' +

      '<div class="vhead">' +
        '<div>' +
          '<p class="kicker">परीक्षा सबकी, तैयारी पक्की</p>' +
          '<h1 class="vtitle">' + (name ? 'Welcome back, ' + esc(name.split(' ')[0]) : 'Choose a paper') + '</h1>' +
          '<p class="vsub">' +
            (done.length
              ? 'You have sat ' + plural(done.length, 'paper') + ' so far. Pick up where you left off, or start something new.'
              : 'Pick any paper below to begin. The sample test takes twelve minutes and shows you every part of the interface.') +
          '</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="btn btn-ghost" type="button" data-act="name">' + icon('user') +
            '<span class="lbl">' + (name ? 'Change name' : 'Set your name') + '</span></button>' +
          '<a class="btn btn-ghost" href="#/history">' + icon('chart') + '<span class="lbl">My results</span></a>' +
        '</div>' +
      '</div>' +

      (active
        ? '<div class="resume">' +
            '<span class="resume-ico">' + icon('pause') + '</span>' +
            '<span class="resume-txt">' +
              '<strong>You have a paper in progress</strong>' +
              '<span>' + esc(active.examTitle) + ' · ' + fmtClock(remainingSec(active)) + ' left · your responses are saved</span>' +
            '</span>' +
            '<a class="btn btn-warn" href="#/test/' + esc(active.id) + '">' + icon('play') + '<span class="lbl">Resume</span></a>' +
            '<button class="btn btn-quiet btn-sm" type="button" data-act="discard">' + icon('trash') + '</button>' +
          '</div>'
        : '') +

      (done.length
        ? '<div class="grid g-stats" style="margin-bottom:28px">' +
            stat('target', 'Papers taken', done.length, plural(exams.length, 'paper') + ' available', 'brand') +
            stat('check', 'Questions answered', totalCorrect, 'of ' + totalQs + ' attempted', 'ok') +
            stat('trophy', 'Best score', Math.round(bestPct) + '%', 'across all papers', 'warn') +
            stat('spark', 'Average accuracy', avgAcc + '%', 'correct ÷ attempted', '') +
            stat('clock', 'Time on papers', fmtDuration(timeSpent), 'total', '') +
          '</div>'
        : '') +

      '<h2 class="section-title">' + icon('book') + 'Question bank' +
        '<span class="count">' + exams.length + ' papers</span></h2>' +
      '<div class="grid g-exams">' + exams.map(examCard).join('') + '</div>' +

      '<div style="margin-top:34px" class="card card-pad">' +
        '<div style="display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap">' +
          '<span class="resume-ico" style="background:color-mix(in srgb,var(--indigo) 12%,transparent);color:var(--indigo)">' + icon('info') + '</span>' +
          '<div style="flex:1 1 260px;min-width:0">' +
            '<strong style="font-size:14.5px">How marking works here</strong>' +
            '<p style="margin:5px 0 0;font-size:13.4px;color:var(--fg-muted);line-height:1.6">' +
              'Each paper carries its own scheme. JEE and NEET use +4 / −1. The UPSC paper uses +2 / −0.67, ' +
              'which is why skipping beats guessing there. Numerical questions are scored against a tolerance, ' +
              'so 5.5 and 5.50 both count.' +
            '</p>' +
          '</div>' +
          '<a class="btn btn-ghost btn-sm" href="#/teacher">' + icon('edit') + '<span class="lbl">Teacher mode</span></a>' +
        '</div>' +
      '</div>' +

    '</div></div>';

  on(root, 'click', '[data-act="name"]', () => askName());
  on(root, 'click', '[data-act="discard"]', async () => {
    const a = getActiveAttempt();
    if (!a) return;
    const ok = await confirmDialog({
      title: 'Discard paper in progress?',
      message: 'Your saved responses for “' + a.examTitle + '” will be thrown away. This cannot be undone.',
      confirmLabel: 'Discard', danger: true,
    });
    if (ok) { deleteAttempt(a.id); toast('Paper discarded', 'success'); render(root); }
  });
}

function render(root) { dashboard(root); }

function stat(ic, label, value, sub, tone) {
  return '<div class="stat' + (tone ? ' t-' + tone : '') + '">' +
    '<div class="lbl">' + icon(ic) + esc(label) + '</div>' +
    '<div class="val">' + esc(value) + '</div>' +
    (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') +
  '</div>';
}

export function askName() {
  const cur = getProfile().name || '';
  openModal({
    title: 'Your name',
    size: 'sm',
    body:
      '<p class="modal-msg" style="margin-bottom:14px">This appears on your results and certificates. You can change it any time.</p>' +
      '<div class="field"><label for="nm">Full name</label>' +
      '<input class="inp" id="nm" type="text" maxlength="48" autocomplete="name" placeholder="e.g. Siddharth Kumar" value="' + esc(cur) + '">' +
      '<span class="hint">Stored only in this browser.</span></div>',
    actions: [
      { label: 'Cancel', kind: 'ghost' },
      {
        label: 'Save', kind: 'primary', icon: 'check',
        onClick: (overlay) => {
          const v = (overlay.querySelector('#nm').value || '').trim();
          setProfile({ name: v });
          toast(v ? 'Name saved' : 'Name cleared', 'success');
          const view = document.getElementById('view');
          if (view && location.hash.replace('#', '') === '/' ) dashboard(view);
        },
      },
    ],
  });
  setTimeout(() => { const i = document.getElementById('nm'); if (i) { i.focus(); i.select(); } }, 70);
}

/* ============================================================= exam detail */
export function examDetail(root, examId) {
  const exam = getExam(examId);
  if (!exam) { notFound(root, 'exam'); return; }
  const st = examStats(exam.id);
  const paper = getPaper(exam.id);

  const bySection = exam.sections.map((s) => ({
    name: s.name,
    n: s.questionIds.length,
    mcq: s.questionIds.filter((q) => (getQuestion(q) || {}).type === 'mcq').length,
  }));

  root.innerHTML =
    '<div class="view"><div class="wrap" style="max-width:820px">' +
      '<a class="btn btn-quiet btn-sm" href="#/" style="margin-bottom:14px">' + icon('left') + '<span class="lbl">All papers</span></a>' +

      '<div class="card">' +
        '<div class="card-pad" style="border-bottom:1px solid var(--line)">' +
          '<p class="etype" style="color:var(--coral);font-size:11.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;margin:0 0 5px">' +
            esc(exam.examType) + ' · ' + esc(exam.difficulty) + '</p>' +
          '<h1 class="vtitle">' + esc(exam.title) + '</h1>' +
          (exam.description ? '<p class="vsub">' + esc(exam.description) + '</p>' : '') +
        '</div>' +

        '<div class="card-pad">' +
          '<div class="grid g-stats" style="margin-bottom:22px">' +
            stat('hash', 'Questions', st.questions, st.numerical ? st.numerical + ' numerical' : 'all MCQ', 'brand') +
            stat('clock', 'Duration', exam.durationMin + ' min', '~' + st.perQuestion + 's each', '') +
            stat('layers', 'Sections', st.sections, bySection.map((s) => s.name).join(', '), '') +
            stat('trophy', 'Max marks', st.totalMarks, signed(exam.marking.correct) + ' / ' + signed(exam.marking.incorrect), 'ok') +
          '</div>' +

          '<h3 class="section-title">' + icon('list') + 'Section breakdown</h3>' +
          '<div class="tbl-scroll card" style="margin-bottom:22px"><table class="tbl tbl-mini"><thead><tr>' +
            '<th>Section</th><th class="num">Questions</th><th class="num">MCQ</th><th class="num">Numerical</th><th class="num">Max marks</th>' +
          '</tr></thead><tbody>' +
            bySection.map((s) => '<tr><td style="font-weight:700">' + esc(s.name) + '</td>' +
              '<td class="num">' + s.n + '</td><td class="num">' + s.mcq + '</td>' +
              '<td class="num">' + (s.n - s.mcq) + '</td>' +
              '<td class="num">' + (s.n * exam.marking.correct) + '</td></tr>').join('') +
          '</tbody></table></div>' +

          '<h3 class="section-title">' + icon('alert') + 'Instructions</h3>' +
          '<ol class="instr">' + (exam.instructions.length ? exam.instructions : [
            'The clock starts as soon as you begin and cannot be paused.',
            'Responses are saved automatically in this browser.',
            'The paper auto-submits when time runs out.',
          ]).map((t, i) => '<li><span class="n">' + (i + 1) + '</span><span>' + esc(t) + '</span></li>').join('') + '</ol>' +

          '<div class="notice" style="margin-top:20px">' + icon('info') +
            '<span>The timer runs on wall-clock time, so closing the tab does not pause it. ' +
            'If you leave and come back after time is up, the paper is scored with whatever you had saved.</span></div>' +
        '</div>' +

        '<div class="card-pad" style="border-top:1px solid var(--line);display:flex;gap:10px;flex-wrap:wrap">' +
          '<button class="btn btn-primary btn-lg" type="button" data-act="begin" style="flex:1 1 220px">' +
            icon('play') + '<span class="lbl">Begin test · ' + exam.durationMin + ' min</span></button>' +
          '<a class="btn btn-ghost btn-lg" href="#/history">' + icon('chart') + '<span class="lbl">Past attempts</span></a>' +
        '</div>' +
      '</div>' +
    '</div></div>';

  on(root, 'click', '[data-act="begin"]', () => beginExam(exam.id, paper.length));
}

function beginExam(examId, qCount) {
  const active = getActiveAttempt();
  if (active && active.examId !== examId) {
    openModal({
      title: 'Another paper is running',
      size: 'sm',
      body: '<p class="modal-msg">You still have <b>' + esc(active.examTitle) + '</b> in progress with ' +
        fmtClock(remainingSec(active)) + ' left. Only one paper can be live at a time — starting this one ' +
        'submits the other with whatever is saved.</p>',
      actions: [
        { label: 'Go back', kind: 'ghost' },
        { label: 'Resume that one', kind: 'ghost', icon: 'play', onClick: () => { location.hash = '#/test/' + active.id; } },
        { label: 'Start this paper', kind: 'danger', icon: 'check', onClick: () => launch(examId) },
      ],
    });
    return;
  }

  openModal({
    title: 'Ready to begin?',
    size: 'sm',
    body:
      '<p class="modal-msg" style="margin-bottom:16px">' + qCount + ' questions. The timer starts immediately and cannot be paused.</p>' +
      '<div class="field"><label for="sn">Your name <span class="req">*</span></label>' +
      '<input class="inp" id="sn" type="text" maxlength="48" autocomplete="name" placeholder="e.g. Siddharth Kumar" value="' +
        esc(getProfile().name || '') + '">' +
      '<span class="hint">Shown on your result and certificate.</span></div>',
    actions: [
      { label: 'Cancel', kind: 'ghost' },
      {
        label: 'Start now', kind: 'primary', icon: 'play', keepOpen: true,
        onClick: (overlay) => {
          const nm = (overlay.querySelector('#sn').value || '').trim();
          if (!nm) {
            const inp = overlay.querySelector('#sn');
            inp.style.borderColor = 'var(--red)';
            inp.focus();
            toast('Please enter your name first', 'error');
            return false;
          }
          closeModal();
          launch(examId, nm);
        },
      },
    ],
  });
  setTimeout(() => { const i = document.getElementById('sn'); if (i) { i.focus(); i.select(); } }, 70);
}

function launch(examId, name) {
  try {
    const attempt = startAttempt(examId, name);
    location.hash = '#/test/' + attempt.id;
  } catch (err) {
    toast(err.message || 'Could not start the paper', 'error');
  }
}

/* ================================================================== runner */
export function runner(root, attemptId) {
  const base = getAttempt(attemptId);
  if (!base) { notFound(root, 'attempt'); return; }
  if (base.status === 'submitted') { location.hash = '#/result/' + attemptId; return; }
  if (remainingSec(base) <= 0) {
    submitAttempt(attemptId, { auto: true, reason: 'time-up' });
    toast('Time was up — your paper has been submitted', 'info');
    location.hash = '#/result/' + attemptId;
    return;
  }

  const exam = getExam(base.examId);
  const paper = getPaper(base.examId);
  if (!exam || !paper.length) { notFound(root, 'paper'); return; }
  const total = paper.length;

  /* Local UI state ---------------------------------------------------- */
  let idx = firstUnanswered(base, paper);
  let clockTick = null, timeTick = null, tickCount = 0;
  let timeOn = paper[idx] ? paper[idx].id : null;
  let timeSince = Date.now();

  const secOf = (i) => paper[i].sectionId;
  const secIndex = (i) => exam.sections.findIndex((s) => s.id === secOf(i));

  /* Shell ------------------------------------------------------------- */
  root.innerHTML =
    '<div class="runner" id="runner">' +
      '<div class="runner-bar">' +
        '<div class="runner-id">' +
          '<div class="t">' + esc(exam.title) + '</div>' +
          '<div class="s"><span>' + esc(getProfile().name || base.studentName) + '</span>' +
            '<span>·</span><span>' + total + ' questions</span>' +
            '<span>·</span><span>' + signed(exam.marking.correct) + ' / ' + signed(exam.marking.incorrect) + '</span></div>' +
        '</div>' +
        '<div class="timer" id="timer" role="timer" aria-live="off">' + icon('clock') +
          '<div><div class="tv" id="tv">' + fmtClock(remainingSec(base)) + '</div><div class="tl">Time left</div></div>' +
        '</div>' +
        '<button class="btn btn-ghost pal-toggle" type="button" id="palToggle" aria-expanded="false">' + icon('grid') + '</button>' +
        '<button class="btn btn-solid btn-sm" type="button" id="submitBtn">' + icon('check') + '<span class="lbl">Submit</span></button>' +
      '</div>' +

      '<div class="runner-body">' +
        '<div class="qpane" id="qpane"></div>' +
        '<aside class="ppane" id="ppane" aria-label="Question palette"></aside>' +
      '</div>' +
    '</div>';

  const qpane = $('#qpane', root);
  const ppane = $('#ppane', root);

  /* ---- question pane ---- */
  function paintQuestion() {
    const a = getAttempt(attemptId);
    const q = paper[idx];
    markVisited(attemptId, q.id);
    const view = attemptView(attemptId);
    const resp = a.responses[q.id];
    const flagged = !!a.flags[q.id];
    const qn = idx + 1;

    const sectionTabs = exam.sections.map((s, si) => {
      const firstIdx = paper.findIndex((p) => p.sectionId === s.id);
      return '<button class="sectab' + (si === secIndex(idx) ? ' active' : '') + '" type="button" data-goto="' + firstIdx + '">' +
        esc(s.name) + '</button>';
    }).join('');

    const body = q.type === 'numerical'
      ? '<div class="numbox">' +
          '<input class="inp" id="numIn" type="text" inputmode="decimal" autocomplete="off" ' +
            'placeholder="Type your answer" aria-label="Your numerical answer" value="' + esc(resp == null ? '' : resp) + '">' +
          (q.unit ? '<span class="numhint">in ' + esc(q.unit) + '</span>' : '') +
          '<span class="numhint">Accepted within ±' + (q.tolerance || 0) + '</span>' +
        '</div>'
      : '<ul class="qopts" role="radiogroup" aria-label="Answer choices">' +
          q.options.map((opt, oi) =>
            '<li><label class="qopt' + (Number(resp) === oi ? ' sel' : '') + '">' +
              '<input type="radio" name="opt" value="' + oi + '"' + (Number(resp) === oi ? ' checked' : '') + '>' +
              '<span class="key">' + LETTERS[oi] + '</span>' +
              '<span class="val">' + esc(opt) + '</span>' +
            '</label></li>').join('') +
        '</ul>';

    qpane.innerHTML =
      '<div class="sectabs">' + sectionTabs + '</div>' +
      '<div class="qmeta">' +
        '<span class="qnum">Q' + qn + '</span>' +
        '<span class="pill pill-brand">' + icon('layers') + esc(q.sectionName) + '</span>' +
        (q.topic ? '<span class="pill">' + icon('book') + esc(q.topic) + '</span>' : '') +
        '<span class="pill">' + icon('spark') + esc(q.difficulty) + '</span>' +
        '<span class="pill" style="margin-left:auto">' + icon('target') +
          (q.type === 'numerical' ? 'Numerical' : 'Single correct') + '</span>' +
      '</div>' +
      '<p class="qtext">' + esc(q.text) + '</p>' +
      body +
      '<div class="qactions">' +
        '<button class="btn btn-ghost btn-sm" type="button" data-nav="clear"' + (resp == null || resp === '' ? ' disabled' : '') + '>' +
          icon('x') + '<span class="lbl">Clear</span></button>' +
        '<button class="btn ' + (flagged ? 'btn-warn' : 'btn-ghost') + ' btn-sm" type="button" data-nav="flag">' +
          icon('flag') + '<span class="lbl">' + (flagged ? 'Flagged' : 'Mark for review') + '</span></button>' +
        '<span class="spacer"></span>' +
        '<div class="qnav">' +
          '<button class="btn btn-ghost btn-sm" type="button" data-nav="prev"' + (idx === 0 ? ' disabled' : '') + '>' +
            icon('left') + '<span class="lbl">Prev</span></button>' +
          '<button class="btn btn-primary btn-sm" type="button" data-nav="savenext">' +
            icon('right') + '<span class="lbl">' + (idx === total - 1 ? 'Save' : 'Save & Next') + '</span></button>' +
        '</div>' +
      '</div>';

    qpane.scrollTop = 0;
    paintPalette(view);

    const numIn = $('#numIn', qpane);
    if (numIn) {
      numIn.addEventListener('input', () => {
        setResponse(attemptId, q.id, numIn.value);
        paintPalette(attemptView(attemptId));
      });
      numIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(1); });
    }
  }

  /* ---- palette ---- */
  function paintPalette(view) {
    const counts = { answered: 0, 'not-answered': 0, marked: 0, 'answered-marked': 0, 'not-visited': 0 };
    view.questionIds.forEach((qid) => { counts[view.states[qid]]++; });
    const answeredTotal = counts.answered + counts['answered-marked'];

    ppane.innerHTML =
      '<div class="legend">' +
        lg('answered', 'Answered', counts.answered) +
        lg('not-answered', 'Skipped / not answered', counts['not-answered']) +
        lg('marked', 'Marked for review', counts.marked) +
        lg('answered-marked', 'Answered & marked', counts['answered-marked']) +
        lg('not-visited', 'Not visited', counts['not-visited']) +
      '</div>' +
      exam.sections.map((s) => {
        const startIdx = paper.findIndex((p) => p.sectionId === s.id);
        const cells = paper.map((q, i) => q.sectionId === s.id
          ? '<button class="pbtn' + (i === idx ? ' cur' : '') + '" type="button" data-s="' + view.states[q.id] + '" ' +
            'data-goto="' + i + '" aria-label="Question ' + (i + 1) + ', ' + pretty(view.states[q.id]) + '">' + (i + 1) + '</button>'
          : '').join('');
        return '<div class="pal-sec"><div class="pal-lbl"><span>' + esc(s.name) + '</span>' +
          '<span>' + s.questionIds.length + ' Qs</span></div>' +
          '<div class="pal-grid">' + cells + '</div></div>';
      }).join('') +
      '<div class="pal-prog">' +
        '<div class="row"><span>Attempted</span><b>' + answeredTotal + ' / ' + total + '</b></div>' +
        progressBar(Math.round((answeredTotal / total) * 100), answeredTotal === total ? 'ok' : 'brand') +
        '<div class="row" style="margin-top:12px"><span>Flagged</span><b>' + (counts.marked + counts['answered-marked']) + '</b></div>' +
      '</div>';
  }

  const lg = (k, label, n) =>
    '<div class="lg"><span class="sw ' + k + '"></span><span>' + label + '</span><span class="n">' + n + '</span></div>';

  const pretty = (s) => ({
    answered: 'answered', 'not-answered': 'not answered', marked: 'marked for review',
    'answered-marked': 'answered and marked', 'not-visited': 'not visited',
  })[s] || s;

  /* ---- navigation ---- */
  function goto(i, { flushTime = true } = {}) {
    if (i < 0 || i >= total) return;
    if (flushTime) commitTime();
    idx = i;
    timeOn = paper[idx].id;
    timeSince = Date.now();
    paintQuestion();
  }
  const go = (d) => goto(Math.min(total - 1, Math.max(0, idx + d)));

  function commitTime() {
    if (!timeOn) return;
    const sec = Math.max(0, Math.round((Date.now() - timeSince) / 1000));
    if (sec > 0) { addQuestionTime(attemptId, timeOn, sec); timeSince = Date.now(); flush(attemptId); }
  }

  /* ---- clock ---- */
  function paintClock() {
    const a = getAttempt(attemptId);
    if (!a) return;
    const left = remainingSec(a);
    const tv = $('#tv', root), box = $('#timer', root);
    if (tv) tv.textContent = fmtClock(left);
    if (box) {
      box.classList.toggle('warn', left <= 300 && left > 60);
      box.classList.toggle('crit', left <= 60);
    }
    if (left <= 0) finish(true);
  }

  function finish(auto) {
    commitTime();
    stopTicking();
    submitAttempt(attemptId, { auto: !!auto, reason: auto ? 'time-up' : 'manual' });
    if (auto) toast('Time up — paper submitted automatically', 'info');
    location.hash = '#/result/' + attemptId;
  }

  function stopTicking() {
    if (clockTick) { clearInterval(clockTick); clockTick = null; }
    if (timeTick) { clearInterval(timeTick); timeTick = null; }
    window.removeEventListener('beforeunload', guard);
    document.removeEventListener('keydown', onKey);
  }

  /* ---- submit ---- */
  function askSubmit() {
    const view = attemptView(attemptId);
    const c = { answered: 0, flagged: 0, unseen: 0 };
    view.questionIds.forEach((qid) => {
      const s = view.states[qid];
      if (s === S.ANSWERED || s === S.ANSWERED_MARKED) c.answered++;
      if (s === S.MARKED || s === S.ANSWERED_MARKED) c.flagged++;
      if (s === S.NOT_VISITED) c.unseen++;
    });

    openModal({
      title: 'Submit this paper?',
      body:
        '<p class="modal-msg" style="margin-bottom:16px">Once you submit you cannot change any answer.</p>' +
        '<div class="grid g-stats" style="margin-bottom:18px">' +
          stat('check', 'Answered', c.answered, 'of ' + total, 'ok') +
          stat('flag', 'Flagged', c.flagged, 'marked for review', 'warn') +
          stat('eye', 'Never opened', c.unseen, 'will score 0', 'bad') +
          stat('clock', 'Time used', fmtDuration(elapsedSec(view)), fmtClock(view.remaining) + ' left', '') +
        '</div>' +
        (c.answered < total
          ? '<div class="notice">' + icon('alert') + '<span>' + (total - c.answered) +
            ' question' + (total - c.answered === 1 ? '' : 's') + ' still unanswered' +
            (exam.marking.incorrect < 0 ? ' — leaving them blank costs nothing under this marking scheme.' : '.') +
            '</span></div>'
          : '<div class="notice" style="border-color:color-mix(in srgb,var(--green) 34%,var(--line))">' + icon('check') +
            '<span>Every question answered. Nice.</span></div>'),
      actions: [
        { label: 'Keep working', kind: 'ghost' },
        { label: c.flagged ? 'Review flagged first' : null, kind: 'ghost', icon: 'flag',
          onClick: () => {
            const v = attemptView(attemptId);
            const i = v.questionIds.findIndex((qid) => v.states[qid] === S.MARKED || v.states[qid] === S.ANSWERED_MARKED);
            if (i >= 0) goto(i);
          } },
        { label: 'Submit', kind: 'danger', icon: 'check', onClick: () => finish(false) },
      ].filter((a) => a.label),
    });
  }

  /* ---- input guards ---- */
  function guard(e) { e.preventDefault(); e.returnValue = ''; return ''; }

  function onKey(e) {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ''));
    if (e.key === 'Escape') { const pp = $('#ppane', root); if (pp.classList.contains('open')) { pp.classList.remove('open'); $('#palToggle', root).setAttribute('aria-expanded', 'false'); } return; }
    if (typing) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const q = paper[idx];
    if (/^[1-4]$/.test(e.key) && q && q.type === 'mcq' && q.options.length >= Number(e.key)) {
      const oi = Number(e.key) - 1;
      setResponse(attemptId, q.id, oi);
      paintQuestion();
      e.preventDefault();
      return;
    }
    switch (e.key) {
      case 'n': case 'N': case 'ArrowRight': go(1); e.preventDefault(); break;
      case 'p': case 'P': case 'ArrowLeft': go(-1); e.preventDefault(); break;
      case 'm': case 'M': toggleFlag(attemptId, q.id); paintQuestion(); e.preventDefault(); break;
      case 'c': case 'C': clearResponse(attemptId, q.id); paintQuestion(); e.preventDefault(); break;
      default: break;
    }
  }

  /* ---- wiring ---- */
  on(qpane, 'click', '[data-goto]', (e, t) => goto(Number(t.getAttribute('data-goto'))));
  on(qpane, 'change', 'input[name="opt"]', (e, t) => {
    setResponse(attemptId, paper[idx].id, Number(t.value));
    paintQuestion();
  });
  on(qpane, 'click', '[data-nav]', (e, t) => {
    const act = t.getAttribute('data-nav');
    const q = paper[idx];
    if (act === 'prev') go(-1);
    else if (act === 'savenext') { if (idx === total - 1) { commitTime(); askSubmit(); } else go(1); }
    else if (act === 'flag') { toggleFlag(attemptId, q.id); paintQuestion(); }
    else if (act === 'clear') { clearResponse(attemptId, q.id); paintQuestion(); toast('Response cleared', 'info'); }
  });
  on(ppane, 'click', '[data-goto]', (e, t) => {
    goto(Number(t.getAttribute('data-goto')));
    if (window.innerWidth <= 940) { ppane.classList.remove('open'); $('#palToggle', root).setAttribute('aria-expanded', 'false'); }
  });
  on(root, 'click', '#submitBtn', () => askSubmit());
  on(root, 'click', '#palToggle', () => {
    const open = ppane.classList.toggle('open');
    $('#palToggle', root).setAttribute('aria-expanded', String(open));
  });

  /* ---- start ---- */
  paintQuestion();
  paintClock();
  window.addEventListener('beforeunload', guard);
  document.addEventListener('keydown', onKey);
  clockTick = setInterval(paintClock, 1000);
  timeTick = setInterval(() => {
    if (!timeOn) return;
    addQuestionTime(attemptId, timeOn, 1);
    if (++tickCount % 15 === 0) flush(attemptId);   /* checkpoint every 15s */
  }, 1000);

  return stopTicking;
}

function firstUnanswered(attempt, paper) {
  for (let i = 0; i < paper.length; i++) {
    if (attempt.responses[paper[i].id] == null) return i;
  }
  return 0;
}

/* ================================================================== result */
export function result(root, attemptId) {
  const data = getResult(attemptId);
  if (!data || !data.attempt) { notFound(root, 'result'); return; }
  const { attempt, result: r, exam } = data;
  const paper = getPaper(attempt.examId);
  const byId = {}; paper.forEach((q) => { byId[q.id] = q; });
  /* The exam may have been deleted after the attempt was scored, so fall back
     to the scheme frozen into the attempt itself. */
  const mk = (exam && exam.marking) || r.marking || { correct: 4, incorrect: -1, unattempted: 0 };

  const pct = Math.max(0, Math.min(100, r.percent));
  const ring = 2 * Math.PI * 62;
  const tone = pct >= 70 ? 'var(--green)' : pct >= 40 ? 'var(--amber)' : 'var(--red)';
  const verdict = verdictFor(r);

  root.innerHTML =
    '<div class="view"><div class="wrap">' +
      '<div class="vhead">' +
        '<div>' +
          '<a class="btn btn-quiet btn-sm" href="#/history" style="margin-bottom:10px">' + icon('left') + '<span class="lbl">My results</span></a>' +
          '<h1 class="vtitle">Result — ' + esc(exam ? exam.title : attempt.examTitle) + '</h1>' +
          '<p class="vsub">' + esc(attempt.studentName) + ' · submitted ' + fmtDate(attempt.submittedAt) +
            ' (' + fmtRelative(attempt.submittedAt) + ')' +
            (attempt.submitMeta && attempt.submitMeta.auto ? ' · <span class="pill pill-warn">' + icon('clock') + 'Auto-submitted</span>' : '') +
          '</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="btn btn-ghost" type="button" data-act="print">' + icon('download') + '<span class="lbl">Save / print</span></button>' +
          (exam ? '<a class="btn btn-primary" href="#/exam/' + esc(exam.id) + '">' + icon('refresh') + '<span class="lbl">Retake</span></a>' : '') +
        '</div>' +
      '</div>' +

      '<div class="score-hero" style="--ring:' + tone + '">' +
        '<div class="ring">' +
          '<svg viewBox="0 0 140 140" aria-hidden="true">' +
            '<circle class="tr" cx="70" cy="70" r="62"></circle>' +
            '<circle class="vl" id="ringv" cx="70" cy="70" r="62" stroke-dasharray="' + ring + '" stroke-dashoffset="' + ring + '"></circle>' +
          '</svg>' +
          '<div class="ring-c"><div><div class="big">' + Math.round(pct) + '%</div><div class="cap">Score</div></div></div>' +
        '</div>' +
        '<div class="score-side">' +
          '<h2>' + r.score + ' / ' + r.maxScore + '</h2>' +
          '<p class="verdict">' + esc(verdict.text) + '</p>' +
          '<div class="verdict-tags">' +
            '<span class="pill pill-ok">' + icon('check') + r.correct + ' correct</span>' +
            '<span class="pill pill-bad">' + icon('x') + r.incorrect + ' wrong</span>' +
            '<span class="pill pill-mute">' + icon('left') + r.unattempted + ' skipped</span>' +
            '<span class="pill pill-brand">' + icon('target') + r.accuracy + '% accuracy</span>' +
            '<span class="pill">' + icon('clock') + fmtDuration(r.timeSpent) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="grid g-stats" style="margin:20px 0 0">' +
        stat('check', 'Correct', r.correct, signed(mk.correct) + ' each', 'ok') +
        stat('x', 'Incorrect', r.incorrect, signed(mk.incorrect) + ' each', 'bad') +
        stat('eye', 'Unattempted', r.unattempted, 'no penalty', 'warn') +
        stat('target', 'Accuracy', r.accuracy + '%', r.attempted + ' attempted', 'brand') +
        stat('clock', 'Time taken', fmtDuration(r.timeSpent), 'of ' + attempt.durationMin + ' min', '') +
      '</div>' +

      '<h2 class="section-title">' + icon('layers') + 'Section-wise performance</h2>' +
      '<div class="card"><div class="tbl-scroll"><table class="tbl"><thead><tr>' +
        '<th>Section</th><th class="num">Correct</th><th class="num">Wrong</th><th class="num">Skipped</th>' +
        '<th class="num">Score</th><th style="min-width:130px">Accuracy</th>' +
      '</tr></thead><tbody>' +
        r.sections.map((s) => {
          const acc = s.correct + s.incorrect ? Math.round((s.correct / (s.correct + s.incorrect)) * 100) : 0;
          return '<tr><td style="font-weight:800">' + esc(s.name) + '</td>' +
            '<td class="num" style="color:var(--green);font-weight:700">' + s.correct + '</td>' +
            '<td class="num" style="color:var(--red);font-weight:700">' + s.incorrect + '</td>' +
            '<td class="num" style="color:var(--fg-faint)">' + s.unattempted + '</td>' +
            '<td class="num" style="font-weight:800">' + s.score + ' / ' + s.max + '</td>' +
            '<td><div class="diffbar">' + progressBar(acc, acc >= 70 ? 'ok' : acc >= 40 ? 'warn' : 'bad') +
              '<span class="pct">' + acc + '%</span></div></td></tr>';
        }).join('') +
      '</tbody></table></div></div>' +

      '<div class="vhead" style="margin-top:34px">' +
        '<h2 class="section-title" style="margin:0">' + icon('eye') + 'Question-wise review</h2>' +
        '<div class="filterrow" style="margin:0" id="filters">' +
          '<button class="chip on" type="button" data-f="all">All <span class="n">' + total(r) + '</span></button>' +
          '<button class="chip" type="button" data-f="incorrect">Wrong <span class="n">' + r.incorrect + '</span></button>' +
          '<button class="chip" type="button" data-f="unattempted">Skipped <span class="n">' + r.unattempted + '</span></button>' +
          '<button class="chip" type="button" data-f="correct">Correct <span class="n">' + r.correct + '</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="review" id="review">' + r.perQuestion.map((pq, i) => reviewCard(pq, byId[pq.id], i, mk)).join('') + '</div>' +

      '<div style="margin-top:30px;display:flex;gap:10px;flex-wrap:wrap;justify-content:center">' +
        '<a class="btn btn-ghost" href="#/history">' + icon('chart') + '<span class="lbl">All my results</span></a>' +
        '<a class="btn btn-primary" href="#/">' + icon('home') + '<span class="lbl">Back to papers</span></a>' +
      '</div>' +
    '</div></div>';

  requestAnimationFrame(() => {
    const rv = $('#ringv', root);
    if (rv) rv.style.strokeDashoffset = String(ring * (1 - pct / 100));
  });

  on(root, 'click', '[data-act="print"]', () => window.print());
  on(root, 'click', '#filters .chip', (e, t) => {
    $$('#filters .chip', root).forEach((c) => c.classList.remove('on'));
    t.classList.add('on');
    const f = t.getAttribute('data-f');
    $$('#review .rev', root).forEach((el) => {
      el.style.display = (f === 'all' || el.getAttribute('data-o') === f) ? '' : 'none';
    });
  });
}

const total = (r) => r.total;

function reviewCard(pq, q, i, mk) {
  if (!q) return '';
  const yourVal = pq.response;
  let yours = '—', right = '—';

  if (q.type === 'numerical') {
    right = q.answer + (q.unit ? ' ' + q.unit : '');
    yours = yourVal == null ? '—' : yourVal + (q.unit ? ' ' + q.unit : '');
  } else {
    right = LETTERS[q.answer] + '. ' + q.options[q.answer];
    yours = yourVal == null ? '—' : LETTERS[Number(yourVal)] + '. ' + q.options[Number(yourVal)];
  }

  const opts = q.type === 'mcq'
    ? '<ul class="qopts" style="margin-top:4px">' + q.options.map((o, oi) => {
        let cls = 'qopt';
        if (oi === q.answer) cls += ' rev-correct';
        else if (Number(yourVal) === oi) cls += ' rev-wrong';
        return '<li><div class="' + cls + '" style="cursor:default">' +
          '<span class="key">' + LETTERS[oi] + '</span><span class="val">' + esc(o) + '</span>' +
          (oi === q.answer ? '<span class="tickml" style="color:var(--green)">' + icon('check') + '</span>'
            : Number(yourVal) === oi ? '<span class="tickml" style="color:var(--red)">' + icon('x') + '</span>' : '') +
        '</div></li>';
      }).join('') + '</ul>'
    : '';

  return '<article class="rev" data-o="' + pq.outcome + '">' +
    '<div class="rev-top">' +
      '<span class="qn">Q' + (i + 1) + '</span>' +
      '<span class="pill pill-brand">' + icon('layers') + esc(pq.sectionName) + '</span>' +
      (pq.topic ? '<span class="pill">' + icon('book') + esc(pq.topic) + '</span>' : '') +
      '<span style="margin-left:auto">' + pillFor(pq.outcome) + '</span>' +
      (pq.timeSpent ? '<span class="pill">' + icon('clock') + fmtDuration(pq.timeSpent) + '</span>' : '') +
    '</div>' +
    '<p class="rev-q">' + esc(q.text) + '</p>' +
    opts +
    '<div class="rev-ans">' +
      '<div><span class="k">Your answer</span><span class="v ' + (pq.outcome === 'incorrect' ? 'bad' : pq.outcome === 'correct' ? 'ok' : '') + '">' + esc(mines(yours, yourVal)) + '</span></div>' +
      '<div><span class="k">Correct</span><span class="v ok">' + esc(right) + '</span></div>' +
      '<div><span class="k">Marks</span><span class="v">' + signed(pq.outcome === 'correct' ? mk.correct : pq.outcome === 'incorrect' ? mk.incorrect : 0) + '</span></div>' +
    '</div>' +
    (q.explanation ? '<div class="expl">' + icon('info') + '<span><b>Why:</b> ' + esc(q.explanation) + '</span></div>' : '') +
  '</article>';
}
const mines = (v, raw) => (raw == null ? 'Not attempted' : v);

function pillFor(o) {
  if (o === 'correct') return '<span class="pill pill-ok">' + icon('check') + 'Correct</span>';
  if (o === 'incorrect') return '<span class="pill pill-bad">' + icon('x') + 'Incorrect</span>';
  return '<span class="pill pill-warn">' + icon('left') + 'Unattempted</span>';
}

function verdictFor(r) {
  if (r.total === 0) return { text: 'No questions to score.' };
  if (r.percent >= 85) return { text: 'Outstanding. You are comfortably ahead on this paper — push into the harder sets next.' };
  if (r.percent >= 70) return { text: 'Strong performance. Most of the remaining marks are in the questions you skipped rather than the ones you got wrong.' };
  if (r.percent >= 50) return { text: 'Solid, with room to grow. Your accuracy is healthy — the gap is mostly coverage.' };
  if (r.percent >= 30) return { text: 'A workable base. Focus on the topics in the review below that went wrong; they carry the most recoverable marks.' };
  return { text: 'Tough paper. Work through the explanations below one by one, then retake it — the second attempt is where the jump happens.' };
}

/* ================================================================ history */
export function history(root) {
  const attempts = getAttempts().slice().sort((a, b) => (b.submittedAt || b.startedAt) - (a.submittedAt || a.startedAt));
  const submitted = attempts.filter((a) => a.status === 'submitted');

  if (!attempts.length) {
    root.innerHTML =
      '<div class="view"><div class="wrap">' +
        '<div class="vhead"><div><h1 class="vtitle">My results</h1>' +
        '<p class="vsub">Every paper you sit is scored and stored here, in this browser.</p></div></div>' +
        '<div class="card"><div class="empty">' +
          '<div class="ico-wrap">' + icon('chart') + '</div>' +
          '<h3>Nothing here yet</h3>' +
          '<p>Attempt a paper and your score, section breakdown and question-wise review will all show up here.</p>' +
          '<a class="btn btn-primary" href="#/">' + icon('play') + '<span class="lbl">Browse papers</span></a>' +
        '</div></div>' +
      '</div></div>';
    return;
  }

  const best = Math.max(...submitted.map((a) => (a.result ? a.result.percent : 0)), 0);
  const avg = submitted.length ? Math.round(submitted.reduce((n, a) => n + (a.result ? a.result.percent : 0), 0) / submitted.length * 10) / 10 : 0;

  root.innerHTML =
    '<div class="view"><div class="wrap">' +
      '<div class="vhead">' +
        '<div><p class="kicker">Attempt history</p><h1 class="vtitle">My results</h1>' +
        '<p class="vsub">' + plural(submitted.length, 'submitted paper') + ' · best ' + Math.round(best) + '% · average ' + avg + '%</p></div>' +
        '<button class="btn btn-ghost" type="button" data-act="clear">' + icon('trash') + '<span class="lbl">Clear history</span></button>' +
      '</div>' +
      '<div class="grid g-stats" style="margin-bottom:22px">' +
        stat('trophy', 'Best score', Math.round(best) + '%', submitted.length + ' papers', 'warn') +
        stat('target', 'Average', avg + '%', 'across all attempts', 'brand') +
        stat('check', 'Questions faced', submitted.reduce((n, a) => n + (a.result ? a.result.total : 0), 0), '', 'ok') +
        stat('clock', 'Time on papers', fmtDuration(submitted.reduce((n, a) => n + (a.result ? a.result.timeSpent : 0), 0)), '', '') +
      '</div>' +
      '<div class="card">' + submitted.map(attRow).join('') + '</div>' +
    '</div></div>';

  on(root, 'click', '[data-act="clear"]', async () => {
    const ok = await confirmDialog({
      title: 'Clear all results?',
      message: 'This deletes every saved attempt from this browser. Your question papers stay intact.',
      confirmLabel: 'Delete all', danger: true,
    });
    if (!ok) return;
    submitted.forEach((a) => deleteAttempt(a.id));
    toast('History cleared', 'success');
    history(root);
  });
  on(root, 'click', '[data-act="del"]', async (e, t) => {
    const id = t.getAttribute('data-id');
    const a = getAttempt(id);
    const ok = await confirmDialog({
      title: 'Delete this result?',
      message: a ? '“' + a.examTitle + '” from ' + fmtDate(a.submittedAt) + ' will be removed.' : 'This attempt will be removed.',
      confirmLabel: 'Delete', danger: true,
    });
    if (ok) { deleteAttempt(id); toast('Result deleted', 'success'); history(root); }
  });
}

function attRow(a) {
  const r = a.result;
  if (!r) return '';
  const g = r.percent >= 70 ? 'good' : r.percent >= 40 ? 'mid' : 'low';
  return '<div class="att" data-g="' + g + '">' +
    '<div class="att-score"><div><div class="n">' + r.score + '</div><div class="m">of ' + r.maxScore + '</div></div></div>' +
    '<div class="att-main">' +
      '<div class="t">' + esc(a.examTitle) + '</div>' +
      '<div class="m">' +
        '<span>' + icon('check') + ' ' + r.correct + ' correct</span>' +
        '<span>' + icon('x') + ' ' + r.incorrect + ' wrong</span>' +
        '<span>' + icon('target') + ' ' + r.accuracy + '% accuracy</span>' +
        '<span>' + icon('clock') + ' ' + fmtDuration(r.timeSpent) + '</span>' +
        '<span>' + fmtRelative(a.submittedAt) + '</span>' +
      '</div>' +
    '</div>' +
    '<div class="att-acts">' +
      '<a class="btn btn-ghost btn-sm" href="#/result/' + esc(a.id) + '">' + icon('eye') + '<span class="lbl">Review</span></a>' +
      '<button class="btn btn-quiet btn-sm" type="button" data-act="del" data-id="' + esc(a.id) + '" aria-label="Delete result">' + icon('trash') + '</button>' +
    '</div>' +
  '</div>';
}

/* ================================================================ 404-ish */
export function notFound(root, what) {
  root.innerHTML =
    '<div class="view"><div class="wrap"><div class="card"><div class="empty">' +
      '<div class="ico-wrap">' + icon('alert') + '</div>' +
      '<h3>That ' + esc(what || 'page') + ' isn’t here</h3>' +
      '<p>It may have been cleared from this browser, or the link is out of date.</p>' +
      '<a class="btn btn-primary" href="#/">' + icon('home') + '<span class="lbl">Back to papers</span></a>' +
    '</div></div></div></div>';
}
