// AI usage metering, per-user daily limits, monthly project caps, no-AI toggle, and cost calculation.
// Never logs raw personal data, prompts, or user IDs (actors are one-way hashed).
"use strict";
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_LIMITS = {
  // Justified default: 1 pathway + up to 4 lessons + up to 7 Lia questions per learner/day.
  userDailyCalls: 12,
  // Public unauthenticated demo cap to prevent abuse.
  demoDailyCalls: 20,
  // Hackathon / pilot monthly project caps enforced before sending any AI request.
  monthlyProjectCalls: 500,
  monthlyProjectTokens: 1_000_000,
};

const envNumber = (name, fallback) => {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

function getLimits() {
  return {
    userDailyCalls: envNumber("PITAYA_AI_USER_DAILY_LIMIT", DEFAULT_LIMITS.userDailyCalls),
    demoDailyCalls: envNumber("PITAYA_AI_DEMO_DAILY_LIMIT", DEFAULT_LIMITS.demoDailyCalls),
    monthlyProjectCalls: envNumber("PITAYA_AI_MONTHLY_CALL_CAP", DEFAULT_LIMITS.monthlyProjectCalls),
    monthlyProjectTokens: envNumber(
      "PITAYA_AI_MONTHLY_TOKEN_CAP",
      DEFAULT_LIMITS.monthlyProjectTokens,
    ),
  };
}

/** Returns false when PITAYA_AI_ENABLED is explicitly disabled or a caller requests no-AI mode. */
function isAiEnabled(requestOverride) {
  if (requestOverride === false) return false;
  const raw = String(process.env.PITAYA_AI_ENABLED ?? "true").trim().toLowerCase();
  return !["false", "0", "off", "no"].includes(raw);
}

/** One-way short hash so logs can count unique learners without storing userId or PII. */
function hashActor(actorKey) {
  if (!actorKey || actorKey === "demo") return "demo";
  return crypto.createHash("sha256").update(`pitaya:${String(actorKey)}`).digest("hex").slice(0, 12);
}

const dayKey = (iso) => iso.slice(0, 10);
const monthKey = (iso) => iso.slice(0, 7);

// Persisted JSONL log mirrored in memory for fast pre-request budget checks.
const usageLog = [];

function logFilePath() {
  if (process.env.PITAYA_AI_USAGE_LOG_PATH === "off") return null;
  return process.env.PITAYA_AI_USAGE_LOG_PATH || path.join(__dirname, "data", "ai-usage.jsonl");
}

function loadPersistedUsageLog() {
  const file = logFilePath();
  if (!file || !fs.existsSync(file)) return;
  try {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      const parsed = JSON.parse(line);
      if (parsed && typeof parsed.timestamp === "string") usageLog.push(parsed);
    }
  } catch {
    // Ignore unreadable log lines so startup is never blocked.
  }
}

loadPersistedUsageLog();

function appendJsonl(record) {
  const file = logFilePath();
  if (!file) return;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, `${JSON.stringify(record)}\n`, "utf8");
  } catch {
    // Logging must never break learner workflows.
  }
}

/** Records one AI attempt (success, failure, cache hit, or blocked/disabled) with zero PII. */
function recordAiUsage({
  feature,
  actorKey = "demo",
  model = process.env.AI_MODEL || "gpt-4o-mini",
  inputTokens = 0,
  outputTokens = 0,
  usageReported = false,
  elapsedMs = 0,
  success = false,
  cacheHit = false,
  aiDisabled = false,
  blockedReason = null,
  errorCode = null,
  timestamp = new Date().toISOString(),
}) {
  const record = {
    timestamp,
    feature: String(feature || "unknown").slice(0, 64),
    actorHash: hashActor(actorKey),
    model: String(model).slice(0, 64),
    inputTokens: Math.max(0, Math.round(Number(inputTokens) || 0)),
    outputTokens: Math.max(0, Math.round(Number(outputTokens) || 0)),
    usageReported: Boolean(usageReported),
    elapsedMs: Math.max(0, Math.round(Number(elapsedMs) || 0)),
    success: Boolean(success),
    cacheHit: Boolean(cacheHit),
    aiDisabled: Boolean(aiDisabled),
    blockedReason: blockedReason ? String(blockedReason).slice(0, 64) : null,
    errorCode: errorCode ? String(errorCode).slice(0, 64) : null,
  };
  usageLog.push(record);
  appendJsonl(record);
  return record;
}

/** Checks no-AI toggle, per-person daily limit, and monthly project caps BEFORE calling the provider. */
function checkAiBudget(actorKey, { nowIso = new Date().toISOString(), aiEnabledOverride } = {}) {
  if (!isAiEnabled(aiEnabledOverride)) {
    return { allowed: false, reason: "ai_disabled" };
  }
  const limits = getLimits();
  const actor = hashActor(actorKey);
  const today = dayKey(nowIso);
  const thisMonth = monthKey(nowIso);

  let actorCallsToday = 0;
  let monthCalls = 0;
  let monthTokens = 0;

  for (const entry of usageLog) {
    // Cache hits, disabled calls, and pre-request blocks do not consume provider quota.
    if (entry.cacheHit || entry.aiDisabled || entry.blockedReason) continue;
    if (monthKey(entry.timestamp) === thisMonth) {
      monthCalls += 1;
      monthTokens += entry.inputTokens + entry.outputTokens;
    }
    if (entry.actorHash === actor && dayKey(entry.timestamp) === today) {
      actorCallsToday += 1;
    }
  }

  const dailyLimit = actor === "demo" ? limits.demoDailyCalls : limits.userDailyCalls;
  if (actorCallsToday >= dailyLimit) {
    return {
      allowed: false,
      reason: actor === "demo" ? "demo_daily_limit" : "user_daily_limit",
      used: actorCallsToday,
      limit: dailyLimit,
    };
  }
  if (monthCalls >= limits.monthlyProjectCalls) {
    return {
      allowed: false,
      reason: "monthly_call_cap",
      used: monthCalls,
      limit: limits.monthlyProjectCalls,
    };
  }
  if (monthTokens >= limits.monthlyProjectTokens) {
    return {
      allowed: false,
      reason: "monthly_token_cap",
      used: monthTokens,
      limit: limits.monthlyProjectTokens,
    };
  }
  return { allowed: true, reason: null, limits };
}

/**
 * Calculates measured usage and separates free-tier cost from estimated paid cost.
 * Never fabricates provider pricing: rates are marked unverified unless supplied via env or options.
 */
function getAiUsageSummary(rates = {}) {
  const inputRatePer1M =
    rates.inputRatePer1M ??
    (process.env.PITAYA_AI_INPUT_RATE_PER_1M ? Number(process.env.PITAYA_AI_INPUT_RATE_PER_1M) : null);
  const outputRatePer1M =
    rates.outputRatePer1M ??
    (process.env.PITAYA_AI_OUTPUT_RATE_PER_1M ? Number(process.env.PITAYA_AI_OUTPUT_RATE_PER_1M) : null);
  const ratesVerified =
    Number.isFinite(inputRatePer1M) &&
    inputRatePer1M >= 0 &&
    Number.isFinite(outputRatePer1M) &&
    outputRatePer1M >= 0;

  let providerCalls = 0;
  let successes = 0;
  let failures = 0;
  let cacheHits = 0;
  let blockedCalls = 0;
  let disabledCalls = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalElapsedMs = 0;
  const byFeature = {};
  const uniqueActors = new Set();

  for (const entry of usageLog) {
    uniqueActors.add(entry.actorHash);
    if (!byFeature[entry.feature]) {
      byFeature[entry.feature] = {
        calls: 0,
        successes: 0,
        failures: 0,
        cacheHits: 0,
        inputTokens: 0,
        outputTokens: 0,
      };
    }
    const bucket = byFeature[entry.feature];
    if (entry.cacheHit) {
      cacheHits += 1;
      bucket.cacheHits += 1;
      continue;
    }
    if (entry.aiDisabled) {
      disabledCalls += 1;
      continue;
    }
    if (entry.blockedReason) {
      blockedCalls += 1;
      continue;
    }
    providerCalls += 1;
    bucket.calls += 1;
    totalInputTokens += entry.inputTokens;
    totalOutputTokens += entry.outputTokens;
    totalElapsedMs += entry.elapsedMs;
    bucket.inputTokens += entry.inputTokens;
    bucket.outputTokens += entry.outputTokens;
    if (entry.success) {
      successes += 1;
      bucket.successes += 1;
    } else {
      failures += 1;
      bucket.failures += 1;
    }
  }

  const estimatedPaidCostUsd = ratesVerified
    ? Number(
        (
          (totalInputTokens / 1_000_000) * inputRatePer1M +
          (totalOutputTokens / 1_000_000) * outputRatePer1M
        ).toFixed(6),
      )
    : null;
  const actorCount = uniqueActors.size || 0;

  return {
    limits: getLimits(),
    aiEnabled: isAiEnabled(),
    measuredUsage: {
      providerCalls,
      successes,
      failures,
      cacheHits,
      blockedCalls,
      disabledCalls,
      uniqueActors: actorCount,
      totalInputTokens,
      totalOutputTokens,
      totalTokens: totalInputTokens + totalOutputTokens,
      avgElapsedMs: providerCalls ? Math.round(totalElapsedMs / providerCalls) : 0,
      byFeature,
    },
    cost: {
      // Free-tier quotas are limited and subject to provider terms; never assumed unlimited for production.
      freeTierCostUsd: 0,
      freeTierNote:
        "Free-tier provider quotas are capped and subject to terms; do not assume unlimited free usage or enable automatic billing.",
      ratesVerified,
      inputRatePer1MUsd: ratesVerified ? inputRatePer1M : null,
      outputRatePer1MUsd: ratesVerified ? outputRatePer1M : null,
      estimatedPaidCostUsd,
      estimatedPaidCostPerUserUsd:
        ratesVerified && actorCount > 0 ? Number((estimatedPaidCostUsd / actorCount).toFixed(6)) : null,
    },
  };
}

function getUsageLog() {
  return [...usageLog];
}

function resetUsageLog() {
  usageLog.length = 0;
}

module.exports = {
  DEFAULT_LIMITS,
  getLimits,
  isAiEnabled,
  hashActor,
  recordAiUsage,
  checkAiBudget,
  getAiUsageSummary,
  getUsageLog,
  resetUsageLog,
};
