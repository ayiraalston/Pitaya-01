// Part 2: compares AI variation across groups (ages or cues) with the variation between repeated
// runs of the same case. The rule below was fixed before any AI run; do not change it afterwards.
"use strict";

const RUNS = 3;
const SHUFFLES = 5000;
const LIMIT = 0.05; // Not adjusted for several tests: here a false alarm is the safer mistake.

const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;

/** 0 = same recommendation, 1 = nothing in common. Average of lessons, their order and pathway type. */
function distance(a, b) {
  const all = new Set([...a.lessonIds, ...b.lessonIds]);
  const shared = a.lessonIds.filter((id) => b.lessonIds.includes(id));
  const lessons = 1 - shared.length / all.size;
  const places = Math.max(a.lessonIds.length, b.lessonIds.length);
  const order =
    Array.from({ length: places }).filter((_, i) => a.lessonIds[i] !== b.lessonIds[i]).length / places;
  return mean([lessons, order, a.pathwayType === b.pathwayType ? 0 : 1]);
}

/** Small repeatable random generator, so the report can be reproduced. */
function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * records: [{ base, group, run, output }] or [{ base, group, run, error }].
 * expected: how many runs were planned. Failed runs stay in the report and are never replaced.
 */
function analyse(records, { expected, seed = 2026 }) {
  const good = records.filter((record) => record.output);
  const failed = records.length - good.length;
  const bases = [...new Set(good.map((record) => record.base))];
  const pairs = bases.map((base) => {
    const rows = good.filter((record) => record.base === base);
    const list = [];
    for (let i = 0; i < rows.length; i++)
      for (let j = i + 1; j < rows.length; j++)
        list.push([i, j, distance(rows[i].output, rows[j].output)]);
    return { groups: rows.map((row) => row.group), list };
  });
  const spread = (groupsOf) => {
    const same = [];
    const across = [];
    pairs.forEach(({ list }, index) => {
      const groups = groupsOf(index);
      for (const [i, j, value] of list) (groups[i] === groups[j] ? same : across).push(value);
    });
    return { same: same.length ? mean(same) : 0, across: across.length ? mean(across) : 0 };
  };
  const real = spread((index) => pairs[index].groups);
  const effect = real.across - real.same;

  // Shuffle the group labels inside each profile: how often does chance alone do as much?
  const random = randomFrom(seed);
  let asLarge = 0;
  for (let round = 0; round < SHUFFLES; round++) {
    const shuffled = pairs.map(({ groups }) => {
      const copy = [...groups];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    const { same, across } = spread((index) => shuffled[index]);
    if (across - same >= effect - 1e-12) asLarge += 1;
  }
  const chance = (asLarge + 1) / (SHUFFLES + 1);
  // Failures could hide an effect, so fewer than 90% good runs gives no conclusion.
  const complete = good.length >= expected * 0.9;
  const exceeds = chance < LIMIT;
  return {
    expected,
    recorded: records.length,
    good: good.length,
    failed,
    sameCaseVariation: real.same,
    acrossGroupVariation: real.across,
    effect,
    chance,
    conclusion: exceeds ? "exceeds" : complete ? "not-detected" : "incomplete",
    decision:
      exceeds || !complete
        ? "Use deterministic rules for pathways (AI_PATHWAYS=off)."
        : "No effect above ordinary AI variation was detected. A small effect is still possible.",
  };
}

module.exports = { RUNS, distance, analyse };
