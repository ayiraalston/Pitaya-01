// Tests for AI usage metering, budget caps, caching, and cost separation (Task 7).
"use strict";
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const metering = require("../ai-metering.js");
const cache = require("../ai-cache.js");

beforeEach(() => {
  process.env.PITAYA_AI_USAGE_LOG_PATH = "off";
  delete process.env.PITAYA_AI_ENABLED;
  delete process.env.PITAYA_AI_USER_DAILY_LIMIT;
  delete process.env.PITAYA_AI_DEMO_DAILY_LIMIT;
  delete process.env.PITAYA_AI_MONTHLY_CALL_CAP;
  delete process.env.PITAYA_AI_MONTHLY_TOKEN_CAP;
  delete process.env.PITAYA_AI_INPUT_RATE_PER_1M;
  delete process.env.PITAYA_AI_OUTPUT_RATE_PER_1M;
  metering.resetUsageLog();
  cache.clearCache();
});

test("usage logs record tokens, latency, and status without storing raw user IDs", () => {
  const entry = metering.recordAiUsage({
    feature: "generateLearningPath",
    actorKey: "user-secret-uuid-1234",
    inputTokens: 450,
    outputTokens: 210,
    elapsedMs: 820,
    success: true,
  });
  assert.equal(entry.feature, "generateLearningPath");
  assert.equal(entry.inputTokens, 450);
  assert.equal(entry.outputTokens, 210);
  assert.equal(entry.elapsedMs, 820);
  assert.equal(entry.success, true);
  assert.notEqual(entry.actorHash, "user-secret-uuid-1234");
  assert.ok(!JSON.stringify(entry).includes("user-secret-uuid-1234"));
});

test("enforces per-person daily limit before sending new AI requests", () => {
  process.env.PITAYA_AI_USER_DAILY_LIMIT = "2";
  const nowIso = "2026-12-19T12:00:00.000Z";
  metering.recordAiUsage({ feature: "companion", actorKey: "u1", success: true, timestamp: nowIso });
  metering.recordAiUsage({ feature: "companion", actorKey: "u1", success: true, timestamp: nowIso });

  const blocked = metering.checkAiBudget("u1", { nowIso });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, "user_daily_limit");

  // Another learner is unaffected by u1's daily cap.
  const other = metering.checkAiBudget("u2", { nowIso });
  assert.equal(other.allowed, true);
});

test("enforces monthly project call and token caps across all learners", () => {
  process.env.PITAYA_AI_MONTHLY_TOKEN_CAP = "1000";
  const nowIso = "2026-12-19T12:00:00.000Z";
  metering.recordAiUsage({
    feature: "getOrCreateLesson",
    actorKey: "u1",
    inputTokens: 700,
    outputTokens: 350,
    success: true,
    timestamp: nowIso,
  });
  const check = metering.checkAiBudget("u2", { nowIso });
  assert.equal(check.allowed, false);
  assert.equal(check.reason, "monthly_token_cap");
});

test("cache hits do not consume daily or monthly provider quota", () => {
  process.env.PITAYA_AI_USER_DAILY_LIMIT = "1";
  const nowIso = "2026-12-19T12:00:00.000Z";
  metering.recordAiUsage({
    feature: "getOrCreateLesson",
    actorKey: "u1",
    success: true,
    cacheHit: true,
    timestamp: nowIso,
  });
  assert.equal(metering.checkAiBudget("u1", { nowIso }).allowed, true);
});

test("calculates measured usage and separates free-tier cost from estimated paid cost", () => {
  metering.recordAiUsage({
    feature: "generateLearningPath",
    actorKey: "u1",
    inputTokens: 1000,
    outputTokens: 500,
    elapsedMs: 600,
    success: true,
  });
  metering.recordAiUsage({
    feature: "companion",
    actorKey: "u2",
    inputTokens: 200,
    outputTokens: 0,
    elapsedMs: 300,
    success: false,
    errorCode: "timeout",
  });

  const unverified = metering.getAiUsageSummary();
  assert.equal(unverified.measuredUsage.providerCalls, 2);
  assert.equal(unverified.measuredUsage.successes, 1);
  assert.equal(unverified.measuredUsage.failures, 1);
  assert.equal(unverified.cost.freeTierCostUsd, 0);
  assert.equal(unverified.cost.ratesVerified, false);
  assert.equal(unverified.cost.estimatedPaidCostUsd, null);

  const verified = metering.getAiUsageSummary({ inputRatePer1M: 1.0, outputRatePer1M: 4.0 });
  assert.equal(verified.cost.ratesVerified, true);
  // (1200 / 1e6) * 1.0 + (500 / 1e6) * 4.0 = 0.0012 + 0.002 = 0.0032
  assert.equal(verified.cost.estimatedPaidCostUsd, 0.0032);
  assert.equal(verified.cost.estimatedPaidCostPerUserUsd, 0.0016);
});

test("lesson and companion cache keys are deterministic and expire by TTL", () => {
  const k1 = cache.lessonCacheKey({
    competencyId: "XLS-03",
    curriculumVersion: "Pitaya-2026.1",
    preferences: { time: ["15"], style: ["pictures"], goals: ["excel"] },
  });
  const k2 = cache.lessonCacheKey({
    competencyId: "XLS-03",
    curriculumVersion: "Pitaya-2026.1",
    preferences: { time: ["15"], style: ["pictures"], goals: ["excel"] },
  });
  assert.equal(k1, k2);
  cache.setCached(k1, { title: "Cached" }, 1000, 100);
  assert.deepEqual(cache.getCached(k1, 500), { title: "Cached" });
  assert.equal(cache.getCached(k1, 1200), null);
});
