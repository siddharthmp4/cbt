/* ==========================================================================
   Sarv Pariksha — teacher views
   --------------------------------------------------------------------------
   teacher (dashboard) · builder (exam authoring) · analytics

   The builder keeps a mutable draft in memory and re-renders only when the
   structure changes (add/remove/retype). Plain text edits write straight into
   the draft so the caret is never thrown away mid-sentence.
   ========================================================================== */

import {
  getExams, getExam, getPaper, examStats, getCustomExams, getLibraryExams,
  saveExam, deleteExam, analytics, getSubmittedAttempts, getAttemptsFor,
  uid, getQuestion,
} from './store.js';
import {
  esc, icon, fmtDuration, fmtDate, fmtRelative, signed, plural,
  toast, openModal, confirmDialog, on, $, $$, progressBar,
} from './ui.js';
import { notFound } from './student.js';

const EXAM_TYPES = ['JEE', 'NEET', 'GATE', 'MHT-CET', 'UPSC', 'SSC', 'CUET', 'Board', 'Custom'];
const DIFFICULTIES = ['easy', 'medium', 'hard'];

/* ======================================================== teacher home */
export function teacher(root) {
  const mine = getCustomExams();
  const library = getLibraryExams();
  const allAttempts = getSubmittedAttempts();
  const myAttempts = mine.reduce((n, e) => n + getAttemptsFor(e.id).filter((a) => a.status === 'submitted').length, 0);
  const myQuestions = mine.reduce((n, e) => n + examStats(e.id).questions, 0);

  root.innerHTML =
    '<div class="view"><div class="wrap">' +
      '<div class="vhead">' +
        '<div>' +
          '<p class="kicker">Teacher mode</p>' +
          '<h1 class="vtitle">My Exams</h1>' +
          '<p class="vsub">Build a paper, share it, then read how the batch did — question by question.</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="btn btn-ghost" type="button" data-act="import">' + icon('download') + '<span class="lbl">Import paper</span></button>' +
          '<button class="btn btn-primary" type="button" data-act="new">' + icon('plus') + '<span class="lbl">New paper</span></button>' +
        '</div>' +
      '</div>' +

      '<div class="grid g-stats" style="margin-bottom:26px">' +
        tstat('book', 'Papers created', mine.length, myQuestions + ' questions total', 'brand') +
        tstat('user', 'Attempts recorded', myAttempts, 'on your papers', 'ok') +
        tstat('layers', 'Library papers', library.length, 'ready to assign', '') +
        tstat('chart', 'Results stored', allAttempts.length, 'across everything', 'warn') +
      '</div>' +

      '<h2 class="section-title">' + icon('edit') + 'Papers you built' +
        '<span class="count">' + mine.length + '</span></h2>' +
      (mine.length
        ? '<div class="grid g-exams">' + mine.map((e) => paperCard(e, true)).join('') + '</div>'
        : '<div class="card"><div class="empty">' +
            '<div class="ico-wrap">' + icon('edit') + '</div>' +
            '<h3>No papers yet</h3>' +
            '<p>Create one from scratch, or start from a library paper and adapt it. Sections, marking scheme and per-question explanations are all yours to set.</p>' +
            '<button class="btn btn-primary" type="button" data-act="new">' + icon('plus') + '<span class="lbl">Create your first paper</span></button>' +
          '</div></div>') +

      '<h2 class="section-title">' + icon('book') + 'Library papers' +
        '<span class="count">' + library.length + ' · read-only</span></h2>' +
      '<div class="grid g-exams">' + library.map((e) => paperCard(e, false)).join('') + '</div>' +

      '<div class="notice" style="margin-top:26px">' + icon('info') +
        '<span>Papers and results are stored in this browser only — there is no server behind this build. ' +
        'Use <b>Export</b> on any paper to save it as a JSON file and <b>Import</b> to load it on another device.</span></div>' +
    '</div></div>';

  on(root, 'click', '[data-act="new"]', () => { location.hash = '#/builder'; });
  on(root, 'click', '[data-act="import"]', () => importDialog(() => teacher(root)));
  on(root, 'click', '[data-act="edit"]', (e, t) => { location.hash = '#/builder/' + t.getAttribute('data-id'); });
  on(root, 'click', '[data-act="analytics"]', (e, t) => { location.hash = '#/analytics/' + t.getAttribute('data-id'); });
  on(root, 'click', '[data-act="preview"]', (e, t) => { location.hash = '#/exam/' + t.getAttribute('data-id'); });
  on(root, 'click', '[data-act="share"]', (e, t) => shareDialog(t.getAttribute('data-id')));
  on(root, 'click', '[data-act="export"]', (e, t) => exportPaper(t.getAttribute('data-id')));
  on(root, 'click', '[data-act="delete"]', async (e, t) => {
    const id = t.getAttribute('data-id');
    const ex = getExam(id);
    if (!ex) return;
    const n = getAttemptsFor(id).length;
    const ok = await confirmDialog({
      title: 'Delete “' + ex.title + '”?',
      message: 'The paper and its questions will be removed' +
        (n ? ', along with ' + plural(n, 'saved attempt') : '') + '. This cannot be undone.',
      confirmLabel: 'Delete paper', danger: true,
    });
    if (ok) { deleteExam(id); toast('Paper deleted', 'success'); teacher(root); }
  });
}

function tstat(ic, label, value, sub, tone) {
  return '<div class="stat' + (tone ? ' t-' + tone : '') + '">' +
    '<div class="lbl">' + icon(ic) + esc(label) + '</div>' +
    '<div class="val">' + esc(value) + '</div>' +
    (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div>';
}

function paperCard(e, editable) {
  const st = examStats(e.id);
  const atts = getAttemptsFor(e.id).filter((a) => a.status === 'submitted');
  const avg = atts.length ? Math.round(atts.reduce((n, a) => n + (a.result ? a.result.percent : 0), 0) / atts.length) : null;

  return '<article class="exam" data-type="' + esc(e.examType) + '">' +
    '<div class="exam-top">' +
      '<span class="exam-badge">' + esc((e.examType || 'Custom').slice(0, 4)) + '</span>' +
      '<div style="min-width:0;flex:1">' +
        '<p class="etype">' + esc(e.examType) + (editable ? ' · Yours' : ' · Library') + '</p>' +
        '<h3>' + esc(e.title) + '</h3>' +
      '</div>' +
      (editable ? '<span class="pill pill-brand">' + icon('edit') + 'Editable</span>' : '<span class="pill">' + icon('book') + 'Read-only</span>') +
    '</div>' +
    '<div class="exam-facts">' +
      '<span class="fact">' + icon('hash') + st.questions + ' Qs</span>' +
      '<span class="fact">' + icon('clock') + e.durationMin + ' min</span>' +
      '<span class="fact">' + icon('layers') + st.sections + ' sec</span>' +
      '<span class="fact">' + icon('trophy') + st.totalMarks + ' marks</span>' +
      (atts.length ? '<span class="fact">' + icon('chart') + atts.length + ' attempts · avg ' + avg + '%</span>' : '') +
    '</div>' +
    '<div class="exam-marking">' +
      '<span>' + signed(e.marking.correct) + ' correct</span><span class="neg">' + signed(e.marking.incorrect) + ' wrong</span>' +
      '<span>' + (st.numerical ? st.numerical + ' numerical' : 'all MCQ') + '</span>' +
    '</div>' +
    '<div class="exam-foot" style="flex-wrap:wrap">' +
      '<a class="btn btn-ghost btn-sm" href="#/analytics/' + esc(e.id) + '">' + icon('chart') + '<span class="lbl">Analytics</span></a>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-act="preview" data-id="' + esc(e.id) + '">' + icon('eye') + '<span class="lbl">Preview</span></button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-act="share" data-id="' + esc(e.id) + '">' + icon('share') + '<span class="lbl">Share</span></button>' +
      '<button class="btn btn-quiet btn-sm" type="button" data-act="export" data-id="' + esc(e.id) + '" title="Export as JSON">' + icon('download') + '</button>' +
      (editable
        ? '<button class="btn btn-quiet btn-sm" type="button" data-act="edit" data-id="' + esc(e.id) + '" title="Edit">' + icon('edit') + '</button>' +
          '<button class="btn btn-quiet btn-sm" type="button" data-act="delete" data-id="' + esc(e.id) + '" title="Delete" style="color:var(--red)">' + icon('trash') + '</button>'
        : '') +
    '</div>' +
  '</article>';
}

/* ------------------------------------------------------------------ share */
function shareDialog(examId) {
  const e = getExam(examId);
  if (!e) return;
  const url = location.origin + location.pathname + '#/exam/' + examId;
  openModal({
    title: 'Share “' + e.title + '”',
    body:
      '<p class="modal-msg" style="margin-bottom:14px">Anyone opening this link lands straight on the paper’s instruction screen.</p>' +
      '<div class="field"><label for="sh">Direct link</label>' +
      '<input class="inp" id="sh" type="text" readonly value="' + esc(url) + '"></div>' +
      (e.custom
        ? '<div class="notice">' + icon('alert') + '<span>This paper you built lives in <b>your</b> browser, so the link only opens the paper for you. ' +
          'To hand it to students, use <b>Export</b> and send the JSON file — they import it and the paper appears in their library.</span></div>'
        : '<div class="notice">' + icon('check') + '<span>This is a built-in library paper, so the link works for anyone who opens this site.</span></div>'),
    actions: [
      { label: 'Close', kind: 'ghost' },
      { label: 'Copy link', kind: 'primary', icon: 'share', onClick: () => copy(url) },
      { label: 'Export JSON', kind: 'ghost', icon: 'download', onClick: () => exportPaper(examId) },
    ],
  });
  setTimeout(() => { const i = document.getElementById('sh'); if (i) i.select(); }, 60);
}

function copy(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => toast('Copied to clipboard', 'success'),
      () => toast('Copy failed — select it manually', 'error'));
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast('Copied to clipboard', 'success'); }
  catch (err) { toast('Copy failed — select it manually', 'error'); }
  document.body.removeChild(ta);
}

/* ----------------------------------------------------------------- export */
function exportPaper(examId) {
  const e = getExam(examId);
  if (!e) { toast('Paper not found', 'error'); return; }
  const payload = {
    kind: 'sarvpariksha.exam',
    version: 1,
    exportedAt: new Date().toISOString(),
    exam: {
      title: e.title, examType: e.examType, difficulty: e.difficulty, language: e.language,
      durationMin: e.durationMin, marking: e.marking, description: e.description, instructions: e.instructions,
      sections: e.sections.map((s) => ({
        name: s.name,
        questions: s.questionIds.map((qid) => {
          const q = getQuestion(qid) || {};
          return {
            type: q.type, text: q.text, options: q.options, answer: q.answer,
            tolerance: q.tolerance, unit: q.unit, topic: q.topic,
            difficulty: q.difficulty, explanation: q.explanation,
          };
        }),
      })),
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = e.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.sarvpariksha.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast('Paper exported', 'success');
}

/* ----------------------------------------------------------------- import */
function importDialog(done) {
  openModal({
    title: 'Import a paper',
    body:
      '<p class="modal-msg" style="margin-bottom:14px">Load a <code>.sarvpariksha.json</code> file exported from another device.</p>' +
      '<div class="field"><label for="imf">Choose file</label>' +
      '<input class="inp" id="imf" type="file" accept="application/json,.json"></div>' +
      '<div class="field"><label for="imtxt">…or paste the JSON</label>' +
      '<textarea class="inp" id="imtxt" rows="6" placeholder=\'{ "kind": "sarvpariksha.exam", "exam": { … } }\'></textarea></div>' +
      '<div class="notice">' + icon('info') + '<span>The paper is imported as one of your own, so you can edit every question afterwards.</span></div>',
    actions: [
      { label: 'Cancel', kind: 'ghost' },
      {
        label: 'Import', kind: 'primary', icon: 'check', keepOpen: true,
        onClick: async (overlay) => {
          const file = overlay.querySelector('#imf').files[0];
          let text = overlay.querySelector('#imtxt').value.trim();
          if (!text && file) text = await file.text();
          if (!text) { toast('Choose a file or paste JSON', 'error'); return false; }
          const err = ingest(text);
          if (err) { toast(err, 'error'); return false; }
          done && done();
        },
      },
    ],
  });
}

/* Returns null on success, or an error message. Exported for reuse. */
export function ingest(text) {
  let data;
  try { data = JSON.parse(text); } catch (err) { return 'That is not valid JSON.'; }
  const exam = data && data.exam ? data.exam : data;
  if (!exam || !exam.title || !Array.isArray(exam.sections) || !exam.sections.length) {
    return 'Missing title or sections — is this a Sarv Pariksha paper?';
  }
  const cleaned = {
    id: uid('exam'),
    title: String(exam.title).slice(0, 120),
    examType: String(exam.examType || 'Custom').slice(0, 24),
    difficulty: String(exam.difficulty || 'Mixed').slice(0, 24),
    language: String(exam.language || 'English').slice(0, 24),
    durationMin: Math.max(1, Math.min(600, Number(exam.durationMin) || 30)),
    marking: {
      correct: Number(exam.marking && exam.marking.correct) || 4,
      incorrect: Number(exam.marking && exam.marking.incorrect) || -1,
      unattempted: 0,
    },
    description: String(exam.description || '').slice(0, 600),
    instructions: Array.isArray(exam.instructions) ? exam.instructions.map(String).slice(0, 20) : [],
    sections: exam.sections.slice(0, 12).map((s, si) => ({
      id: 's' + si,
      name: String(s.name || 'Section ' + (si + 1)).slice(0, 60),
      questions: (Array.isArray(s.questions) ? s.questions : []).slice(0, 200).map((q) => ({
        type: q.type === 'numerical' ? 'numerical' : 'mcq',
        text: String(q.text || '').slice(0, 2000),
        options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
        answer: q.type === 'numerical' ? Number(q.answer) : Number(q.answer) || 0,
        tolerance: q.tolerance == null ? 0.01 : Number(q.tolerance),
        unit: String(q.unit || '').slice(0, 24),
        topic: String(q.topic || '').slice(0, 60),
        difficulty: DIFFICULTIES.indexOf(q.difficulty) >= 0 ? q.difficulty : 'medium',
        explanation: String(q.explanation || '').slice(0, 800),
      })).filter((q) => q.text.trim()),
    })).filter((s) => s.questions.length),
  };
  if (!cleaned.sections.length) return 'No usable questions found in that file.';
  const saved = saveExam(cleaned);
  if (!saved) return 'Could not save that paper.';
  toast('Imported “' + saved.title + '”', 'success');
  return null;
}

/* ================================================================= builder */
function blankDraft() {
  return {
    id: null, title: '', examType: 'Custom', difficulty: 'Moderate', language: 'English',
    durationMin: 30, marking: { correct: 4, incorrect: -1, unattempted: 0 },
    description: '', instructions: '',
    sections: [{ id: uid('sec'), name: 'Section 1', questions: [blankQ('mcq')] }],
  };
}
function blankQ(type) {
  return type === 'numerical'
    ? { id: uid('q'), type: 'numerical', text: '', answer: '', tolerance: 0.01, unit: '', topic: '', difficulty: 'medium', explanation: '' }
    : { id: uid('q'), type: 'mcq', text: '', options: ['', '', '', ''], answer: null, topic: '', difficulty: 'medium', explanation: '' };
}

function draftFromExam(exam) {
  const paper = getPaper(exam.id);
  const byQ = {}; paper.forEach((q) => { byQ[q.id] = q; });
  return {
    id: exam.id, title: exam.title, examType: exam.examType, difficulty: exam.difficulty,
    language: exam.language, durationMin: exam.durationMin,
    marking: Object.assign({}, exam.marking), description: exam.description,
    instructions: (exam.instructions || []).join('\n'),
    sections: exam.sections.map((s) => ({
      id: s.id, name: s.name,
      questions: s.questionIds.map((qid) => {
        const q = byQ[qid] || {};
        return q.type === 'numerical'
          ? { id: qid, type: 'numerical', text: q.text || '', answer: q.answer, tolerance: q.tolerance == null ? 0.01 : q.tolerance,
              unit: q.unit || '', topic: q.topic || '', difficulty: q.difficulty || 'medium', explanation: q.explanation || '' }
          : { id: qid, type: 'mcq', text: q.text || '', options: (q.options || ['', '', '', '']).slice(),
              answer: q.answer == null ? null : Number(q.answer), topic: q.topic || '', difficulty: q.difficulty || 'medium',
              explanation: q.explanation || '' };
      }),
    })),
  };
}

export function builder(root, examId) {
  let draft;
  if (examId) {
    const e = getExam(examId);
    if (!e) { notFound(root, 'paper'); return; }
    if (!e.custom) {
      /* Library papers are read-only, so editing forks them into a new paper. */
      draft = draftFromExam(e);
      draft.id = null;
      draft.title = e.title + ' (copy)';
      toast('Library paper copied — save it as your own', 'info');
    } else {
      draft = draftFromExam(e);
    }
  } else {
    draft = blankDraft();
  }

  let errors = [];
  if (typeof window !== 'undefined') {
    (window.__drafts = window.__drafts || []).push(draft);
    console.error('DEBUGBUILDER #' + window.__drafts.length + ' hash=' + location.hash + '\n' + (new Error().stack||'').split('\n').slice(1,7).join('\n'));
  }

  function counts() {
    const qs = draft.sections.reduce((n, s) => n + s.questions.length, 0);
    return {
      sections: draft.sections.length, questions: qs,
      mcq: draft.sections.reduce((n, s) => n + s.questions.filter((q) => q.type === 'mcq').length, 0),
      numerical: draft.sections.reduce((n, s) => n + s.questions.filter((q) => q.type === 'numerical').length, 0),
      maxMarks: qs * (Number(draft.marking.correct) || 0),
      perQ: qs ? Math.round(((Number(draft.durationMin) || 0) * 60 / qs) * 10) / 10 : 0,
    };
  }

  function validate() {
    const e = [];
    if (!draft.title.trim()) e.push('Give the paper a title.');
    const dur = Number(draft.durationMin);
    if (!dur || dur < 1) e.push('Duration must be at least 1 minute.');
    if (!(Number(draft.marking.correct) > 0)) e.push('Marks for a correct answer must be greater than zero.');
    if (!draft.sections.length) e.push('Add at least one section.');
    draft.sections.forEach((s, si) => {
      if (!s.name.trim()) e.push('Section ' + (si + 1) + ' needs a name.');
      if (!s.questions.length) e.push('“' + (s.name || 'Section ' + (si + 1)) + '” has no questions.');
      s.questions.forEach((q, qi) => {
        const label = '“' + (s.name || 'Section ' + (si + 1)) + '” Q' + (qi + 1);
        if (!q.text.trim()) { e.push(label + ' has no question text.'); return; }
        if (q.type === 'mcq') {
          const filled = (q.options || []).filter((o) => String(o).trim());
          if (filled.length < 2) e.push(label + ' needs at least two answer choices.');
          if (q.answer == null) e.push(label + ' has no correct answer selected.');
          else if (!String(q.options[q.answer] || '').trim()) e.push(label + ' marks an empty choice as correct.');
        } else {
          const v = Number(q.answer);
          if (q.answer === '' || isNaN(v)) e.push(label + ' needs a numeric answer.');
          else if ((q.tolerance == null || isNaN(Number(q.tolerance))) || Number(q.tolerance) < 0) e.push(label + ' needs a valid tolerance (0 or more).');
        }
      });
    });
    return e;
  }

  function paint() {
    errors = [];
    const c = counts();

    root.innerHTML =
      '<div class="view"><div class="wrap">' +
        '<div class="vhead">' +
          '<div>' +
            '<a class="btn btn-quiet btn-sm" href="#/teacher" style="margin-bottom:10px">' + icon('left') + '<span class="lbl">My Exams</span></a>' +
            '<h1 class="vtitle">' + (draft.id ? 'Edit paper' : 'New paper') + '</h1>' +
            '<p class="vsub">' + c.questions + ' questions · ' + c.sections + ' sections · ' + c.maxMarks + ' marks · ~' + c.perQ + 's per question</p>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button class="btn btn-ghost" type="button" data-act="validate">' + icon('alert') + '<span class="lbl">Check</span></button>' +
            '<button class="btn btn-ghost" type="button" data-act="cancel">Cancel</button>' +
            '<button class="btn btn-primary" type="button" data-act="save">' + icon('save') + '<span class="lbl">Save paper</span></button>' +
          '</div>' +
        '</div>' +

        '<div id="errs"></div>' +

        '<div class="card card-pad" style="margin-bottom:18px">' +
          '<div class="frow">' +
            '<div class="field" style="grid-column:1/-1"><label for="f-title">Paper title <span class="req">*</span></label>' +
              '<input class="inp" id="f-title" type="text" maxlength="120" data-f="title" placeholder="e.g. JEE Main — Full Mock 3" value="' + esc(draft.title) + '"></div>' +
            '<div class="field"><label for="f-type">Exam type</label>' +
              '<select class="inp" id="f-type" data-f="examType">' +
                EXAM_TYPES.map((t) => '<option' + (draft.examType === t ? ' selected' : '') + '>' + t + '</option>').join('') +
              '</select></div>' +
            '<div class="field"><label for="f-dur">Duration (minutes) <span class="req">*</span></label>' +
              '<input class="inp" id="f-dur" type="number" min="1" max="600" step="1" data-f="durationMin" value="' + esc(draft.durationMin) + '"></div>' +
            '<div class="field"><label for="f-diff">Difficulty label</label>' +
              '<select class="inp" id="f-diff" data-f="difficulty">' +
                ['Easy', 'Moderate', 'Difficult', 'Mixed'].map((t) => '<option' + (draft.difficulty === t ? ' selected' : '') + '>' + t + '</option>').join('') +
              '</select></div>' +
            '<div class="field"><label for="f-c">Marks: correct <span class="req">*</span></label>' +
              '<input class="inp" id="f-c" type="number" step="0.01" data-f="marking.correct" value="' + esc(draft.marking.correct) + '"></div>' +
            '<div class="field"><label for="f-w">Marks: incorrect</label>' +
              '<input class="inp" id="f-w" type="number" step="0.01" data-f="marking.incorrect" value="' + esc(draft.marking.incorrect) + '">' +
              '<span class="hint">Use a negative number, e.g. −1. Zero means no penalty.</span></div>' +
            '<div class="field" style="grid-column:1/-1"><label for="f-desc">Short description</label>' +
              '<textarea class="inp" id="f-desc" rows="2" maxlength="600" data-f="description" placeholder="What this paper covers and who it is for.">' + esc(draft.description) + '</textarea></div>' +
            '<div class="field" style="grid-column:1/-1"><label for="f-instr">Instructions (one per line)</label>' +
              '<textarea class="inp" id="f-instr" rows="4" data-f="instructions" placeholder="The clock starts the moment you enter…">' + esc(draft.instructions) + '</textarea></div>' +
          '</div>' +
        '</div>' +

        draft.sections.map((s, si) => sectionBlock(s, si, c)).join('') +

        '<div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:6px">' +
          '<button class="btn btn-ghost" type="button" data-act="add-sec">' + icon('plus') + '<span class="lbl">Add section</span></button>' +
          '<span style="flex:1"></span>' +
          '<button class="btn btn-ghost" type="button" data-act="validate">' + icon('alert') + '<span class="lbl">Check for problems</span></button>' +
          '<button class="btn btn-primary" type="button" data-act="save">' + icon('save') + '<span class="lbl">Save paper</span></button>' +
        '</div>' +
      '</div></div>';

  }

  function sectionBlock(s, si) {
    return '<div class="secedit" data-si="' + si + '">' +
      '<div class="secedit-head">' +
        '<span class="pill pill-brand">' + icon('layers') + 'Section ' + (si + 1) + '</span>' +
        '<input class="inp" type="text" maxlength="60" data-s="' + si + '" data-f="name" placeholder="Section name, e.g. Physics" value="' + esc(s.name) + '" aria-label="Section ' + (si + 1) + ' name">' +
        '<span class="fact">' + icon('hash') + s.questions.length + ' Qs</span>' +
        (draft.sections.length > 1 ? '<div style="display:flex;gap:5px">' +
          '<button class="iconbtn" type="button" data-act="sec-up" data-s="' + si + '" aria-label="Move section up"' + (si === 0 ? ' disabled' : '') + '>' + icon('up') + '</button>' +
          '<button class="iconbtn" type="button" data-act="sec-del" data-s="' + si + '" aria-label="Delete section" style="color:var(--red)">' + icon('trash') + '</button>' +
        '</div>' : '') +
      '</div>' +
      s.questions.map((q, qi) => questionBlock(q, si, qi)).join('') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
        '<button class="btn btn-ghost btn-sm" type="button" data-act="add-mcq" data-s="' + si + '">' + icon('plus') + '<span class="lbl">MCQ</span></button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-act="add-num" data-s="' + si + '">' + icon('plus') + '<span class="lbl">Numerical</span></button>' +
      '</div>' +
    '</div>';
  }

  function questionBlock(q, si, qi) {
    const head =
      '<div class="qedit-head">' +
        '<span class="qn">Q' + (qi + 1) + '</span>' +
        '<span class="pill' + (q.type === 'numerical' ? ' pill-warn' : ' pill-brand') + '">' +
          icon(q.type === 'numerical' ? 'edit' : 'list') + (q.type === 'numerical' ? 'Numerical' : 'Single correct MCQ') + '</span>' +
        '<span class="sp"></span>' +
        '<input class="inp" style="flex:0 1 150px;padding:7px 11px;font-size:13px" type="text" maxlength="60" ' +
          'data-s="' + si + '" data-q="' + qi + '" data-f="topic" placeholder="Topic" value="' + esc(q.topic) + '" aria-label="Topic">' +
        '<select class="inp" style="flex:0 1 120px;padding:7px 11px;font-size:13px" data-s="' + si + '" data-q="' + qi + '" data-f="difficulty" aria-label="Difficulty">' +
          DIFFICULTIES.map((d) => '<option value="' + d + '"' + (q.difficulty === d ? ' selected' : '') + '>' + d + '</option>').join('') +
        '</select>' +
        '<button class="iconbtn" type="button" data-act="q-dup" data-s="' + si + '" data-q="' + qi + '" title="Duplicate">' + icon('layers') + '</button>' +
        '<button class="iconbtn" type="button" data-act="q-del" data-s="' + si + '" data-q="' + qi + '" title="Delete question" style="color:var(--red)">' + icon('trash') + '</button>' +
      '</div>';

    const body =
      '<div class="field"><label>Question text <span class="req">*</span></label>' +
        '<textarea class="inp" rows="2" data-s="' + si + '" data-q="' + qi + '" data-f="text" placeholder="Write the question…">' + esc(q.text) + '</textarea></div>' +
      (q.type === 'mcq'
        ? '<div class="field"><label>Answer choices — tap the tick to mark the correct one</label>' +
            q.options.map((o, oi) =>
              '<div class="optrow' + (q.answer === oi ? ' correct' : '') + '" data-oi="' + oi + '">' +
                '<span class="key">' + ['A', 'B', 'C', 'D'][oi] + '</span>' +
                '<input class="inp" type="text" maxlength="400" data-s="' + si + '" data-q="' + qi + '" data-o="' + oi + '" ' +
                  'placeholder="Choice ' + ['A', 'B', 'C', 'D'][oi] + '" value="' + esc(o) + '" aria-label="Choice ' + ['A', 'B', 'C', 'D'][oi] + '">' +
                '<button class="pick" type="button" data-act="q-correct" data-s="' + si + '" data-q="' + qi + '" data-o="' + oi + '" ' +
                  'aria-label="Mark ' + ['A', 'B', 'C', 'D'][oi] + ' correct" title="Mark correct">' + icon('check') + '</button>' +
              '</div>').join('') +
          '</div>'
        : '<div class="frow"><div class="field"><label>Correct value <span class="req">*</span></label>' +
            '<input class="inp" type="text" inputmode="decimal" data-s="' + si + '" data-q="' + qi + '" data-f="answer" placeholder="e.g. 5.5" value="' + esc(q.answer) + '"></div>' +
          '<div class="field"><label>Tolerance (±)</label>' +
            '<input class="inp" type="number" step="0.01" min="0" data-s="' + si + '" data-q="' + qi + '" data-f="tolerance" value="' + esc(q.tolerance) + '">' +
            '<span class="hint">How close a student’s answer must be.</span></div>' +
          '<div class="field"><label>Unit (optional)</label>' +
            '<input class="inp" type="text" maxlength="24" data-s="' + si + '" data-q="' + qi + '" data-f="unit" placeholder="e.g. m/s" value="' + esc(q.unit) + '"></div></div>') +
      '<div class="field"><label>Explanation (shown in the review)</label>' +
        '<textarea class="inp" rows="2" maxlength="800" data-s="' + si + '" data-q="' + qi + '" data-f="explanation" placeholder="Why this is the right answer — students see this after submitting.">' + esc(q.explanation) + '</textarea></div>';

    return '<div class="qedit" data-s="' + si + '" data-q="' + qi + '">' + head + body + '</div>';
  }

  function paintErrors() {
    const box = $('#errs', root);
    if (!box) return;
    errors = validate();
    box.innerHTML = errors.length
      ? '<div class="card" style="border-color:color-mix(in srgb,var(--red) 40%,var(--line));margin-bottom:18px">' +
          '<div class="card-pad" style="padding:16px 18px">' +
          '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px">' +
            '<span style="color:var(--red)">' + icon('alert') + '</span>' +
            '<strong style="font-size:14.5px">' + errors.length + ' thing' + (errors.length === 1 ? '' : 's') + ' to fix before this can be saved</strong></div>' +
          '<ul style="margin:0;padding-left:20px;font-size:13.4px;color:var(--fg-muted);line-height:1.7">' +
            errors.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>' +
          '</div></div>'
      : '';
    /* Flag the offending question blocks so the teacher can see where to look. */
    $$('.qedit', root).forEach((el) => el.classList.remove('bad'));
    if (!errors.length) return;
    const joined = errors.join(' ');
    $$('.qedit', root).forEach((el) => {
      const si = Number(el.getAttribute('data-s')), qi = Number(el.getAttribute('data-q'));
      const sec = draft.sections[si];
      if (!sec) return;
      const label = '“' + (sec.name || 'Section ' + (si + 1)) + '” Q' + (qi + 1);
      if (joined.indexOf(label) >= 0) el.classList.add('bad');
    });
  }

  function wire() {
    /* Text edits: write to draft, never re-render (keeps the caret put). */
    on(root, 'input', '[data-f]', (e, t) => {
      const f = t.getAttribute('data-f');
      const val = t.value;
      const si = t.getAttribute('data-s'), qi = t.getAttribute('data-q');
      if (si !== null && qi !== null) {
        const q = draft.sections[si].questions[qi];
        if (f === 'answer' && q.type === 'numerical') q.answer = val;
        else if (f === 'tolerance') q.tolerance = val === '' ? 0 : Number(val);
        else q[f] = val;
      } else if (si !== null) {
        draft.sections[si][f] = val;
      } else if (f.indexOf('.') > 0) {
        const [a, b] = f.split('.');
        draft[a][b] = val === '' ? 0 : Number(val);
      } else if (f === 'durationMin') {
        draft.durationMin = val === '' ? 0 : Number(val);
      } else {
        draft[f] = val;
      }
      const c = counts();
      const sub = $('.vsub', root);
      if (sub) sub.textContent = c.questions + ' questions · ' + c.sections + ' sections · ' + c.maxMarks + ' marks · ~' + c.perQ + 's per question';
    });

    on(root, 'input', '[data-o]', (e, t) => {
      const q = draft.sections[t.getAttribute('data-s')].questions[t.getAttribute('data-q')];
      q.options[Number(t.getAttribute('data-o'))] = t.value;
    });

    /* Structural changes: re-render. */
    on(root, 'click', '[data-act]', async (e, t) => {
      const act = t.getAttribute('data-act');
      const si = t.getAttribute('data-s') === null ? null : Number(t.getAttribute('data-s'));
      const qi = t.getAttribute('data-q') === null ? null : Number(t.getAttribute('data-q'));

      switch (act) {
        case 'add-sec':
          draft.sections.push({ id: uid('sec'), name: 'Section ' + (draft.sections.length + 1), questions: [blankQ('mcq')] });
          paint(); break;
        case 'add-mcq':
          draft.sections[si].questions.push(blankQ('mcq')); paint(); break;
        case 'add-num':
          draft.sections[si].questions.push(blankQ('numerical')); paint(); break;
        case 'sec-up':
          if (si > 0) { const tmp = draft.sections[si - 1]; draft.sections[si - 1] = draft.sections[si]; draft.sections[si] = tmp; paint(); }
          break;
        case 'sec-del': {
          const sec = draft.sections[si];
          const ok = await confirmDialog({
            title: 'Delete “' + (sec.name || 'Section ' + (si + 1)) + '”?',
            message: 'This removes the section and its ' + plural(sec.questions.length, 'question') + '.',
            confirmLabel: 'Delete section', danger: true,
          });
          if (ok) { draft.sections.splice(si, 1); paint(); toast('Section removed', 'success'); }
          break;
        }
        case 'q-del': {
          const sec = draft.sections[si];
          if (sec.questions.length === 1) { toast('A section needs at least one question — delete the section instead', 'error'); return; }
          const ok = await confirmDialog({
            title: 'Delete Q' + (qi + 1) + '?',
            message: sec.questions[qi].text.trim() ? '“' + sec.questions[qi].text.trim().slice(0, 110) + '…” will be removed.' : 'This empty question will be removed.',
            confirmLabel: 'Delete', danger: true,
          });
          if (ok) { sec.questions.splice(qi, 1); paint(); toast('Question removed', 'success'); }
          break;
        }
        case 'q-dup': {
          const sec = draft.sections[si];
          const copyQ = JSON.parse(JSON.stringify(sec.questions[qi]));
          copyQ.id = uid('q');
          sec.questions.splice(qi + 1, 0, copyQ);
          paint(); toast('Question duplicated', 'success'); break;
        }
        case 'q-correct': {
          const q = draft.sections[si].questions[qi];
          q.answer = Number(t.getAttribute('data-o'));
          const box = t.closest('.qedit');
          $$('.optrow', box).forEach((r) => r.classList.toggle('correct', Number(r.getAttribute('data-oi')) === q.answer));
          break;
        }
        case 'validate':
          paintErrors();
          toast(errors.length ? errors.length + ' problem' + (errors.length === 1 ? '' : 's') + ' found' : 'Paper looks good', errors.length ? 'error' : 'success');
          break;
        case 'cancel': {
          const ok = await confirmDialog({
            title: 'Discard changes?', message: 'Anything you have typed in this paper will be lost.',
            confirmLabel: 'Discard', danger: true,
          });
          if (ok) location.hash = '#/teacher';
          break;
        }
        case 'save': {
          paintErrors();
          if (errors.length) {
            toast('Fix ' + errors.length + ' problem' + (errors.length === 1 ? '' : 's') + ' first', 'error');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }
          const payload = {
            id: draft.id, title: draft.title.trim(), examType: draft.examType,
            difficulty: draft.difficulty, language: draft.language,
            durationMin: Number(draft.durationMin),
            marking: {
              correct: Number(draft.marking.correct),
              incorrect: Number(draft.marking.incorrect) || 0,
              unattempted: 0,
            },
            description: draft.description.trim(),
            instructions: draft.instructions.split('\n').map((l) => l.trim()).filter(Boolean),
            sections: draft.sections.map((s) => ({
              name: s.name.trim() || 'Section',
              questions: s.questions.map((q) => q.type === 'numerical'
                ? { type: 'numerical', text: q.text.trim(), answer: Number(q.answer), tolerance: Number(q.tolerance) || 0,
                    unit: q.unit.trim(), topic: q.topic.trim(), difficulty: q.difficulty, explanation: q.explanation.trim() }
                : { type: 'mcq', text: q.text.trim(), options: q.options.map((o) => String(o).trim()), answer: Number(q.answer),
                    topic: q.topic.trim(), difficulty: q.difficulty, explanation: q.explanation.trim() }),
            })),
          };
          const saved = saveExam(payload);
          if (!saved) { toast('Could not save that paper', 'error'); return; }
          toast('“' + saved.title + '” saved', 'success');
          location.hash = '#/teacher';
          break;
        }
        default: break;
      }
    });
  }

  /* Listeners are delegated from `root`, which survives every innerHTML
     rewrite — so wire once here, never inside paint(). Wiring per paint would
     stack a fresh set of handlers on the same element on every re-render. */
  wire();
  paint();
}

/* =============================================================== analytics */
export function analyticsView(root, examId) {
  const a = analytics(examId);
  if (!a) { notFound(root, 'paper'); return; }
  const st = examStats(examId);

  if (!a.attempts) {
    root.innerHTML =
      '<div class="view"><div class="wrap">' +
        '<a class="btn btn-quiet btn-sm" href="#/teacher" style="margin-bottom:14px">' + icon('left') + '<span class="lbl">My Exams</span></a>' +
        '<div class="card"><div class="empty">' +
          '<div class="ico-wrap">' + icon('chart') + '</div>' +
          '<h3>No attempts on “' + esc(a.exam.title) + '” yet</h3>' +
          '<p>Analytics fill in as soon as the paper has been sat once — average score, accuracy, time on task, and which questions the batch found hardest.</p>' +
          '<div style="display:flex;gap:9px;justify-content:center;flex-wrap:wrap">' +
            '<a class="btn btn-primary" href="#/exam/' + esc(examId) + '">' + icon('play') + '<span class="lbl">Take it yourself</span></a>' +
            '<a class="btn btn-ghost" href="#/teacher">' + icon('left') + '<span class="lbl">Back</span></a>' +
          '</div>' +
        '</div></div>' +
      '</div></div>';
    return;
  }

  const spread = a.bestScore - a.worstScore;

  root.innerHTML =
    '<div class="view"><div class="wrap">' +
      '<div class="vhead">' +
        '<div>' +
          '<a class="btn btn-quiet btn-sm" href="#/teacher" style="margin-bottom:10px">' + icon('left') + '<span class="lbl">My Exams</span></a>' +
          '<h1 class="vtitle">Analytics — ' + esc(a.exam.title) + '</h1>' +
          '<p class="vsub">' + plural(a.attempts, 'attempt') + ' · ' + st.questions + ' questions · max ' + a.maxScore + ' marks' +
            (a.students > 1 ? ' · ' + a.students + ' distinct names' : '') + '</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="btn btn-ghost" type="button" data-act="export">' + icon('download') + '<span class="lbl">Export paper</span></button>' +
          (a.exam.custom ? '<a class="btn btn-ghost" href="#/builder/' + esc(examId) + '">' + icon('edit') + '<span class="lbl">Edit</span></a>' : '') +
        '</div>' +
      '</div>' +

      '<div class="grid g-stats" style="margin-bottom:22px">' +
        tstat('trophy', 'Average score', a.avgScore, 'of ' + a.maxScore + ' marks', 'brand') +
        tstat('target', 'Average accuracy', a.avgAccuracy + '%', 'correct ÷ attempted', 'ok') +
        tstat('clock', 'Average time', fmtDuration(a.avgTime), 'of ' + a.exam.durationMin + ' min allowed', '') +
        tstat('spark', 'Top score', a.bestScore, 'spread of ' + (Math.round(spread * 10) / 10) + ' marks', 'warn') +
        tstat('alert', 'Lowest score', a.worstScore, 'needs a second look', 'bad') +
      '</div>' +

      '<h2 class="section-title">' + icon('layers') + 'Section averages</h2>' +
      '<div class="card"><div class="tbl-scroll"><table class="tbl"><thead><tr>' +
        '<th>Section</th><th class="num">Correct</th><th class="num">Wrong</th><th class="num">Skipped</th><th style="min-width:150px">Class accuracy</th>' +
      '</tr></thead><tbody>' + sectionRows(a) + '</tbody></table></div></div>' +

      '<h2 class="section-title">' + icon('alert') + 'Hardest questions' +
        '<span class="count">lowest correct rate first</span></h2>' +
      '<div class="card"><div class="tbl-scroll"><table class="tbl tbl-mini"><thead><tr>' +
        '<th style="width:44px">Q#</th><th>Question</th><th>Topic</th><th style="min-width:150px">Correct rate</th>' +
        '<th class="num">Right</th><th class="num">Wrong</th><th class="num">Skipped</th>' +
      '</tr></thead><tbody>' +
        a.perQuestion.map((q, i) => {
          const tone = q.correctRate >= 70 ? 'ok' : q.correctRate >= 40 ? 'warn' : 'bad';
          return '<tr>' +
            '<td class="num" style="font-weight:800">' + (i + 1) + '</td>' +
            '<td style="max-width:46ch"><span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(q.text) + '">' + esc(q.text) + '</span></td>' +
            '<td><span class="pill">' + esc(q.topic || '—') + '</span></td>' +
            '<td><div class="diffbar">' + progressBar(q.correctRate, tone) + '<span class="pct">' + q.correctRate + '%</span></div></td>' +
            '<td class="num" style="color:var(--green);font-weight:700">' + q.correct + '</td>' +
            '<td class="num" style="color:var(--red);font-weight:700">' + q.incorrect + '</td>' +
            '<td class="num" style="color:var(--fg-faint)">' + q.unattempted + '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div></div>' +

      '<h2 class="section-title">' + icon('user') + 'Attempts' +
        '<span class="count">newest first</span></h2>' +
      '<div class="card"><div class="tbl-scroll"><table class="tbl"><thead><tr>' +
        '<th>Student</th><th>Submitted</th><th class="num">Score</th><th class="num">Accuracy</th>' +
        '<th class="num">Correct</th><th class="num">Wrong</th><th class="num">Time</th><th></th>' +
      '</tr></thead><tbody>' +
        a.attemptsList.map((att) => {
          const r = att.result || {};
          const tone = r.percent >= 70 ? 'var(--green)' : r.percent >= 40 ? 'var(--amber)' : 'var(--red)';
          return '<tr>' +
            '<td style="font-weight:800">' + esc(att.studentName) + '</td>' +
            '<td style="color:var(--fg-faint);font-size:12.6px">' + fmtDate(att.submittedAt) +
              (att.submitMeta && att.submitMeta.auto ? ' <span class="pill pill-warn">auto</span>' : '') + '</td>' +
            '<td class="num" style="font-weight:800;color:' + tone + '">' + r.score + ' / ' + r.maxScore + '</td>' +
            '<td class="num">' + r.accuracy + '%</td>' +
            '<td class="num" style="color:var(--green)">' + r.correct + '</td>' +
            '<td class="num" style="color:var(--red)">' + r.incorrect + '</td>' +
            '<td class="num">' + fmtDuration(r.timeSpent || 0) + '</td>' +
            '<td><a class="btn btn-quiet btn-sm" href="#/result/' + esc(att.id) + '">' + icon('eye') + '</a></td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div></div>' +
    '</div></div>';

  on(root, 'click', '[data-act="export"]', () => exportPaper(examId));
}

function sectionRows(a) {
  const agg = {};
  a.attemptsList.forEach((att) => {
    (att.result ? att.result.sections : []).forEach((s) => {
      if (!agg[s.id]) agg[s.id] = { name: s.name, correct: 0, incorrect: 0, unattempted: 0, n: 0 };
      agg[s.id].correct += s.correct; agg[s.id].incorrect += s.incorrect;
      agg[s.id].unattempted += s.unattempted; agg[s.id].n++;
    });
  });
  const rows = Object.values(agg);
  if (!rows.length) return '<tr><td colspan="5" style="color:var(--fg-faint)">No section data.</td></tr>';
  return rows.map((s) => {
    const attempted = s.correct + s.incorrect;
    const acc = attempted ? Math.round((s.correct / attempted) * 100) : 0;
    const tone = acc >= 70 ? 'ok' : acc >= 40 ? 'warn' : 'bad';
    const per = (v) => Math.round((v / s.n) * 10) / 10;
    return '<tr><td style="font-weight:800">' + esc(s.name) + '</td>' +
      '<td class="num" style="color:var(--green);font-weight:700">' + per(s.correct) + '</td>' +
      '<td class="num" style="color:var(--red);font-weight:700">' + per(s.incorrect) + '</td>' +
      '<td class="num" style="color:var(--fg-faint)">' + per(s.unattempted) + '</td>' +
      '<td><div class="diffbar">' + progressBar(acc, tone) + '<span class="pct">' + acc + '%</span></div></td></tr>';
  }).join('');
}
