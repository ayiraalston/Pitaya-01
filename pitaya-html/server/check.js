// Small validators for data sent by the browser. Each returns the value or throws a 400 error.
"use strict";
const { questionnaireQuestions, competencies } = require("./content.js");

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
const knownOptions = {
  ...Object.fromEntries(
    questionnaireQuestions.map((question) => [
      question.id,
      question.options.map((option) => option.id),
    ]),
  ),
  // Skills the learner added from a job ad. They add lessons and never change the score.
  toLearn: competencies.map((skill) => skill.id),
  // Saved as "area:level" by the old familiarity page. Question q6 replaced it; old answers still count.
  familiarity: ["documents", "spreadsheets", "files", "meetings"].flatMap((area) =>
    ["new", "some", "confident"].map((level) => `${area}:${level}`),
  ),
};
/** Keeps only known questions and options, so age or typed text can never come in as an answer. */
function answers(value) {
  record(value, "answers", isTextList);
  const known = {};
  for (const id in knownOptions)
    if (Object.hasOwn(value, id))
      known[id] = value[id].filter((option) => knownOptions[id].includes(option));
  return known;
}
/** Answers read from the database: anything unexpected becomes an empty questionnaire. */
function storedAnswers(value) {
  try {
    return answers(value || {});
  } catch {
    return {};
  }
}

module.exports = { invalid, text, oneOf, uuid, integer, record, answers, storedAnswers };
