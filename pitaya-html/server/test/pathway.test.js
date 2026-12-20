"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { accountFunctions } = require("../api.js");
const memoryDatabase = require("../fairness/memory-database.js");
const { buildPath } = require("../pathway.js");
const { competencies, getBlueprint } = require("../content.js");

const finance = { q5: ["finance-assistant"], q7: ["excel"], q6: ["excel"] };
const evidence = (competency_id, correct_count) => ({
  competency_id, evidence_count: 2, correct_count,
  status: correct_count === 2 ? "demonstrated" : "developing",
});

test("same finance goal, different spreadsheet evidence, identical outcomes across ages", async () => {
  const supabase = memoryDatabase();
  async function plan(userId, age, correct) {
    const account = { userId, supabase };
    await supabase.from("profiles").insert({ user_id: userId, age_range: age });
    await accountFunctions.saveQuestionnaire({ answers: finance, completed: true }, account);
    for (const id of ["XLS-05", "XLS-03", "EML-03"])
      await supabase.from("user_competencies").insert({
        user_id: userId, ...evidence(id, id === "EML-03" ? 1 : correct),
      });
    const saved = await accountFunctions.generateLearningPath({ age, lessonIds: ["fake"] }, account);
    const { learningPath } = await accountFunctions.getBootstrap({}, account);
    assert.deepEqual(learningPath, saved);
    const { id, ...view } = saved;
    return view;
  }
  const novice = await plan("a", "under-40", 1);
  const proficient = await plan("b", "under-40", 2);
  assert.deepEqual(novice, await plan("c", "70-plus", 1));
  assert.deepEqual(proficient, await plan("d", "70-plus", 2));
  const shared = ["lesson-copy-paste", "lesson-downloads", "lesson-safe-recruitment",
    "lesson-phishing", "lesson-drive-viewer", "lesson-job-upload", "lesson-order-search", "lesson-doc-pdf"];
  assert.deepEqual(novice.lessonIds, ["lesson-xls-sum", "lesson-eml-forward", "lesson-xls-filter", ...shared]);
  assert.deepEqual(proficient.lessonIds, ["lesson-eml-forward", ...shared]);
});

test("counter experience transfers to chat without conferring competence", () => {
  const path = buildPath({ q4: ["retail"], q5: ["customer-service"] }, []);
  assert.equal(path.pathwayType, "service");
  const chat = path.results.find(r => r.skillId === "WPP-03");
  assert.ok(chat.transferable);
  assert.equal(chat.status, "not_assessed");
  assert.match(path.recommendations[0].why.en, /in-person.*chat/);
  assert.match(path.recommendations[0].why.pt, /presencial.*chat/);
});

test("stable results cover order lookup and explain every reviewed lesson", () => {
  const path = buildPath(finance, [evidence("ERP-01", 0), evidence("XLS-05", 0)]);
  assert.equal(path.schemaVersion, 1);
  assert.equal(path.results.find(r => r.skillId === "ERP-01").lessonId, "lesson-order-search");
  assert.ok(path.lessonIds.indexOf("lesson-xls-sum") < path.lessonIds.indexOf("lesson-xls-filter"));
  for (const { skillId, lessonId, why } of path.recommendations) {
    assert.equal(getBlueprint(lessonId).competencyId, skillId);
    for (const text of [why.pt, why.en]) assert.match(text, /^[^.?!]+[.]$/);
  }
});

test("credentials and demonstrated topics are skipped even when no lessons remain", () => {
  const rows = competencies.map(c => evidence(c.id, 2));
  rows.push({ competency_id: "XLS-03", status: "credential_earned" });
  assert.deepEqual(buildPath(finance, rows).lessonIds, []);
  assert.deepEqual(buildPath(finance, rows), buildPath(finance, rows.slice(1).concat(rows[0])));
});
