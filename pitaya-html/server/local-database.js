// Saves accounts and progress in one file on this computer (server/data/pitaya.json).
// Used only while Supabase is not configured. It answers the Supabase calls made by api.js.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

// The same unique keys, defaults and permissions as the original Supabase tables.
const KEYS = {
  profiles: ["user_id"],
  questionnaire_responses: ["user_id"],
  user_competencies: ["user_id", "competency_id"],
  lesson_progress: ["user_id", "lesson_id"],
  saved_jobs: ["user_id", "job_id"],
};
const DEFAULTS = {
  profiles: { accessibility: {}, low_bandwidth: false, onboarding_step: "questionnaire" },
  diagnostic_attempts: { status: "in_progress", current_index: 0, strengths: [], focus: [] },
  user_competencies: { status: "not_assessed", evidence_count: 0, correct_count: 0 },
  credentials: { verification_status: "valid" },
};
const READ_ONLY = ["credentials"]; // Only the server may issue credentials.

function openDatabase(file) {
  let data = { users: [], sessions: [], tables: {} };
  try {
    data = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error; // Never replace a file that cannot be read.
  }

  /** Writes a new file and then swaps it, so a crash cannot leave half a file. */
  function save() {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(`${file}.new`, JSON.stringify(data), { mode: 0o600 });
    fs.renameSync(`${file}.new`, file);
  }

  /** A connection. With `owner`, it can only see and change that person's rows. */
  function connect(owner) {
    return { from: (table) => query(table, owner) };
  }

  function query(table, owner) {
    const rows = (data.tables[table] ||= []);
    const filters = owner ? [(row) => row.user_id === owner] : [];
    let action = "select";
    let value;
    let options = {};
    let columns = "*";
    let newestBy;
    let limit = Infinity;
    let one; // "required" or "optional"

    function insert() {
      const time = new Date().toISOString();
      const row = {
        id: randomUUID(),
        created_at: time,
        updated_at: time,
        ...(table === "credentials" && { issued_at: time }),
        ...structuredClone(DEFAULTS[table]),
        ...value,
      };
      const keys = KEYS[table];
      if (keys && rows.some((old) => keys.every((key) => old[key] === row[key])))
        throw new Error(`Duplicate row in ${table}`);
      rows.push(row);
      return [row];
    }
    function upsert() {
      const old = rows.find((row) => KEYS[table].every((key) => row[key] === value[key]));
      if (!old) return insert();
      return [options.ignoreDuplicates ? old : Object.assign(old, value)];
    }
    function run() {
      if (action !== "select" && owner) {
        if (READ_ONLY.includes(table)) throw new Error(`${table} is read only`);
        if (value && (value.user_id ?? owner) !== owner) throw new Error("Not your data");
      }
      if (action === "insert") return insert();
      if (action === "upsert") return upsert();
      const found = rows.filter((row) => filters.every((test) => test(row)));
      if (action === "update") found.forEach((row) => Object.assign(row, value));
      if (action === "delete")
        data.tables[table] = rows.filter((row) => !found.includes(row));
      // Reversing first keeps the latest of two rows saved in the same millisecond on top.
      if (newestBy)
        found.reverse().sort((a, b) => (a[newestBy] < b[newestBy] ? 1 : a[newestBy] > b[newestBy] ? -1 : 0));
      return found.slice(0, limit);
    }
    function pick(row) {
      const result = {};
      for (const name of columns.split(",")) {
        if (name === "*") Object.assign(result, row);
        else if (name === "lessons(competency_id)") {
          const lesson = (data.tables.lessons || []).find((item) => item.id === row.lesson_id);
          result.lessons = lesson ? { competency_id: lesson.competency_id } : null;
        } else result[name] = row[name];
      }
      return structuredClone(result);
    }
    const change = (kind) => (next, settings) => {
      action = kind;
      value = structuredClone(next);
      options = settings || {};
      return api;
    };
    const api = {
      select: (names = "*") => ((columns = names), api),
      insert: change("insert"),
      upsert: change("upsert"),
      update: change("update"),
      delete: change("delete"),
      eq: (key, wanted) => (filters.push((row) => row[key] === wanted), api),
      neq: (key, unwanted) => (filters.push((row) => row[key] !== unwanted), api),
      order: (key) => ((newestBy = key), api), // api.js always asks for the newest first.
      limit: (count) => ((limit = count), api),
      single: () => ((one = "required"), api),
      maybeSingle: () => ((one = "optional"), api),
      then: (done, failed) =>
        Promise.resolve()
          .then(() => {
            try {
              const found = run().map(pick);
              if (action !== "select") save();
              if (one === "required" && found.length !== 1) throw new Error(`No row in ${table}`);
              return { data: one ? found[0] || null : found, error: null };
            } catch (error) {
              return { data: null, error };
            }
          })
          .then(done, failed),
    };
    return api;
  }

  return { data, save, connect };
}

module.exports = { openDatabase };
