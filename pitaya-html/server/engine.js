// Pathway, diagnostic and scoring rules (server only).
"use strict";

function inferPathway(answers) {
  const selected = (answers.q5 ?? []).filter(id => !["open", "unsure"].includes(id));
  const interests = (selected.length ? selected : answers.q4 ?? []).join(" ");
  if (/finance|financeiro|accounting/.test(interests)) return "finance";
  if (/retail|vendas|entrepreneur|empreended|business/.test(interests)) return "retail";
  if (/customer|atendimento|reception/.test(interests)) return "service";
  if (/admin|office|escritorio|logistics|logistica|data-entry/.test(interests)) return "administrative";
  return "general";
}

/** True when the learner has used at least one of the listed tools (q6). */
const hasUsedTools = (answers) =>
  (answers.q6 ?? []).some((item) => !["none", "unsure"].includes(item));

function buildDiagnosticQueue(pathway, familiar = false, random = Math.random) {
  return require("./diagnostic.js").buildQueue(pathway, familiar, random);
}

/** Adapt only the upcoming question: a correct answer brings a harder related item forward;
 * an incorrect or “not yet” answer brings a simpler item forward. Completed answers never move. */
function adaptDiagnosticQueue(
  queue,
  currentIndex,
  isCorrect,
  questions,
) {
  const currentId = queue[currentIndex];
  const current = questions.find((question) => question.id === currentId);
  if (!current || currentIndex >= queue.length - 1) return queue;
  const upcoming = queue.slice(currentIndex + 1);
  const targetDifficulty = isCorrect ? Math.min(3, current.difficulty + 1) : Math.max(1, current.difficulty - 1);
  const related = upcoming
    .map((id) => questions.find((question) => question.id === id))
    .find((question) => question && question.competencyId === current.competencyId && question.difficulty === targetDifficulty);
  const fallback = upcoming
    .map((id) => questions.find((question) => question.id === id))
    .find((question) => question && question.difficulty === targetDifficulty);
  const selected = related ?? fallback;
  if (!selected) return queue;
  const next = [...queue];
  const selectedIndex = next.indexOf(selected.id, currentIndex + 1);
  const displaced = next[currentIndex + 1];
  if (selectedIndex > currentIndex + 1 && displaced) {
    next[currentIndex + 1] = selected.id;
    next[selectedIndex] = displaced;
 }
  return next;
}

function gradeAnswers(
  questions,
  answers,
  answerKey,
) {
  const correct = questions.filter((question) => answers[question.id] === answerKey[question.id]).length;
  const score = questions.length === 0 ? 0 : Math.round((correct / questions.length) * 100);
  const criticalPassed = questions
    .filter((question) => question.criticalSafety)
    .every((question) => answers[question.id] === answerKey[question.id]);
  return { score, passed: score >= 80 && criticalPassed, criticalPassed };
}

function knowledgeState(evidenceCount, correctCount) {
  if (evidenceCount === 0) return "not_assessed";
  if (evidenceCount < 2) return "developing";
  if (correctCount >= 2) return "demonstrated";
  if (correctCount >= 1) return "developing";
  return "foundational";
}

module.exports = { inferPathway, hasUsedTools, buildDiagnosticQueue, adaptDiagnosticQueue, gradeAnswers, knowledgeState };
