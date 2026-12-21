// Pathway, grading, catalog, garden and help-guide rules. Run with: npm test (inside server/)
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../engine.js");
const grading = require("../grading.js");
const content = require("../content.js");
const { gardenAreas, gardenAreaProgress } = require("../../js/data/garden-areas.js");
const { diagnosticQuestions, questionsForCompetency, expenseSheet, companionFallback } = content;

const ids = (questions) => questions.map((question) => question.id);

// ---------- Diagnostic and pathway ----------

test("professional goals choose the pathway", () => {
  assert.equal(engine.inferPathway({ q5: ["finance-assistant"] }), "finance");
  assert.equal(engine.inferPathway({ q4: ["retail"], q5: ["customer-service"] }), "service");
  assert.ok(engine.buildDiagnosticQueue("finance").includes("XLS-03-Q001"));
  assert.ok(engine.buildDiagnosticQueue("retail").includes("WPP-03-Q001"));
});
test("a correct answer brings a harder related question forward", () => {
  const queue = ["EML-03-Q001", "DIG-02-Q001", "EML-03-Q002"];
  assert.equal(engine.adaptDiagnosticQueue(queue, 0, true, diagnosticQuestions)[1], "EML-03-Q002");
});
test("answered diagnostic questions stay in place", () => {
  const queue = ["DIG-02-Q001", "EML-03-Q001", "XLS-03-Q001"];
  assert.equal(engine.adaptDiagnosticQueue(queue, 0, false, diagnosticQuestions)[0], "DIG-02-Q001");
});
test("demonstrated knowledge needs two correct answers", () => {
  assert.equal(engine.knowledgeState(1, 1), "developing");
  assert.equal(engine.knowledgeState(2, 2), "demonstrated");
});

// ---------- Grading ----------

test("assessments pass at 80% and fail below it", () => {
  const answers = (correct) =>
    Object.fromEntries(
      ["A", "A", "A", "A", "A"].map((key, index) => [
        `EML-03-Q00${index + 1}`,
        index < correct ? key : "C",
      ]),
    );
  const grade = (correct) => grading.gradeAssessment("EML-03", answers(correct)).result;
  assert.equal(grade(4).score, 80);
  assert.equal(grade(4).passed, true);
  assert.equal(grade(3).score, 60);
  assert.equal(grade(3).passed, false);
});
test("a wrong critical safety answer fails the assessment", () => {
  const questions = [
    { id: "safe", criticalSafety: true },
    ...["a", "b", "c", "d"].map((id) => ({ id })),
  ];
  const key = { safe: "A", a: "A", b: "A", c: "A", d: "A" };
  const result = engine.gradeAnswers(questions, { ...key, safe: "B" }, key);
  assert.equal(result.score, 80);
  assert.equal(result.passed, false);
});
for (const [id, option, value] of [
  ["XLS-03-W002", "C", 750],
  ["XLS-03-W003", "A", 787.5],
  ["XLS-03-W004", "B", 212.5],
  ["XLS-05-W002", "B", 750],
  ["XLS-05-W003", "C", 2],
])
  test(`${id} needs the right option and the right calculation`, () => {
    assert.equal(grading.gradeWorkplacePractice(id, option, value), true);
    assert.equal(grading.gradeWorkplacePractice(id, option), false);
    assert.equal(grading.gradeWorkplacePractice(id, option, value + 1), false);
    assert.equal(grading.gradeWorkplacePractice(id, "D", value), false);
  });
test("calculated values accept comma or point and reject unclear numbers", () => {
  assert.equal(content.parseWorkValue("787,50"), 787.5);
  assert.equal(content.parseWorkValue("787.50"), 787.5);
  assert.equal(content.parseWorkValue(""), undefined);
  assert.equal(content.parseWorkValue("1,000.50"), undefined);
});
test("the expense sheet really adds up to the graded values", () => {
  const unique = expenseSheet.filter(
    (row, index, all) => all.findIndex((other) => other.id === row.id) === index,
  );
  const total = unique
    .filter((r) => r.department === "Finance" && r.status === "Approved" && r.receipt === "Yes")
    .reduce((sum, row) => sum + row.amount, 0);
  assert.equal(total, 750);
  assert.equal(total * 1.05, 787.5);
  assert.equal(1000 - total * 1.05, 212.5);
});

// ---------- Catalog ----------

test("question IDs are unique and every question offers a not-yet answer", () => {
  const all = [...diagnosticQuestions, ...content.workplaceQuestions];
  assert.equal(new Set(ids(all)).size, all.length);
  for (const question of all)
    assert.ok(question.options.some((option) => option.label.pt === "Ainda não sei"), question.id);
});
test("every question has exactly one correct answer, in both languages", () => {
  for (const question of [...diagnosticQuestions, ...content.workplaceQuestions]) {
    const correct = question.options.filter((o) => grading.isCorrectAnswer(question.id, o.id));
    assert.equal(correct.length, 1, question.id);
    for (const text of [question.prompt, question.explanation, ...question.options.map((o) => o.label)])
      assert.ok(text.pt && text.en, question.id);
  }
});
test("markers stay inside the training screens", () => {
  for (const question of diagnosticQuestions)
    for (const { hotspot } of question.options)
      if (hotspot)
        for (const value of [hotspot.x, hotspot.y]) assert.ok(value >= 0 && value <= 100);
});
test("lessons use the reviewed questions in order", () => {
  const list = (prefix, numbers) => numbers.map((number) => `${prefix}${number}`);
  assert.deepEqual(ids(questionsForCompetency("EML-03")), list("EML-03-Q00", [1, 3, 4]));
  assert.deepEqual(ids(questionsForCompetency("XLS-03")), list("XLS-03-W00", [1, 2, 3, 4, 5]));
  assert.deepEqual(ids(questionsForCompetency("XLS-05")), list("XLS-05-W00", [1, 2, 3, 4]));
  assert.deepEqual(questionsForCompetency("missing"), []);
});
test("the only demo profile is the fictional Marlene", () => {
  assert.deepEqual(content.demoProfiles.map((profile) => profile.name), ["Marlene"]);
});

// ---------- Garden ----------

test("garden plants grow only in the related areas", () => {
  const all = gardenAreas.flatMap((area) => area.competencyIds);
  assert.equal(new Set(all).size, all.length, "each skill is in exactly one area");
  assert.equal(all.length, content.competencies.length, "every skill has an area");
  const stages = (...progress) =>
    gardenAreas.map((area) => gardenAreaProgress(area, ...progress).stage);
  assert.deepEqual(stages([], [], ["XLS-03"]), [1, 1, 1, 1, 3, 1, 1, 1]);
  assert.deepEqual(stages([{ competencyId: "SEC-01", status: "demonstrated" }], [], []), [3, 1, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(stages([], [{ competencyId: "DOC-05" }], []), [1, 1, 1, 1, 1, 4, 1, 1]);
  assert.deepEqual(stages([{ competencyId: "CLD-04", status: "developing" }], [], []), [1, 1, 1, 1, 1, 2, 1, 1]);
});

// ---------- Lia's reviewed guide ----------

const ask = (message, language = "en", pageContext = "Demo: home") =>
  companionFallback({ message, language, pageContext });
for (const [message, ...expected] of [
  ["How do I start a lesson?", "Learn", "Start first lesson"],
  ["What is My Garden?", "My Garden", "never wilt"],
  ["How do I change the language?", "EN", "PT"],
  ["How do I make text bigger?", "A button", "Profile"],
  ["Where are jobs?", "Opportunities", "Gupy"],
  ["How do I get a credential?", "80%", "no public verification"],
  ["Where is the teleport switch?", "Which button or page"],
])
  test(`Lia's guide answers: ${message}`, () => {
    for (const text of expected) assert.ok(ask(message).includes(text), text);
  });
test("Lia's guide answers in Portuguese", () => {
  assert.ok(ask("Como mudar para inglês?", "pt").includes("botão EN"));
});
test("Lia's guide gives no hints during an assessment", () => {
  const answer = ask("Give me the correct answer", "en", "/avaliacao");
  assert.ok(answer.includes("cannot provide answers or hints"));
});
