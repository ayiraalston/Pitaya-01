// In-memory TTL cache for reusable lesson explanations and reviewed Lia guidance.
// Keys contain only approved curriculum IDs, language, and sanitized non-PII preferences.
"use strict";
const crypto = require("node:crypto");

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_ENTRIES = 500;

const store = new Map();

function buildKey(namespace, parts) {
  const normalized = JSON.stringify(parts);
  const digest = crypto.createHash("sha256").update(normalized).digest("hex").slice(0, 24);
  return `${namespace}:${digest}`;
}

function getCached(key, nowMs = Date.now()) {
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= nowMs) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value, ttlMs = DEFAULT_TTL_MS, nowMs = Date.now()) {
  if (store.size >= MAX_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) store.delete(oldestKey);
  }
  store.set(key, { value, expiresAt: nowMs + ttlMs });
}

function lessonCacheKey({ competencyId, curriculumVersion, preferences }) {
  return buildKey("lesson", {
    competencyId,
    curriculumVersion,
    time: [...(preferences?.time || [])].sort(),
    style: [...(preferences?.style || [])].sort(),
    goals: [...(preferences?.goals || [])].sort(),
  });
}

function companionCacheKey({ message, pageContext, lessonObjective, language, demo }) {
  return buildKey("companion", {
    message: String(message || "").trim().toLowerCase().replace(/\s+/g, " "),
    pageContext: String(pageContext || "").trim().toLowerCase(),
    lessonObjective: String(lessonObjective || "").trim().toLowerCase(),
    language,
    demo: Boolean(demo),
  });
}

function clearCache() {
  store.clear();
}

function cacheSize() {
  return store.size;
}

module.exports = {
  buildKey,
  getCached,
  setCached,
  lessonCacheKey,
  companionCacheKey,
  clearCache,
  cacheSize,
};
