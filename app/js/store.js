/* ==========================================================================
   Sarv Pariksha — store
   --------------------------------------------------------------------------
   Single source of truth for exams, questions, attempts and the student
   profile. Everything persists to localStorage under one versioned key, so
   the platform runs with no backend and no environment variables.

   The public surface is deliberately small and backend-agnostic: swapping
   localStorage for Supabase later means reimplementing `load` and `persist`
   only. No view reads localStorage directly.

   Timing uses the wall clock (startedAt + duration) rather than an
   accumulated counter, so a refresh or a closed tab cannot pause the paper.
   ========================================================================== */

import { SEED_EXAMS } from './seed.js';

const KEY = 'sarvpariksha.store.v1';

/* ------------------------------------------------------------------ utils */
export const uid = (p = 'id') =>
  p + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

const now = () => Date.now();

/* ------------------------------------------------------------------- state */
let state = {
  version: 1,
  exams: {},       // id -> normalised exam
  questions: {},   // qid -> question (carries examId + sectionId)
  order: [],       // exam ids in display order
  attempts: {},    // attemptId -> attempt
  attemptOrder: [],
  profile: { name: '' },
  seeded: false,
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(reason) {
  listeners.forEach((fn) => {
    try { fn(reason); } catch (e) { console.error('[store] listener failed', e); }
  });
}

/* ------------------------------------------------------------- persistence */
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    /* Private-mode or quota errors must not break an in-flight paper. */
    console.warn('[store] could not persist:', err && err.message);
  }
}

function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (err) { raw = null; }

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && parsed.exams) {
        state = Object.assign(state, parsed);
        return;
      }
    } catch (err) {
      console.warn('[store] corrupt payload, reseeding:', err && err.message);
    }
  }
  seed();
}

/* ------------------------------------------------------------------ seeding */
/* Flatten the seed format into the normalised shape the views consume:
   questions live in one map, exams hold only ordered id references.       */
function normalise(examDef, { custom = false, createdAt = null } = {}) {
  const exam = {
    id: examDef.id,
    title: examDef.title,
    examType: examDef.examType || 'Custom',
    difficulty: examDef.difficulty || 'Mixed',
    language: examDef.language || 'English',
    durationMin: Number(examDef.durationMin) || 10,
    marking: Object.assign({ correct: 4, incorrect: -1, unattempted: 0 }, examDef.marking || {}),
    description: examDef.description || '',
    instructions: Array.isArray(examDef.instructions) ? examDef.instructions.slice() : [],
    sections: [],
    custom,
    createdAt: createdAt || now(),
  };

  (examDef.sections || []).forEach((sec, si) => {
    const sectionId = sec.id || exam.id + '-s' + si;
    const questionIds = [];

    (sec.questions || []).forEach((q, qi) => {
      const qid = q.id || sectionId + '-q' + qi;
      state.questions[qid] = {
        id: qid,
        examId: exam.id,
        sectionId,
        type: q.type === 'numerical' ? 'numerical' : 'mcq',
        topic: q.topic || '',
        difficulty: q.difficulty || 'medium',
        text: q.text || '',
        options: q.type === 'numerical' ? [] : (q.options || []).slice(0, 4),
        answer: q.answer,
        tolerance: q.type === 'numerical' ? (q.tolerance == null ? 0.01 : Number(q.tolerance)) : 0,
        unit: q.unit || '',
        explanation: q.explanation || '',
      };
      questionIds.push(qid);
    });

    if (!questionIds.length) return;
    exam.sections.push({ id: sectionId, name: sec.name || 'Section ' + (si + 1), questionIds });
  });

  return exam;
}

function seed() {
  state.exams = {};
  state.questions = {};
  state.order = [];
  state.attempts = {};
  state.attemptOrder = [];

  SEED_EXAMS.forEach((def) => {
    const exam = normalise(def, { custom: false });
    if (!exam.sections.length) return;
    state.exams[exam.id] = exam;
    state.order.push(exam.id);
  });

  state.seeded = true;
  persist();
}

/* ------------------------------------------------------------- exam access */
export const getExams = () => state.order.map((id) => state.exams[id]).filter(Boolean);

export const getExam = (id) => state.exams[id] || null;

export const getCustomExams = () => getExams().filter((e) => e.custom);

export const getLibraryExams = () => getExams().filter((e) => !e.custom);

export function getQuestion(qid) { return state.questions[qid] || null; }

/* Every question of an exam, in order, each annotated with its section. */
export function getPaper(examId) {
  const exam = state.exams[examId];
  if (!exam) return [];
  const out = [];
  exam.sections.forEach((sec) => {
    sec.questionIds.forEach((qid, i) => {
      const q = state.questions[qid];
      if (q) out.push(Object.assign({}, q, {
        sectionName: sec.name,
        sectionId: sec.id,
        indexInSection: i,
      }));
    });
  });
  return out;
}

export function examStats(examId) {
  const paper = getPaper(examId);
  const exam = state.exams[examId];
  if (!exam) return { questions: 0, mcq: 0, numerical: 0, sections: 0, totalMarks: 0, perQuestion: 0 };
  const mcq = paper.filter((q) => q.type === 'mcq').length;
  return {
    questions: paper.length,
    mcq,
    numerical: paper.length - mcq,
    sections: exam.sections.length,
    totalMarks: paper.length * exam.marking.correct,
    perQuestion: paper.length ? Math.round(((exam.durationMin * 60) / paper.length) * 10) / 10 : 0,
  };
}

/* ----------------------------------------------------------------- profile */
export const getProfile = () => Object.assign({ name: '' }, state.profile);

export function setProfile(patch) {
  state.profile = Object.assign({}, state.profile, patch || {});
  persist();
  emit('profile');
}

/* ---------------------------------------------------------------- attempts */
const ATTEMPT_STATES = {
  NOT_VISITED: 'not-visited',
  NOT_ANSWERED: 'not-answered',
  ANSWERED: 'answered',
  MARKED: 'marked',
  ANSWERED_MARKED: 'answered-marked',
};
export { ATTEMPT_STATES };

export const getAttempt = (id) => state.attempts[id] || null;

export const getAttempts = () =>
  state.attemptOrder.map((id) => state.attempts[id]).filter(Boolean);

export const getAttemptsFor = (examId) =>
  getAttempts().filter((a) => a.examId === examId);

export const getSubmittedAttempts = () => getAttempts().filter((a) => a.status === 'submitted');

/* The single paper currently in progress, if any. */
export function getActiveAttempt() {
  return getAttempts().find((a) => a.status === 'in-progress') || null;
}

export function remainingSec(attempt) {
  if (!attempt) return 0;
  const total = attempt.durationMin * 60;
  const elapsed = Math.floor((now() - attempt.startedAt) / 1000);
  return Math.max(0, total - elapsed);
}

export function elapsedSec(attempt) {
  if (!attempt) return 0;
  const end = attempt.status === 'submitted' ? attempt.submittedAt : now();
  return Math.max(0, Math.min(attempt.durationMin * 60, Math.floor((end - attempt.startedAt) / 1000)));
}

export function startAttempt(examId, studentName) {
  const exam = state.exams[examId];
  if (!exam) throw new Error('Unknown exam: ' + examId);

  const paper = getPaper(examId);
  if (!paper.length) throw new Error('That paper has no questions yet.');

  /* Only one live paper at a time — mirrors a real exam hall. */
  const existing = getActiveAttempt();
  if (existing) {
    if (existing.examId === examId) return existing;
    submitAttempt(existing.id, { auto: true, reason: 'superseded' });
  }

  const attempt = {
    id: uid('att'),
    examId,
    examTitle: exam.title,
    studentName: (studentName || state.profile.name || 'Student').trim(),
    startedAt: now(),
    submittedAt: null,
    durationMin: exam.durationMin,
    marking: clone(exam.marking),
    status: 'in-progress',
    questionIds: paper.map((q) => q.id),
    responses: {},   // qid -> raw value
    flags: {},       // qid -> true (marked for review)
    visited: {},     // qid -> true
    result: null,
    submitMeta: null,
  };

  if (studentName && studentName.trim()) state.profile.name = studentName.trim();

  state.attempts[attempt.id] = attempt;
  state.attemptOrder.push(attempt.id);
  persist();
  emit('attempt:start');
  return attempt;
}

/* A live snapshot of the attempt with its derived per-question state. */
export function attemptView(attemptId) {
  const a = state.attempts[attemptId];
  if (!a) return null;
  const states = {};
  a.questionIds.forEach((qid) => {
    states[qid] = questionState(a, qid);
  });
  return Object.assign({}, a, { states, remaining: remainingSec(a), elapsed: elapsedSec(a) });
}

function hasResponse(a, qid) {
  const v = a.responses[qid];
  if (v === undefined || v === null || v === '') return false;
  return true;
}

function questionState(a, qid) {
  const answered = hasResponse(a, qid);
  const marked = !!a.flags[qid];
  const visited = !!a.visited[qid];
  if (answered && marked) return ATTEMPT_STATES.ANSWERED_MARKED;
  if (answered) return ATTEMPT_STATES.ANSWERED;
  if (marked) return ATTEMPT_STATES.MARKED;
  if (visited) return ATTEMPT_STATES.NOT_ANSWERED;
  return ATTEMPT_STATES.NOT_VISITED;
}

export function setResponse(attemptId, qid, value) {
  const a = state.attempts[attemptId];
  if (!a || a.status !== 'in-progress') return null;
  if (value === undefined || value === null || value === '') delete a.responses[qid];
  else a.responses[qid] = value;
  a.visited[qid] = true;
  persist();
  emit('attempt:response');
  return questionState(a, qid);
}

export function clearResponse(attemptId, qid) {
  const a = state.attempts[attemptId];
  if (!a || a.status !== 'in-progress') return null;
  delete a.responses[qid];
  persist();
  emit('attempt:response');
  return questionState(a, qid);
}

export function toggleFlag(attemptId, qid, on) {
  const a = state.attempts[attemptId];
  if (!a || a.status !== 'in-progress') return null;
  if (on === undefined) on = !a.flags[qid];
  if (on) a.flags[qid] = true; else delete a.flags[qid];
  a.visited[qid] = true;
  persist();
  emit('attempt:flag');
  return questionState(a, qid);
}

export function markVisited(attemptId, qid) {
  const a = state.attempts[attemptId];
  if (!a || a.visited[qid]) return;
  a.visited[qid] = true;
  persist();
}

/* Seconds spent on one question. Called every tick by the runner, so it does
   not write to localStorage — call flush() when leaving a question. */
export function addQuestionTime(attemptId, qid, sec) {
  const a = state.attempts[attemptId];
  if (!a || a.status !== 'in-progress' || !qid) return;
  if (!a.timePerQuestion) a.timePerQuestion = {};
  a.timePerQuestion[qid] = (a.timePerQuestion[qid] || 0) + sec;
}

export function flush(attemptId) {
  if (attemptId && !state.attempts[attemptId]) return;
  persist();
}

/* ----------------------------------------------------------------- scoring */
function parseNumber(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  const cleaned = v.replace(/[,₹\s]/g, '').replace(/^=/, '');
  if (cleaned === '' || isNaN(Number(cleaned))) return null;
  return Number(cleaned);
}
export { parseNumber };

export function isCorrect(q, response) {
  if (response === undefined || response === null || response === '') return false;
  if (q.type === 'numerical') {
    const got = parseNumber(response);
    if (got === null) return false;
    const tol = q.tolerance == null ? 0.01 : Number(q.tolerance);
    return Math.abs(got - Number(q.answer)) <= Math.max(tol, 1e-9);
  }
  return Number(response) === Number(q.answer);
}

export function scoreAttempt(attempt) {
  const exam = state.exams[attempt.examId];
  const marking = attempt.marking || (exam && exam.marking) || { correct: 4, incorrect: -1, unattempted: 0 };
  const paper = getPaper(attempt.examId);
  const byId = {};
  paper.forEach((q) => { byId[q.id] = q; });

  let score = 0, correct = 0, incorrect = 0, unattempted = 0;
  const perSection = {};
  const perQuestion = [];

  (exam ? exam.sections : []).forEach((s) => {
    perSection[s.id] = {
      id: s.id, name: s.name, questions: 0, correct: 0, incorrect: 0,
      unattempted: 0, score: 0, max: 0, timeSpent: 0,
    };
  });

  paper.forEach((q) => {
    const response = attempt.responses[q.id];
    const answered = hasResponse(attempt, q.id);
    const right = answered && isCorrect(q, response);
    const sec = perSection[q.sectionId] ||
      (perSection[q.sectionId] = { id: q.sectionId, name: q.sectionName, questions: 0, correct: 0, incorrect: 0, unattempted: 0, score: 0, max: 0, timeSpent: 0 });

    sec.questions++;
    sec.max = Math.round((sec.max + marking.correct) * 100) / 100;

    let outcome;
    if (!answered) { outcome = 'unattempted'; unattempted++; sec.unattempted++; score += (marking.unattempted || 0); }
    else if (right) { outcome = 'correct'; correct++; sec.correct++; score += marking.correct; sec.score += marking.correct; }
    else { outcome = 'incorrect'; incorrect++; sec.incorrect++; score += marking.incorrect; sec.score += marking.incorrect; }

    score = Math.round(score * 100) / 100;
    sec.score = Math.round(sec.score * 100) / 100;

    perQuestion.push({
      id: q.id,
      sectionName: q.sectionName,
      topic: q.topic,
      type: q.type,
      outcome,
      response: answered ? response : null,
      answer: q.answer,
      timeSpent: (attempt.timePerQuestion && attempt.timePerQuestion[q.id]) || 0,
    });
  });

  const attempted = correct + incorrect;
  const maxScore = paper.length * marking.correct;

  return {
    score: Math.round(score * 100) / 100,
    maxScore: Math.round(maxScore * 100) / 100,
    correct, incorrect, unattempted, attempted,
    total: paper.length,
    accuracy: attempted ? Math.round((correct / attempted) * 1000) / 10 : 0,
    percent: maxScore ? Math.round((score / maxScore) * 1000) / 10 : 0,
    sections: Object.values(perSection),
    perQuestion,
    timeSpent: elapsedSec(attempt),
    marking,
  };
}

export function submitAttempt(attemptId, meta) {
  const a = state.attempts[attemptId];
  if (!a || a.status !== 'in-progress') return a;
  a.status = 'submitted';
  a.submittedAt = now();
  a.submitMeta = Object.assign({ auto: false, reason: 'manual' }, meta || {});
  a.result = scoreAttempt(a);
  persist();
  emit('attempt:submit');
  return a;
}

/* Re-open a submitted paper as read-only. */
export function getResult(attemptId) {
  const a = state.attempts[attemptId];
  if (!a) return null;
  if (!a.result) a.result = scoreAttempt(a);
  return { attempt: a, result: a.result, exam: state.exams[a.examId] || null };
}

export function deleteAttempt(attemptId) {
  if (!state.attempts[attemptId]) return false;
  delete state.attempts[attemptId];
  state.attemptOrder = state.attemptOrder.filter((id) => id !== attemptId);
  persist();
  emit('attempt:delete');
  return true;
}

/* ---------------------------------------------------------------- analytics */
/* Aggregated across every submitted attempt of one exam — this is what the
   teacher dashboard shows as question-wise difficulty.                     */
export function analytics(examId) {
  const exam = state.exams[examId];
  if (!exam) return null;
  const attempts = getSubmittedAttempts().filter((a) => a.examId === examId);
  const paper = getPaper(examId);

  const perQuestion = paper.map((q) => ({
    id: q.id, topic: q.topic, sectionName: q.sectionName, type: q.type,
    text: q.text, attempts: 0, correct: 0, incorrect: 0, unattempted: 0,
  }));
  const byId = {};
  perQuestion.forEach((r) => { byId[r.id] = r; });

  let totalScore = 0, totalAccuracy = 0, totalTime = 0, best = null, worst = null;

  attempts.forEach((a) => {
    const r = a.result || scoreAttempt(a);
    totalScore += r.score;
    totalAccuracy += r.accuracy;
    totalTime += r.timeSpent || 0;
    if (!best || r.score > best.score) best = r;
    if (!worst || r.score < worst.score) worst = r;
    r.perQuestion.forEach((pq) => {
      const row = byId[pq.id];
      if (!row) return;
      row.attempts++;
      row[pq.outcome]++;
    });
  });

  perQuestion.forEach((row) => {
    row.correctRate = row.attempts ? Math.round((row.correct / row.attempts) * 100) : 0;
  });

  return {
    exam,
    attempts: attempts.length,
    students: new Set(attempts.map((a) => (a.studentName || '').toLowerCase())).size,
    avgScore: attempts.length ? Math.round((totalScore / attempts.length) * 10) / 10 : 0,
    avgAccuracy: attempts.length ? Math.round((totalAccuracy / attempts.length) * 10) / 10 : 0,
    avgTime: attempts.length ? Math.round(totalTime / attempts.length) : 0,
    bestScore: best ? best.score : 0,
    worstScore: worst ? worst.score : 0,
    maxScore: paper.length * exam.marking.correct,
    perQuestion: perQuestion.slice().sort((x, y) => x.correctRate - y.correctRate),
    hardest: perQuestion.slice().sort((x, y) => x.correctRate - y.correctRate).slice(0, 5),
    attemptsList: attempts.slice().sort((x, y) => y.submittedAt - x.startedAt),
  };
}

/* ---------------------------------------------------------- teacher authoring */
/* Accepts the same shape as a seed exam, so the builder UI can round-trip
   questions straight from getPaper() and back.                              */
export function saveExam(def) {
  const isNew = !def.id || !state.exams[def.id];
  const id = def.id || uid('exam');

  if (state.exams[id]) {
    /* Drop the old questions so edits do not leak stale entries. */
    Object.keys(state.questions).forEach((qid) => {
      if (state.questions[qid].examId === id) delete state.questions[qid];
    });
    state.order = state.order.filter((x) => x !== id);
  }

  const createdAt = isNew ? now() : (def.createdAt || now());
  const exam = normalise(Object.assign({}, def, { id }), { custom: true, createdAt });
  if (!exam.sections.length) return null;

  state.exams[id] = exam;
  state.order.push(id);
  persist();
  emit('exam:save');
  return exam;
}

export function deleteExam(examId) {
  const exam = state.exams[examId];
  if (!exam || !exam.custom) return false;
  Object.keys(state.questions).forEach((qid) => {
    if (state.questions[qid].examId === examId) delete state.questions[qid];
  });
  delete state.exams[examId];
  state.order = state.order.filter((x) => x !== examId);
  getAttemptsFor(examId).forEach((a) => deleteAttempt(a.id));
  persist();
  emit('exam:delete');
  return true;
}

/* --------------------------------------------------------------- maintenance */
export function resetAll() {
  state = {
    version: 1, exams: {}, questions: {}, order: [],
    attempts: {}, attemptOrder: [], profile: { name: '' }, seeded: false,
  };
  seed();
  emit('reset');
}

export function storageSize() {
  try { return (localStorage.getItem(KEY) || '').length; } catch (e) { return 0; }
}

/* --------------------------------------------------------------------- boot */
export function init() {
  load();
  /* An attempt whose window closed while the tab was shut is finalised here
     so the student still gets a scored result instead of a stuck paper. */
  let changed = false;
  getAttempts().forEach((a) => {
    if (a.status === 'in-progress' && remainingSec(a) <= 0) {
      a.status = 'submitted';
      a.submittedAt = a.startedAt + a.durationMin * 60 * 1000;
      a.submitMeta = { auto: true, reason: 'time-up' };
      a.result = scoreAttempt(a);
      changed = true;
    }
  });
  if (changed) persist();
  return state;
}
