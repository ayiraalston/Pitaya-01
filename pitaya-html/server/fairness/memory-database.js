// A small in-memory stand-in for the Supabase calls used by api.js. Nothing leaves the computer.
"use strict";
const { randomUUID } = require("node:crypto");

const keys = {
  lesson_progress: ["user_id", "lesson_id"],
  profiles: ["user_id"],
  questionnaire_responses: ["user_id"],
  user_competencies: ["user_id", "competency_id"],
};
const defaults = {
  diagnostic_attempts: { status: "in_progress", current_index: 0, strengths: [], focus: [] },
};

module.exports = function memoryDatabase() {
  const tables = {};
  let clock = 0;
  function from(name) {
    const rows = (tables[name] = tables[name] || []);
    const filters = [];
    let action = "select";
    let value;
    let ignoreDuplicates;
    let single;
    let columns;
    let order;
    const add = () => {
      const row = { id: randomUUID(), created_at: ++clock, ...defaults[name], ...value };
      rows.push(row);
      return [row];
    };
    function run() {
      if (action === "insert") return add();
      if (action === "upsert") {
        const old = rows.find((row) => keys[name].every((key) => row[key] === value[key]));
        return old ? [ignoreDuplicates ? old : Object.assign(old, value)] : add();
      }
      const found = rows.filter((row) => filters.every(([key, wanted, negate]) => negate ? row[key] !== wanted : row[key] === wanted));
      if (action === "update") found.forEach((row) => Object.assign(row, value));
      if (order) found.sort((a, b) => (a[order] < b[order] ? 1 : -1)); // Always newest first.
      return found;
    }
    const write = (kind) => (data, options) => {
      ignoreDuplicates = options?.ignoreDuplicates;
      action = kind;
      value = structuredClone(data);
      return query;
    };
    const query = {
      // Like the real database, returns only the requested columns. Random ids would otherwise
      // appear in the AI text and look like a difference between ages.
      select: (names) => ((columns = names && names !== "*" ? names : null), query),
      limit: () => query,
      insert: write("insert"),
      upsert: write("upsert"),
      update: write("update"),
      neq: (key, wanted) => (filters.push([key, wanted, true]), query),
      eq: (key, wanted) => (filters.push([key, wanted]), query),
      order: (key) => ((order = key), query),
      single: () => ((single = true), query),
      maybeSingle: () => ((single = true), query),
      then(done, failed) {
        return Promise.resolve()
          .then(() => {
            const pick = (row) =>
              columns && !columns.includes("(")
                ? Object.fromEntries(columns.split(",").map((name) => [name.trim(), row[name.trim()]]))
                : row;
            const found = structuredClone(run().map(pick));
            return { data: single ? found[0] || null : found, error: null };
          })
          .then(done, failed);
      },
    };
    return query;
  }
  return { from, tables };
};
