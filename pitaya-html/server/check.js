// Small validators for data sent by the browser. Each returns the value or throws a 400 error.
"use strict";

function invalid(name) {
  return Object.assign(new Error(`Dado inválido: ${name}`), { status: 400 });
}
function text(value, name, { min = 0, max = 200 } = {}) {
  if (typeof value !== "string") throw invalid(name);
  const clean = value.trim();
  if (clean.length < min || clean.length > max) throw invalid(name);
  return clean;
}
function oneOf(value, name, options) {
  if (!options.includes(value)) throw invalid(name);
  return value;
}
function uuid(value, name) {
  if (typeof value !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value))
    throw invalid(name);
  return value;
}
function integer(value, name, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) throw invalid(name);
  return value;
}
/** An object whose values all pass `test`. */
function record(value, name, test) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw invalid(name);
  if (!Object.values(value).every(test)) throw invalid(name);
  return value;
}
const isTextList = (value) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");
const answers = (value) => record(value, "answers", isTextList);
/** Answers read from the database: anything unexpected becomes an empty questionnaire. */
function storedAnswers(value) {
  try {
    return answers(value || {});
  } catch {
    return {};
  }
}

module.exports = { invalid, text, oneOf, uuid, integer, record, answers, storedAnswers };
