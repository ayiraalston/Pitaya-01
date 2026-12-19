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
