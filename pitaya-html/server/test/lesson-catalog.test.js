"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const ai = require("../ai.js");
const { accountFunctions: api } = require("../api.js");
const { competencies, lessonBlueprints, getBlueprint, spreadsheetAssignments } = require("../content.js");
const { requiredSkills } = require("../diagnostic.js");
const { buildPath } = require("../pathway.js");
const { isCorrectAnswer } = require("../grading.js");
const memoryDatabase = require("../fairness/memory-database.js");

const ids = lessonBlueprints.map(b => b.id);
const bilingual = pair => {
  assert.ok(pair.pt.trim());
  assert.ok(pair.en.trim());
};
const account = () => ({ userId: "learner", supabase: memoryDatabase() });

test("all measured skills have unique approved lessons and finance starts with safety gaps", () => {
  const measured = new Set(["general", "service", "retail", "finance", "administrative"].flatMap(requiredSkills));
  assert.equal(measured.size, 17);
  assert.deepEqual(measured, new Set(competencies.map(c => c.id)));
  assert.equal(new Set(ids).size, measured.size);
  assert.equal(ids.length, measured.size);
  for (const skill of measured) assert.ok(getBlueprint(skill));
  const finance = requiredSkills("finance");
  assert.equal(finance.length, 11);
  const plan = buildPath({ q5: ["finance-assistant"] }, finance.map(competency_id =>
    ({ competency_id, evidence_count: 2, correct_count: 0 })));
  assert.deepEqual(plan.lessonIds.slice(0, 2), ["lesson-safe-recruitment", "lesson-phishing"]);
  assert.equal(plan.lessonIds.length, 11);
});

test("each bilingual lesson loads offline with visual steps, keyed practice and feedback", async t => {
  t.mock.method(ai, "generateStructured", async () => { throw Error("offline"); });
  const ctx = account();
  for (const blueprint of lessonBlueprints) {
    const lesson = await api.getOrCreateLesson({ blueprintId: blueprint.id }, ctx);
    assert.equal(lesson.competencyId, blueprint.competencyId);
    for (const pair of [lesson.title, lesson.objective, lesson.relevance, lesson.explanation,
      ...lesson.demonstrationSteps, ...lesson.screens]) bilingual(pair);
    assert.ok(lesson.demonstrationSteps.length >= 2);
    if (!spreadsheetAssignments[lesson.competencyId])
      assert.equal(lesson.screens.length, lesson.demonstrationSteps.length);
    assert.ok(new Set(lesson.questions.map(q => q.id)).size >= 2);
    for (const question of lesson.questions) {
      assert.equal(question.competencyId, lesson.competencyId);
      assert.equal(question.explanation, undefined);
      bilingual(question.prompt);
      question.options.forEach(o => bilingual(o.label));
      assert.equal(question.options.filter(o => isCorrectAnswer(question.id, o.id)).length, 1);
      const feedback = await api.gradePractice({ questionId: question.id, selectedOption: "D" });
      assert.equal(feedback.correct, false);
      bilingual(feedback.explanation);
    }
  }
});

test("AI may highlight a step but cannot add lessons or replace approved content", async t => {
  const ctx = account();
  const blueprintId = "lesson-phishing";
  const mock = t.mock.method(ai, "generateStructured", async ({ input, schema }) => {
    assert.deepEqual(JSON.parse(input).approvedLessonIds, ids);
    assert.deepEqual(schema.properties.lessonId.enum, [blueprintId]);
    return { lessonId: blueprintId, step: "2", title: "Injected" };
  });
  const lesson = await api.getOrCreateLesson({ blueprintId }, ctx);
  assert.equal(lesson.focusStep, 2);
  assert.deepEqual(lesson.title, getBlueprint(blueprintId).title);
  assert.equal(mock.mock.callCount(), 1);
  mock.mock.mockImplementation(async () => ({ lessonId: "invented", step: "3" }));
  assert.equal((await api.getOrCreateLesson({ blueprintId: "lesson-stock" }, ctx)).focusStep, 1);
  await assert.rejects(api.getOrCreateLesson({ blueprintId: "invented" }, ctx), { status: 404 });
});

test("practice survives refresh, ignores submitted scores and retries, and stays private", async t => {
  t.mock.method(ai, "generateStructured", async () => { throw Error("offline"); });
  const ctx = account();
  const load = () => api.getOrCreateLesson({ blueprintId: "lesson-safe-recruitment" }, ctx);
  const { id, questions } = await load();
  const save = (currentStep, selectedOption, owner = ctx) => api.saveLessonProgress({
    lessonId: id, currentStep, selectedOption, status: "completed", score: 100,
  }, owner);
  await assert.rejects(save(1, undefined, { ...ctx, userId: "other" }));
  await assert.rejects(save(4, "A"));
  await save(1);
  await save(2);
  await save(3, questions[0].options.find(o => isCorrectAnswer(questions[0].id, o.id)).id);
  await save(3, "D");
  assert.equal((await load()).currentStep, 3);
  await save(4, "D");
  await save(1);
  const rows = ctx.supabase.tables.lesson_progress;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, "completed");
  assert.equal(rows[0].score, 50);
  assert.equal((await load()).currentStep, 4);
});

test("both languages support a full short lesson and advance Home to the next skill", async t => {
  t.mock.method(ai, "generateStructured", async () => { throw Error("offline"); });
  const fs = require("node:fs");
  const vm = require("node:vm");
  const path = require("node:path");
  const PitayaData = require("../content.js");
  for (const language of ["pt", "en"]) {
    const ctx = account();
    let page, destination;
    const Pitaya = {
      page: definition => { page = definition; },
      param: () => "lesson-safe-recruitment",
      local: pair => pair[language],
      t: (pt, en) => language === "pt" ? pt : en,
      api: (method, input) => api[method](input, ctx),
      run: async (_, fn) => { await fn(); return true; },
      go: url => { destination = url; },
    };
    const open = name => vm.runInNewContext(
      fs.readFileSync(path.join(__dirname, "../../js/pages", name + ".js"), "utf8"),
      { Pitaya, PitayaData });
    open("licao");
    const render = page.setup({ update() {} }, await page.load());
    assert.ok(render().introStep);
    await render().next();
    assert.equal(render().demonstration.length, 3);
    assert.ok(render().demonstration.every(item => item.text && item.screen));
    await render().next();
    for (let i = 0; i < 2; i++) {
      render().select("D");
      await render().next();
      assert.ok(render().feedbackTitle && render().feedbackText);
      await render().next();
    }
    assert.equal(destination, "conclusao.html");
    assert.equal(ctx.supabase.tables.lesson_progress[0].status, "completed");
    open("inicio");
    const learningPath = buildPath({ q5: ["finance-assistant"] }, [
      { competency_id: "SEC-01", evidence_count: 2, correct_count: 0 },
      { competency_id: "SEC-05", evidence_count: 2, correct_count: 0 },
    ]);
    const home = page.setup({}, { learningPath, credentials: [],
      progress: [{ competencyId: "SEC-01", status: "completed" }] });
    assert.equal(home().lessonTitle, getBlueprint("SEC-05").title[language]);
  }
});
