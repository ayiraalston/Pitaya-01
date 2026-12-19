"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { questions, summarize } = require("../diagnostic.js");
const { competencies } = require("../content.js");
const { isCorrectAnswer } = require("../grading.js");
const engine = require("../engine.js");
const { accountFunctions: api, publicFunctions } = require("../api.js");

const careers = {
  administrative: ["XLS-03", "DOC-05", "VDO-02", "XLS-05"],
  finance: ["XLS-03", "XLS-05", "ERP-01", "DOC-05"],
  service: ["WPP-03", "CRM-01", "VDO-02", "EML-04"],
  retail: ["WPP-03", "POS-03", "XLS-03", "INV-02"],
  general: ["XLS-03", "DOC-05", "VDO-02", "EML-04"],
};
for (const [path, career] of Object.entries(careers)) {
  test(path + " retains two distinct questions per skill across starts and shuffles", () => {
    const skills = new Set([...career, "DIG-02", "DIG-03", "SEC-01", "SEC-05", "EML-03", "JOB-04", "CLD-04",
      ...competencies.filter(c => c.pathways.includes(path)).map(c => c.id)]);
    for (const familiar of [true, false]) {
      const queues = [0, 0.35, 0.99].map(n => engine.buildDiagnosticQueue(path, familiar, () => n));
      assert.notDeepEqual(queues[0], queues[2]);
      for (const queue of queues) {
        assert.equal(queue.length, 2 * skills.size);
        for (const skill of skills)
          assert.equal(questions.filter(q => q.competencyId === skill && queue.includes(q.id)).length, 2);
      }
    }
  });
}

test("every item has bilingual copy, unique IDs and one valid key excluding uncertainty", () => {
  assert.equal(new Set(questions.map(q => q.id)).size, questions.length);
  for (const q of questions) {
    assert.equal(new Set(q.options.map(o => o.id)).size, q.options.length);
    assert.ok([1, 2, 3].includes(q.difficulty));
    for (const pair of [q.prompt, q.explanation, ...q.options.map(o => o.label)])
      assert.ok(pair.pt.trim() && pair.en.trim(), q.id);
    assert.equal(q.options.filter(o => isCorrectAnswer(q.id, o.id)).length, 1);
    const unknown = q.options.find(o => o.label.pt === "Ainda não sei");
    assert.equal(unknown.label.en, "I don't know yet");
    assert.equal(isCorrectAnswer(q.id, unknown.id), false);
  }
});

const ids = ["DIG-02-Q001", "DIG-02-Q002"];
test("duplicate evidence, missing responses and age cannot change a score", () => {
  const attempt = { question_ids: [...ids, ids[0]], current_index: 3, status: "completed" };
  const rows = ids.map(question_id => ({ question_id, is_correct: true }));
  assert.equal(engine.knowledgeState(0, 0), "not_assessed");
  assert.deepEqual(summarize(attempt, []).pending, ["DIG-02"]);
  assert.deepEqual(summarize(attempt, [rows[0], rows[0]]).pending, ["DIG-02"]);
  assert.deepEqual(summarize(attempt, rows).strengths, ["DIG-02"]);
  const run = age => {
    const answers = { age, q6: ["excel"] };
    return [engine.buildDiagnosticQueue(engine.inferPathway(answers), engine.hasUsedTools(answers), () => 0.4),
      summarize({ ...attempt, age }, [...rows, rows[0]])];
  };
  assert.deepEqual(run(22), run(63));
  assert.deepEqual(run(22)[1], summarize(attempt, rows));
});

function database(tables) {
  const db = require("../fairness/memory-database.js")();
  Object.assign(db.tables, tables);
  return db;
}

test("authenticated attempts survive reload, reject retries and preserve credentials", async () => {
  const users = ["a", "b"];
  const tables = {
    diagnostic_attempts: users.map(user_id => ({
      user_id, id: user_id.repeat(8) + "-0000-0000-0000-000000000000",
      question_ids: ids, current_index: 0, status: "in_progress", pathway: "general",
    })),
    questionnaire_responses: [{ user_id: "a", answers: { q6: ["excel"], familiarity: ["files:confident"] } }],
    user_competencies: [{ user_id: "a", competency_id: "DIG-02", status: "credential_earned" }],
    diagnostic_responses: [],
  };
  const supabase = database(tables);
  const read = userId => api.getOrStartDiagnostic({ userId: "a" }, { userId, supabase });
  const initial = await read("a");
  assert.equal(initial.reported.length, 2);
  assert.deepEqual(initial.strengths, []);
  for (const userId of users) {
    const { attemptId } = await read(userId);
    const answer = (questionId, selectedOption) => api.submitDiagnosticResponse(
      { attemptId, questionId, selectedOption, score: 100, userId: "a" }, { userId, supabase });
    await answer(ids[0], "A");
    await assert.rejects(answer(ids[0], "A"), { status: 409 });
    const resumed = await read(userId);
    assert.equal(resumed.question.id, ids[1]);
    assert.deepEqual(resumed.pending, ["DIG-02"]);
    assert.deepEqual(resumed.strengths, []);
    await answer(ids[1], userId === "a" ? "B" : "D");
  }
  assert.equal(tables.diagnostic_responses.length, 4);
  assert.equal(tables.user_competencies[0].status, "credential_earned");
  assert.deepEqual((await read("a")).strengths, ["DIG-02"]);
  const other = await read("b");
  assert.deepEqual(other.focus, ["DIG-02"]);
  assert.deepEqual(other.reported, []);
  assert.deepEqual(other.evidence["DIG-02"], { answered: 2, correct: 1 });
});

test("public verification returns only credential fields", async () => {
  const identifier = "PITAYA-EML-03-synthetic";
  const admin = () => database({ credentials: [{
    credential_identifier: identifier, competency_id: "EML-03", user_id: "private", name: "private",
  }] });
  const result = await publicFunctions.verifyCredential({ identifier }, { admin });
  assert.deepEqual(Object.keys(result).sort(),
    ["competencyName", "credentialIdentifier", "issuedAt", "score", "verificationStatus"]);
  assert.equal(JSON.stringify(result).includes("private"), false);
});
