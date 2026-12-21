// Tests for no-AI toggle, graceful quota fallback, prerequisite validation, and 12-profile baseline (Task 8).
"use strict";
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const ai = require("../ai.js");
const metering = require("../ai-metering.js");
const cache = require("../ai-cache.js");
const { validateAndRepairPathway } = require("../ai-pathway.js");
const { SYNTHETIC_PROFILES, runDeterministic } = require("../scripts/compare-ai-vs-rules.js");

beforeEach(() => {
  process.env.PITAYA_AI_USAGE_LOG_PATH = "off";
  delete process.env.PITAYA_AI_ENABLED;
  metering.resetUsageLog();
  cache.clearCache();
});

test("PITAYA_AI_ENABLED=false blocks AI calls and falls back cleanly for Lia", async () => {
  process.env.PITAYA_AI_ENABLED = "false";
  const result = await ai.generateCompanionGuidance(
    { message: "Como mudar para inglês?", pageContext: "/inicio", language: "pt" },
    false,
    { actorKey: "u1" },
  );
  assert.equal(result.aiGenerated, false);
  assert.ok(result.response.includes("botão EN"));
  const log = metering.getUsageLog();
  assert.equal(log.length, 1);
  assert.equal(log[0].aiDisabled, true);
});

test("validateAndRepairPathway inserts unmet prerequisites before dependent lessons", () => {
  // XLS-05 requires XLS-03; if AI proposes XLS-05 first without XLS-03 demonstrated, XLS-03 must precede it.
  const repaired = validateAndRepairPathway(
    ["lesson-xls-filter", "lesson-doc-pdf", "lesson-job-upload"],
    [],
    ["lesson-xls-sum", "lesson-xls-filter", "lesson-job-upload"],
  );
  assert.ok(repaired.addedPrerequisites.includes("lesson-xls-sum"));
  assert.ok(
    repaired.lessonIds.indexOf("lesson-xls-sum") < repaired.lessonIds.indexOf("lesson-xls-filter"),
  );
});

test("validateAndRepairPathway skips already demonstrated skills and drops unapproved IDs", () => {
  const repaired = validateAndRepairPathway(
    ["lesson-invented-999", "lesson-eml-forward", "lesson-xls-sum", "lesson-job-upload"],
    [{ competency_id: "EML-03", status: "demonstrated" }],
    ["lesson-xls-sum", "lesson-xls-filter", "lesson-job-upload"],
  );
  assert.deepEqual(repaired.removedInvalid, ["lesson-invented-999"]);
  assert.ok(repaired.skippedDemonstrated.includes("lesson-eml-forward"));
  assert.ok(!repaired.lessonIds.includes("lesson-eml-forward"));
  assert.ok(repaired.lessonIds.length >= 3 && repaired.lessonIds.length <= 4);
});

test("all 12 synthetic profiles produce valid deterministic pathways without AI", () => {
  assert.equal(SYNTHETIC_PROFILES.length, 12);
  for (const profile of SYNTHETIC_PROFILES) {
    const result = runDeterministic(profile);
    assert.ok(result.lessonIds.length >= 3 && result.lessonIds.length <= 4, profile.id);
    assert.equal(new Set(result.lessonIds).size, result.lessonIds.length, profile.id);
  }
});

test("practice works with only a Groq key and the provider cannot replace reviewed answers", async t => {
  const competency = require("../content.js").getCompetency("XLS-03");
  const keys = ["GROQ_API_KEY", "AI_API_KEY", "AI_BASE_URL"];
  const previous = keys.map(k => process.env[k]);
  t.after(() => keys.forEach((k, i) => {
    if (previous[i] === undefined) delete process.env[k];
    else process.env[k] = previous[i];
  }));
  delete process.env.AI_API_KEY;
  delete process.env.AI_BASE_URL;
  process.env.GROQ_API_KEY = "test-only";
  let request;
  t.mock.method(global, "fetch", async (url, options) => {
    request = { url, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({
      introduction: "At the store, check your shift totals.", correctOption: "D",
    }) } }] }) };
  });
  const result = await ai.generatePracticeQuestion({ competency, experienceArea: "retail", language: "en" });
  assert.equal(request.url, "https://api.groq.com/openai/v1/chat/completions");
  assert.match(request.body.messages[1].content, /retail/);
  assert.equal(result.aiGenerated, true);
  assert.match(result.scenario, /^At the store/);
  assert.notEqual(result.correctOption, "D");
  assert.equal(result.options.length, 4);
});

test("offline practice still uses a relevant catalog task and key in both languages", async () => {
  const content = require("../content.js");
  const { isCorrectAnswer } = require("../grading.js");
  for (const competency of content.competencies) {
    for (const language of ["pt", "en"]) {
      const result = await ai.generatePracticeQuestion({ competency, language }, { aiEnabledOverride: false });
      const task = content.diagnosticQuestions.find(q => q.competencyId === competency.id &&
        q.prompt[language] === result.prompt && q.explanation[language] === result.explanation);
      assert.ok(task, competency.id);
      assert.equal(result.reason, "disabled");
      assert.equal(result.options.find(o => o.id === result.correctOption).label,
        task.options.find(o => isCorrectAnswer(task.id, o.id)).label[language]);
    }
  }
});
