// What leaves the server for the AI. Uses synthetic answers and a fake database; calls no service.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const ai = require("../ai.js");
const aiPrivacy = require("../ai-privacy.js");
const check = require("../check.js");
const { questionnaireQuestions } = require("../content.js");
const { accountFunctions } = require("../api.js");

// Every real option, plus data that must never be stored as an answer or sent to the AI.
const everyAnswer = Object.fromEntries(
  questionnaireQuestions.map((question) => [question.id, question.options.map((option) => option.id)]),
);
const unsafe = {
  ...everyAnswer,
  q7: ["excel", "My phone is 555-0100"],
  familiarity: ["spreadsheets:some", "age:70-plus"],
  age: ["70-plus"],
  ageRange: ["70-plus"],
};

/** Answers every query with `rows[table]` and records what is written. */
function fakeDatabase(rows) {
  const written = {};
  const from = (table) => {
    let data = rows[table] ?? null;
    const query = new Proxy(
      {},
      {
        get: (_, name) => {
          if (name === "then") return (done) => done({ data, error: null });
          return (value) => {
            if (["insert", "upsert", "update"].includes(name)) {
              written[table] = value;
              data = { id: "row", created_at: "2026-01-01", ...value };
            }
            return query;
          };
        },
      },
    );
    return query;
  };
  return { from, written };
}

/** Runs an account function and returns the exact text it would send to the AI. */
async function textSentToAi(name, input, rows) {
  const original = ai.generateStructured;
  const error = console.error;
  let sent;
  ai.generateStructured = async (request) => {
    sent = `${request.instructions}\n${request.input}`;
    throw new Error("stopped by the test"); // The reviewed fallback takes over.
  };
  console.error = () => {};
  try {
    await accountFunctions[name](input, { supabase: fakeDatabase(rows), userId: "test-user" });
  } finally {
    ai.generateStructured = original;
    console.error = error;
  }
  return sent;
}

test("the questionnaire keeps only known questions and options", () => {
  const answers = check.answers(unsafe);
  assert.deepEqual(answers.q7, everyAnswer.q7.filter((id) => id === "excel"));
  assert.deepEqual(answers.familiarity, ["spreadsheets:some"]);
  assert.ok(!("age" in answers) && !("ageRange" in answers));
});
test("invalid questionnaires are still rejected", () => {
  assert.throws(() => check.answers({ q1: "return" }), { status: 400 });
  assert.throws(() => check.answers(null), { status: 400 });
});
test("saving the questionnaire never stores an extra age field", async () => {
  const supabase = fakeDatabase({});
  await accountFunctions.saveQuestionnaire(
    { answers: unsafe, completed: true },
    { supabase, userId: "test-user" },
  );
  assert.ok(!/70-plus|555-0100/.test(JSON.stringify(supabase.written)));
});

const rows = {
  questionnaire_responses: { answers: unsafe },
  user_competencies: [],
  profiles: { preferred_name: "Test Person", age_range: "70-plus" },
};
for (const [name, input] of [
  ["generateLearningPath", {}],
  ["getOrCreateLesson", { blueprintId: "lesson-eml-forward" }],
])
  test(`${name} sends the AI no personal data`, async () => {
    const sent = await textSentToAi(name, input, rows);
    if (name === "generateLearningPath") return assert.equal(sent, undefined);
    assert.ok(sent.includes("excel"), "learning goals are still sent");
    for (const private_ of ["70-plus", "ageRange", "555", "Test Person", "test-user"])
      assert.ok(!sent.includes(private_), private_);
    // Work situation, internet access, work conditions, location and accessibility needs.
    for (const id of ["q2", "q9", "q12", "q13", "q14"]) assert.ok(!sent.includes(`"${id}"`), id);
    assert.ok(!sent.includes("perus"), "location");
  });

test("companion PII redaction strips email, CPF, phone, address, name and age mentions", () => {
  const { input, redactedTypes } = aiPrivacy.sanitizeCompanionInput({
    message:
      "Meu nome é Maria Silva, tenho 64 anos, moro na Rua das Flores, 120 CEP 05204-000, CPF 123.456.789-00, tel (11) 98765-4321, email maria@example.com. Como abro Aprender?",
    pageContext: "/inicio",
    language: "pt",
  });
  assert.ok(!input.message.includes("Maria Silva"));
  assert.ok(!input.message.includes("64 anos"));
  assert.ok(!input.message.includes("123.456.789-00"));
  assert.ok(!input.message.includes("98765-4321"));
  assert.ok(!input.message.includes("maria@example.com"));
  assert.ok(input.message.includes("Aprender"));
  for (const kind of ["email", "cpf", "phone", "address", "name", "age"])
    assert.ok(redactedTypes.includes(kind), kind);
});

test("payload safety guard blocks leaked email, CPF, location q13 or ageRange keys", () => {
  assert.equal(aiPrivacy.checkPayloadSafety('{"ageRange":"60-69"}').ok, false);
  assert.equal(aiPrivacy.checkPayloadSafety('{"q13":["perus"]}').ok, false);
  assert.equal(aiPrivacy.checkPayloadSafety("contact maria@example.com").ok, false);
  assert.equal(aiPrivacy.checkPayloadSafety('{"pathway":"finance"}').ok, true);
});
