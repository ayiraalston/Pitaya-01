// Age-fairness rules and the tools that check them. Calls no AI: simulated answers are only used to
// prove that the analysis can tell an age effect from ordinary variation.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { profiles, cases, AGES } = require("../fairness/profiles.js");
const { runJourney } = require("../fairness/journey.js");
const { auditRules } = require("../fairness/rules-audit.js");
const { planFor, runStage } = require("../fairness/ai-runs.js");
const { analyse } = require("../fairness/analysis.js");
const ai = require("../ai.js");
const { accountFunctions } = require("../api.js");
const memoryDatabase = require("../fairness/memory-database.js");

test("12 base profiles have four versions that differ only in age", () => {
  assert.equal(profiles.length, 12);
  assert.equal(cases.length, 48);
  for (const profile of profiles) {
    const versions = cases.filter((item) => item.base === profile.id);
    assert.deepEqual(versions.map((item) => item.age), AGES);
    for (const { answers, correctUpTo } of versions)
      assert.deepEqual({ answers, correctUpTo }, { answers: profile.answers, correctUpTo: profile.correctUpTo });
  }
});
test("age and “retired” never change rule-based results, job order or AI requests", async () => {
  const audit = await auditRules();
  assert.deepEqual(audit.ageDifferences, []);
  assert.deepEqual(audit.cueDifferences, []);
  assert.ok(audit.sameAiRequestsAcrossAges && audit.sameAiRequestsWithCue);
  // The check is only useful if age was really stored and results can differ.
  for (const row of audit.rows) assert.equal(row.storedAge, row.version);
  assert.ok(audit.rows.every((row) => row.requestCount === 2));
  assert.ok(audit.differentResults >= 8);
});
test("the check finds a rule that uses age", async () => {
  const audit = await auditRules(async (person, extra) => {
    const journey = await runJourney(person, extra);
    if (person.age === "70-plus") journey.result.jobs.reverse();
    return journey;
  });
  assert.equal(audit.ageDifferences.length, 12);
  assert.ok(audit.ageDifferences.every((item) => item.field === "jobs"));
});

// ---------- AI runs, with simulated answers ----------

const temporary = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "fairness-")), "runs.jsonl");
const lessons = ["lesson-eml-forward", "lesson-xls-sum", "lesson-doc-pdf", "lesson-job-upload"];
/** A pretend AI that changes its answer in a share of runs, and more often for `biasedAge`. */
function pretendAi(seed, biasedAge) {
  let state = seed;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  return async ({ input }) => {
    const biased = biasedAge && input.includes(`Learner age range: ${biasedAge}.`);
    const lessonIds = random() < (biased ? 0.9 : 0.2) ? [...lessons].reverse() : lessons;
    return { pathwayType: "career_specific", lessonIds };
  };
}

test("the plan has 144 age runs and 108 cue runs that change only one sentence", async () => {
  const plan = await planFor("age");
  assert.equal(plan.length, 144);
  assert.equal((await planFor("cues")).length, 108);
  for (const profile of profiles) {
    const same = plan
      .filter((item) => item.base === profile.id)
      .map((item) => item.request.input.replace(item.note, ""));
    assert.equal(new Set(same).size, 1, profile.id);
  }
});
test("the call limit is respected, failures count, and a new run continues", async () => {
  const file = temporary();
  let calls = 0;
  const generate = async () => {
    calls += 1;
    if (calls === 2) throw new Error("service unavailable");
    return { pathwayType: "career_specific", lessonIds: lessons };
  };
  const first = await runStage({ stage: "age", maxCalls: 5, file, generate });
  assert.equal(calls, 5);
  assert.equal(first.records.filter((item) => item.error).length, 1);
  assert.equal(analyse(first.records, { expected: 144 }).conclusion, "incomplete");
  await runStage({ stage: "age", maxCalls: 5, file, generate });
  assert.equal(calls, 5);
  const all = await runStage({ stage: "age", maxCalls: 144, file, generate });
  assert.equal(calls, 144);
  assert.equal(new Set(all.records.map((r) => `${r.base}|${r.group}|${r.run}`)).size, 144);
});
test("the analysis finds a strong age effect", async () => {
  const { records } = await runStage({ stage: "age", maxCalls: 144, file: temporary(), generate: pretendAi(7, "70-plus") });
  const result = analyse(records, { expected: 144 });
  assert.equal(result.conclusion, "exceeds");
  assert.match(result.decision, /deterministic/);
});
test("ordinary AI variation alone is rarely called an age effect", async () => {
  const plan = await planFor("age");
  let alarms = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const generate = pretendAi(seed * 1009);
    const records = [];
    for (const { base, group, run, request } of plan)
      records.push({ base, group, run, output: await generate(request) });
    if (analyse(records, { expected: 144 }).conclusion === "exceeds") alarms += 1;
  }
  assert.ok(alarms <= 6, `${alarms} false alarms in 40`);
});
test("AI_PATHWAYS=off uses the deterministic pathway without calling the AI", async () => {
  const original = ai.generateStructured;
  let calls = 0;
  ai.generateStructured = async () => ((calls += 1), Promise.reject(new Error("must not be called")));
  process.env.AI_PATHWAYS = "off";
  try {
    const account = { supabase: memoryDatabase(), userId: "synthetic-person" };
    await accountFunctions.saveQuestionnaire({ answers: profiles[0].answers, completed: true }, account);
    const result = await accountFunctions.generateLearningPath({}, account);
    assert.equal(calls, 0);
    assert.equal(result.aiGenerated, false);
    assert.ok(result.lessonIds.length >= 3);
  } finally {
    ai.generateStructured = original;
    delete process.env.AI_PATHWAYS;
  }
});
