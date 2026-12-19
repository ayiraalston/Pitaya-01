// Pathway, diagnostic and scoring rules (server only).
"use strict";

const careerQuestions = {
  administrative: ["XLS-03-Q001", "DOC-05-Q001", "VDO-02-Q001", "XLS-05-Q001"],
  finance: ["XLS-03-Q001", "XLS-05-Q001", "ERP-01-Q001", "DOC-05-Q001"],
  retail: ["WPP-03-Q001", "POS-03-Q001", "XLS-03-Q001", "INV-02-Q001"],
  service: ["WPP-03-Q001", "CRM-01-Q001", "VDO-02-Q001", "EML-04-Q001"],
  general: ["XLS-03-Q001", "DOC-05-Q001", "VDO-02-Q001", "EML-04-Q001"],
};

function inferPathway(answers) {
  const interests = [...(answers["q4"] ?? []), ...(answers["q5"] ?? [])].join(" ");
  if (/finance|financeiro|accounting/.test(interests)) return "finance";
  if (/retail|vendas|entrepreneur|empreended|business/.test(interests)) return "retail";
  if (/customer|atendimento|reception/.test(interests)) return "service";
  if (/admin|office|escritorio|logistics|logistica|data-entry/.test(interests)) return "administrative";
  return "general";
}

function buildDiagnosticQueue(pathway, familiar = false) {
  const foundation = familiar
    ? ["DIG-03-Q001", "EML-03-Q001", "SEC-01-Q001", "CLD-04-Q001", "JOB-04-Q001", "SEC-05-Q001"]
    : ["DIG-02-Q001", "EML-03-Q001", "SEC-01-Q001", "CLD-04-Q001", "JOB-04-Q001", "DIG-03-Q001"];
  return [...foundation, ...(careerQuestions[pathway] ?? careerQuestions.general)];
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
  if (correctCount >= 2 && correctCount / evidenceCount >= 0.8) return "demonstrated";
  if (correctCount >= 1) return "developing";
  return "foundational";
}

module.exports = { inferPathway, buildDiagnosticQueue, adaptDiagnosticQueue, gradeAnswers, knowledgeState };
