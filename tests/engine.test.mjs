/* ==========================================================================
   Sarv Pariksha — engine tests
   --------------------------------------------------------------------------
   Run with plain Node, no dependencies and no build step:

       node tests/engine.test.mjs

   Covers the parts that must never be wrong: seeding, question counts, the
   marking arithmetic for each paper type, numerical tolerance, persistence
   across a reload, expiry auto-submit, analytics and teacher authoring.

   The DOM is not involved — store.js and ui.js are pure modules, and the
   localStorage shim below stands in for the browser's.
   ========================================================================== */

/* --- localStorage shim (must exist before store.js is imported) --------- */
class MemStorage {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
  clear() { this.m.clear(); }
  key(i) { return Array.from(this.m.keys())[i] ?? null; }
  get length() { return this.m.size; }
}
globalThis.localStorage = new MemStorage();

/* --- tiny assertion harness --------------------------------------------- */
let pass = 0, fail = 0;
const failures = [];

function ok(cond, label, extra) {
  if (cond) { pass++; }
  else { fail++; failures.push(label + (extra ? '  →  ' + extra : '')); }
}
function eq(actual, expected, label) {
  const a = JSON.stringify(actual), b = JSON.stringify(expected);
  const good = a === b;
  line(good, label + (good ? '' : '  →  got ' + a + ', expected ' + b));
}
function near(actual, expected, label, eps = 0.011) {
  const good = Math.abs(Number(actual) - Number(expected)) <= eps;
  line(good, label + (good ? '' : '  →  got ' + actual + ', expected ~' + expected));
}
function group(name) { process.stdout.write('\n\x1b[1m' + name + '\x1b[0m\n'); }
function line(cond, label) {
  ok(cond, label);
  process.stdout.write((cond ? '  \x1b[32m✓\x1b[0m ' : '  \x1b[31m✗\x1b[0m ') + label + '\n');
}

/* --- import under test --------------------------------------------------- */
const store = await import('../app/js/store.js');
const { esc } = await import('../app/js/ui.js');

/* ==================================================================== seed */
group('Seeding');
store.init();

const exams = store.getExams();
line(exams.length === 4, 'four papers seeded (found ' + exams.length + ')');

const byId = {};
exams.forEach((e) => { byId[e.id] = e; });
['demo-sample-01', 'jee-main-mock-01', 'neet-mock-01', 'upsc-prelims-mini-01']
  .forEach((id) => line(!!byId[id], 'paper present: ' + id));

const counts = {
  'demo-sample-01': { q: 8, sec: 1, min: 12, c: 4, w: -1 },
  'jee-main-mock-01': { q: 15, sec: 3, min: 45, c: 4, w: -1 },
  'neet-mock-01': { q: 16, sec: 4, min: 50, c: 4, w: -1 },
  'upsc-prelims-mini-01': { q: 10, sec: 1, min: 20, c: 2, w: -0.67 },
};
Object.keys(counts).forEach((id) => {
  const st = store.examStats(id);
  const e = byId[id];
  const c = counts[id];
  line(st.questions === c.q, id + ': ' + st.questions + ' questions (expected ' + c.q + ')');
  line(st.sections === c.sec, id + ': ' + st.sections + ' sections (expected ' + c.sec + ')');
  line(e.durationMin === c.min, id + ': ' + e.durationMin + ' min (expected ' + c.min + ')');
  line(e.marking.correct === c.c && e.marking.incorrect === c.w,
    id + ': marking ' + e.marking.correct + '/' + e.marking.incorrect);
  line(st.totalMarks === c.q * c.c, id + ': max marks ' + st.totalMarks);
});

/* Every question must be resolvable and well-formed. */
group('Question integrity');
let totalQ = 0, badText = 0, badMcq = 0, badNum = 0, noExpl = 0;
exams.forEach((e) => {
  store.getPaper(e.id).forEach((q) => {
    totalQ++;
    if (!q.text || q.text.trim().length < 8) badText++;
    if (!q.explanation || !q.explanation.trim()) noExpl++;
    if (q.type === 'mcq') {
      const filled = q.options.filter((o) => String(o).trim());
      if (filled.length < 2 || q.answer == null || q.answer < 0 || q.answer >= q.options.length) badMcq++;
    } else if (q.type === 'numerical') {
      if (q.answer === '' || isNaN(Number(q.answer))) badNum++;
    } else badMcq++;
  });
});
line(totalQ === 49, 'question bank holds ' + totalQ + ' questions (expected 49)');
line(badText === 0, badText + ' questions with missing/short text');
line(badMcq === 0, badMcq + ' MCQs with bad options or answer index');
line(badNum === 0, badNum + ' numericals with a non-numeric answer');
line(noExpl === 0, noExpl + ' questions missing an explanation');

/* ============================================================== scoring */
group('Scoring — perfect, all-wrong, all-blank');

function attemptAll(examId, answerFn, name) {
  const a = store.startAttempt(examId, name || 'Tester');
  store.getPaper(examId).forEach((q, i) => {
    const v = answerFn(q, i);
    if (v !== undefined && v !== null) store.setResponse(a.id, q.id, v);
  });
  store.submitAttempt(a.id);
  return store.getAttempt(a.id).result;
}

const right = (q) => (q.type === 'mcq' ? q.answer : String(q.answer));
const wrong = (q) => (q.type === 'mcq' ? (q.answer + 1) % q.options.length : String(Number(q.answer) + 1000));

const jeePerfect = attemptAll('jee-main-mock-01', right, 'Perfect');
line(jeePerfect.correct === 15 && jeePerfect.incorrect === 0, 'JEE perfect: 15/15 correct');
line(jeePerfect.score === 60 && jeePerfect.maxScore === 60, 'JEE perfect score ' + jeePerfect.score + '/60');
line(jeePerfect.accuracy === 100 && jeePerfect.percent === 100, 'JEE perfect: 100% accuracy and score');
line(jeePerfect.sections.length === 3 && jeePerfect.sections.every((s) => s.correct === 5),
  'JEE perfect: all three sections 5/5');

const jeeWrong = attemptAll('jee-main-mock-01', wrong, 'AllWrong');
line(jeeWrong.incorrect === 15 && jeeWrong.correct === 0, 'JEE all-wrong: 15 incorrect');
line(jeeWrong.score === -15, 'JEE all-wrong score ' + jeeWrong.score + ' (expected −15)');
line(jeeWrong.percent === -25, 'JEE all-wrong percent ' + jeeWrong.percent);

const jeeBlank = attemptAll('jee-main-mock-01', () => null, 'Blank');
line(jeeBlank.unattempted === 15 && jeeBlank.score === 0, 'JEE all-blank: 0 with no penalty');
line(jeeBlank.accuracy === 0 && jeeBlank.attempted === 0, 'JEE all-blank: accuracy 0 over 0 attempted');

group('Scoring — half right (mixed marking)');
const jeeHalf = attemptAll('jee-main-mock-01', (q, i) => (i % 2 === 0 ? right(q) : wrong(q)), 'Half');
line(jeeHalf.correct === 8 && jeeHalf.incorrect === 7, 'JEE half: 8 correct / 7 wrong');
line(jeeHalf.score === 8 * 4 + 7 * -1, 'JEE half score ' + jeeHalf.score + ' (expected 25)');
near(jeeHalf.accuracy, Math.round((8 / 15) * 1000) / 10, 'JEE half accuracy');

group('Scoring — UPSC uses +2 / −0.67');
const upscPerfect = attemptAll('upsc-prelims-mini-01', right, 'UPSC Topper');
line(upscPerfect.score === 20 && upscPerfect.maxScore === 20, 'UPSC perfect ' + upscPerfect.score + '/20');
const upscWrong = attemptAll('upsc-prelims-mini-01', wrong, 'UPSC Guesser');
near(upscWrong.score, -6.7, 'UPSC all-wrong score', 0.011);
line(upscPerfect.marking.correct === 2 && upscPerfect.marking.incorrect === -0.67,
  'UPSC marking frozen into the attempt: +2 / −0.67');

group('Scoring — numerical tolerance');
const demo = store.getExam('demo-sample-01');
const demoPaper = store.getPaper('demo-sample-01');
const ciQ = demoPaper.find((q) => q.type === 'numerical' && q.answer === 2100);
const avgQ = demoPaper.find((q) => q.type === 'numerical' && q.answer === 5.5);
line(!!ciQ && !!avgQ, 'found both seeded numerical questions');
line(store.isCorrect(ciQ, '2100'), 'numerical: "2100" accepted');
line(store.isCorrect(ciQ, ' 2100.25 '), 'numerical: within ±0.5 tolerance accepted');
line(store.isCorrect(ciQ, '₹2,100'), 'numerical: "₹2,100" normalised and accepted');
line(!store.isCorrect(ciQ, '2101'), 'numerical: outside tolerance rejected');
line(store.isCorrect(avgQ, '5.50'), 'numerical: 5.50 == 5.5');
line(!store.isCorrect(avgQ, '5.6'), 'numerical: 5.6 rejected at ±0.01');
line(!store.isCorrect(avgQ, ''), 'numerical: empty string rejected');
line(!store.isCorrect(avgQ, null), 'numerical: null rejected');

group('Scoring — MCQ edge cases');
const mcq = demoPaper.find((q) => q.type === 'mcq');
line(store.isCorrect(mcq, mcq.answer), 'MCQ: numeric index accepted');
line(store.isCorrect(mcq, String(mcq.answer)), 'MCQ: string index accepted');
line(!store.isCorrect(mcq, (mcq.answer + 1) % 4), 'MCQ: wrong index rejected');
line(!store.isCorrect(mcq, 0) || mcq.answer === 0, 'MCQ: option A (index 0) is not auto-rejected as empty');

/* ========================================================= question states */
group('Attempt lifecycle & question states');
const S = store.ATTEMPT_STATES;
const live = store.startAttempt('demo-sample-01', 'Lifecycle');
const lv = () => store.attemptView(live.id);
const q0 = live.questionIds[0], q1 = live.questionIds[1];

line(lv().states[q0] === S.NOT_VISITED, 'fresh question starts as not-visited');
store.markVisited(live.id, q0);
line(lv().states[q0] === S.NOT_ANSWERED, 'visited but blank → not-answered');
store.setResponse(live.id, q0, 1);
line(lv().states[q0] === S.ANSWERED, 'answered → answered');
store.toggleFlag(live.id, q0);
line(lv().states[q0] === S.ANSWERED_MARKED, 'answered + flagged → answered-marked');
store.clearResponse(live.id, q0);
line(lv().states[q0] === S.MARKED, 'cleared but still flagged → marked');
store.toggleFlag(live.id, q0, false);
line(lv().states[q0] === S.NOT_ANSWERED, 'unflagged and blank → not-answered');

line(store.getActiveAttempt() && store.getActiveAttempt().id === live.id, 'active attempt is discoverable');
line(store.remainingSec(live) > 0 && store.remainingSec(live) <= 12 * 60, 'remaining time within the 12-min window');

/* Editing a submitted paper must be refused. */
store.submitAttempt(live.id);
const frozenBefore = JSON.stringify(store.getAttempt(live.id).responses);
store.setResponse(live.id, q1, 2);
line(JSON.stringify(store.getAttempt(live.id).responses) === frozenBefore,
  'submitted paper rejects further responses');
line(store.getAttempt(live.id).status === 'submitted', 'status flips to submitted');

/* ============================================================ persistence */
group('Persistence across a reload');
const keep = store.startAttempt('neet-mock-01', 'Persisted');
store.setResponse(keep.id, keep.questionIds[0], 1);
store.setResponse(keep.id, keep.questionIds[3], '42');
store.toggleFlag(keep.id, keep.questionIds[5]);
const savedId = keep.id;

/* A cache-busting import gives a second, independent module instance that
   must read the same localStorage payload — exactly what a page reload does. */
const fresh = await import('../app/js/store.js?reload=' + Date.now());
fresh.init();
const reloaded = fresh.getAttempt(savedId);
line(!!reloaded, 'attempt survives a reload');
line(reloaded && reloaded.responses[keep.questionIds[0]] === 1, 'MCQ response survived');
line(reloaded && reloaded.responses[keep.questionIds[3]] === '42', 'numerical response survived');
line(reloaded && reloaded.flags[keep.questionIds[5]] === true, 'review flag survived');
line(fresh.getExams().length === 4, 'library reloaded without duplicating');
line(!!fresh.getActiveAttempt(), 'in-progress paper is still resumable after reload');

group('Expiry — a paper whose window closed while the tab was shut');
const expired = fresh.startAttempt('demo-sample-01', 'Expired');
/* Rewrite the start time directly in storage, then boot a third instance. */
const raw = JSON.parse(globalThis.localStorage.getItem('sarvpariksha.store.v1'));
raw.attempts[expired.id].startedAt = Date.now() - (12 * 60 + 300) * 1000;
raw.attempts[expired.id].responses[expired.questionIds[0]] = 2;
globalThis.localStorage.setItem('sarvpariksha.store.v1', JSON.stringify(raw));

const third = await import('../app/js/store.js?reload2=' + Date.now());
third.init();
const after = third.getAttempt(expired.id);
line(after.status === 'submitted', 'expired paper auto-submitted on boot');
line(after.submitMeta && after.submitMeta.auto === true && after.submitMeta.reason === 'time-up',
  'recorded as auto-submitted, reason time-up');
line(!!after.result, 'expired paper still gets a scored result');
line(after.result.total === 8, 'expired paper scored all 8 questions');

/* ============================================================== analytics */
group('Analytics');
const an = third.analytics('jee-main-mock-01');
line(!!an && an.attempts >= 3, 'JEE analytics cover ' + (an ? an.attempts : 0) + ' attempts');
line(an.perQuestion.length === 15, 'question-wise rows for all 15 questions');
line(an.perQuestion.every((r) => r.attempts === an.attempts), 'every question counted once per attempt');
const hardest = an.hardest;
line(Array.isArray(hardest) && hardest.length <= 5, 'hardest list capped at five');
line(an.perQuestion[0].correctRate <= an.perQuestion[an.perQuestion.length - 1].correctRate,
  'rows sorted hardest-first');
near(an.avgScore, an.attemptsList.reduce((n, a) => n + a.result.score, 0) / an.attempts,
  'average score matches the attempt list', 0.06);
line(third.analytics('does-not-exist') === null, 'analytics on an unknown paper returns null');

/* ==================================================== teacher authoring */
group('Teacher authoring');
const created = third.saveExam({
  title: 'Unit Test 1',
  examType: 'Custom',
  durationMin: 15,
  marking: { correct: 3, incorrect: -0.5 },
  description: 'Built by the test suite.',
  instructions: ['Read carefully.'],
  sections: [
    { id: 'a', name: 'Algebra', questions: [
      { type: 'mcq', text: 'What is 2 + 2?', options: ['3', '4', '5', '6'], answer: 1, explanation: 'Arithmetic.' },
      { type: 'numerical', text: 'Solve: 10 / 4', answer: 2.5, tolerance: 0.01, explanation: 'Division.' },
    ] },
    { id: 'b', name: 'Geometry', questions: [
      { type: 'mcq', text: 'Angles in a triangle sum to?', options: ['90°', '180°', '270°', '360°'], answer: 1, explanation: 'Euclid.' },
    ] },
  ],
});
line(!!created, 'paper created');
line(created.custom === true, 'flagged as a teacher paper');
line(third.examStats(created.id).questions === 3, 'three questions registered');
line(third.examStats(created.id).sections === 2, 'two sections registered');
line(third.getCustomExams().length === 1, 'appears in My Exams');
line(third.getLibraryExams().length === 4, 'library papers untouched');

/* The custom marking scheme must be honoured when a student sits it. */
const customRes = (() => {
  const a = third.startAttempt(created.id, 'Custom Marking');
  const p = third.getPaper(created.id);
  third.setResponse(a.id, p[0].id, 1);          // correct  +3
  third.setResponse(a.id, p[1].id, '2.5');      // correct  +3
  third.setResponse(a.id, p[2].id, 0);          // wrong    −0.5
  third.submitAttempt(a.id);
  return third.getAttempt(a.id).result;
})();
line(customRes.score === 5.5, 'custom +3/−0.5 applied: score ' + customRes.score + ' (expected 5.5)');
line(customRes.maxScore === 9, 'custom max marks ' + customRes.maxScore);

/* Editing must replace the old questions rather than leaving strays behind. */
const edited = third.saveExam({
  id: created.id,
  title: 'Unit Test 1 (revised)',
  durationMin: 20,
  marking: { correct: 3, incorrect: -0.5 },
  sections: [{ id: 'a', name: 'Algebra', questions: [
    { type: 'mcq', text: 'What is 3 + 3?', options: ['5', '6', '7', '8'], answer: 1, explanation: 'Arithmetic.' },
  ] }],
});
line(edited && edited.title === 'Unit Test 1 (revised)', 'paper renamed on edit');
line(third.examStats(created.id).questions === 1, 'questions replaced, not appended (now 1)');
line(third.examStats(created.id).sections === 1, 'dropped section removed (now 1)');
line(third.getPaper(created.id).every((q) => q.text.indexOf('3 + 3') >= 0), 'no stale question text left');
line(third.getExams().filter((e) => e.id === created.id).length === 1, 'no duplicate entry in the listing');

/* The attempt scored before the edit must keep its frozen result. */
const customAttempts = third.getAttempts().filter((a) => a.examId === created.id);
line(customAttempts.length === 1, 'one attempt recorded against the teacher paper');
line(customAttempts.length === 1 && customAttempts[0].result.score === 5.5,
  'editing the paper did not disturb the already-scored attempt');

line(third.deleteExam(created.id) === true, 'teacher paper deleted');
line(third.getExam(created.id) === null, 'deleted paper is gone');
line(third.getLibraryExams().length === 4, 'library still intact after delete');
line(third.deleteExam('jee-main-mock-01') === false, 'library papers cannot be deleted');

group('Empty / malformed sections are refused');
line(third.saveExam({ title: 'No sections', sections: [] }) === null, 'rejects a paper with no sections');
line(third.saveExam({ title: 'Empty section', sections: [{ name: 'A', questions: [] }] }) === null,
  'rejects a paper whose only section is empty');

/* ============================================================= utilities */
group('Utilities');
eq(store.parseNumber('  1,234.5 '), 1234.5, 'parseNumber strips commas and spaces');
eq(store.parseNumber('₹2100'), 2100, 'parseNumber strips a currency symbol');
eq(store.parseNumber('abc'), null, 'parseNumber rejects junk');
eq(store.parseNumber(''), null, 'parseNumber rejects an empty string');
eq(store.parseNumber(0), 0, 'parseNumber keeps a genuine zero');

group('Escaping (teacher input reaches innerHTML)');
eq(esc('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;', 'escapes angle brackets');
eq(esc('"><script>alert(1)</script>'), '&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;', 'escapes quotes and tags');
eq(esc("O'Brien & Sons"), "O&#39;Brien &amp; Sons", 'escapes apostrophes and ampersands');
eq(esc(null), '', 'null becomes an empty string');
eq(esc(undefined), '', 'undefined becomes an empty string');
eq(esc(0), '0', 'zero is preserved, not swallowed');

/* ================================================================= report */
process.stdout.write('\n' + '─'.repeat(58) + '\n');
if (fail === 0) {
  process.stdout.write('\x1b[32m\x1b[1mAll ' + pass + ' engine assertions passed.\x1b[0m\n');
  process.exit(0);
} else {
  process.stdout.write('\x1b[31m\x1b[1m' + fail + ' of ' + (pass + fail) + ' assertions FAILED\x1b[0m\n');
  failures.forEach((f) => process.stdout.write('  • ' + f + '\n'));
  process.exit(1);
}
