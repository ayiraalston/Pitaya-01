// Onboarding, recommendations, wording limits, pictures, voice matching and profile answers.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const engine = require("../engine.js");
const content = require("../content.js");
const { accountFunctions } = require("../api.js");
const { matchSpokenAnswer } = require("../../js/data/spoken-answers.js");
const { onboardingQuestions, profileQuestions, diagnosticQuestions, workplaceQuestions } = content;

const countWords = (text) => text.trim().split(/\s+/).length;
const graded = [...diagnosticQuestions, ...workplaceQuestions];
const texts = (text) => [text.pt, text.en];

// ---------- Questions ----------

test("onboarding asks six questions and the rest is optional in the profile", () => {
  assert.deepEqual(onboardingQuestions.map((q) => q.id), ["q1", "q4", "q5", "q6", "q7", "q11"]);
  assert.deepEqual(profileQuestions.map((q) => q.id), ["q2", "q3", "q8", "q9", "q10", "q12", "q13"]);
  assert.ok(profileQuestions.every((q) => !q.required));
});
test("every questionnaire question has a not-sure answer, except private work status", () => {
  for (const question of [...onboardingQuestions, ...profileQuestions]) {
    const ids = question.options.map((option) => option.id);
    assert.ok(ids.some((id) => ["unsure", "recommend", "private"].includes(id)), question.id);
  }
});
test("every question has 20 words or fewer in both languages", () => {
  for (const question of [...onboardingQuestions, ...profileQuestions, ...graded])
    for (const text of texts(question.prompt || question.title))
      assert.ok(countWords(text) <= 20, `${question.id}: ${text}`);
});
test("the situation before a question uses sentences of 20 words or fewer", () => {
  for (const { id, context } of graded)
    if (context)
      for (const text of texts(context))
        for (const sentence of text.split(/(?<=[.!?])\s+/))
          assert.ok(countWords(sentence) <= 20, `${id}: ${sentence}`);
});
test("onboarding answers have pictures that exist", () => {
  const icons = fs.readFileSync(path.join(__dirname, "../../js/core/icons.js"), "utf8");
  const known = (icon) => icons.includes(`\n  "${icon}":`) || icons.includes(`\n  ${icon}:`);
  for (const question of onboardingQuestions)
    for (const option of question.options) assert.ok(known(option.icon), `${question.id} ${option.id}`);
  for (const { visual } of diagnosticQuestions)
    for (const item of (visual && visual.items) || []) if (item.icon) assert.ok(known(item.icon), item.icon);
});
test("at least half of the diagnostic questions have a described picture", () => {
  const pictures = diagnosticQuestions.filter((question) => question.visual);
  assert.equal(pictures.length, 15);
  for (const { id, visual } of pictures) for (const alt of texts(visual.alt)) assert.ok(alt, id);
});
test("picture markers point to the button with the same answer position", () => {
  for (const { id, visual, options } of diagnosticQuestions) {
    if (!visual || visual.kind !== "picture") continue;
    const buttons = visual.items.filter((item) => item.tone === "button");
    for (const [index, { hotspot }] of options.entries())
      if (hotspot) {
        assert.ok(hotspot.y > buttons[index].y && hotspot.y < buttons[index].y + 15, id);
        assert.ok(hotspot.x + 4.5 <= buttons[index].x, `${id}: marker covers a label`);
      }
  }
});

// ---------- Choosing answers ----------

test("none and not sure never stay together with other answers", () => {
  const tools = onboardingQuestions.find((question) => question.id === "q6");
  assert.deepEqual(content.chooseAnswer(tools, ["excel"], "email"), ["excel", "email"]);
  assert.deepEqual(content.chooseAnswer(tools, ["excel", "email"], "none"), ["none"]);
  assert.deepEqual(content.chooseAnswer(tools, ["unsure"], "word"), ["word"]);
  assert.deepEqual(content.chooseAnswer(tools, ["excel"], "excel"), []);
});
test("an optional single answer can be cleared", () => {
  const [work] = profileQuestions;
  assert.deepEqual(content.chooseAnswer(work, ["formal"], "formal"), []);
});

// ---------- Recommendations ----------

const finance = ["lesson-xls-sum", "lesson-xls-filter", "lesson-job-upload"];
const general = ["lesson-eml-forward", "lesson-xls-sum", "lesson-doc-pdf", "lesson-job-upload"];

test("Marlene's answers keep the reviewed finance pathway", () => {
  const answers = { q1: ["return"], q6: ["excel", "email"], q7: ["excel"] };
  assert.deepEqual(engine.recommendLessons(finance, answers), finance);
});
test("goals, tools and the first topic change the recommended lessons", () => {
  const lessons = (answers) => engine.recommendLessons(general, answers);
  assert.deepEqual(lessons({}), general);
  assert.equal(lessons({ q7: ["documents"] })[0], "lesson-doc-pdf");
  assert.deepEqual(lessons({ q7: ["recommend"] }), general);
  assert.ok(!lessons({ q1: ["current-job"] }).includes("lesson-job-upload"));
  assert.ok(lessons({ q1: ["business"] }).includes("lesson-wpp-replies"));
  assert.equal(engine.recommendLessons(finance, { q6: ["none"] })[0], "lesson-eml-forward");
});
test("every combination gives 3 or 4 different approved lessons, with the résumé lesson for job seekers", () => {
  const options = (id) => [undefined, ...onboardingQuestions.find((q) => q.id === id).options.map((o) => [o.id])];
  const approved = content.lessonBlueprints.map((lesson) => lesson.id);
  for (const path of [finance, general, ["lesson-wpp-replies", "lesson-eml-forward", "lesson-xls-sum", "lesson-job-upload"]])
    for (const q1 of options("q1"))
      for (const q6 of options("q6"))
        for (const q7 of options("q7")) {
          const lessons = engine.recommendLessons(path, { q1, q6, q7 });
          const name = JSON.stringify({ q1, q6, q7 });
          assert.ok(lessons.length >= 3 && lessons.length <= 4, name);
          assert.equal(new Set(lessons).size, lessons.length, name);
          assert.ok(lessons.every((id) => approved.includes(id)), name);
          if (!q1 || !["current-job", "business"].includes(q1[0]))
            assert.ok(lessons.includes("lesson-job-upload"), name);
        }
});
test("profile answers never change the pathway or the lessons", () => {
  const answers = { q1: ["return"], q4: ["retail"], q5: ["retail"], q6: ["none"], q7: ["email"] };
  const more = Object.fromEntries(profileQuestions.map((q) => [q.id, q.options.map((o) => o.id)]));
  const both = { ...answers, ...more, age: ["70-plus"] };
  assert.equal(engine.inferPathway(both), engine.inferPathway(answers));
  assert.deepEqual(engine.recommendLessons(general, both), engine.recommendLessons(general, answers));
});

// ---------- Saving profile answers ----------

test("saving profile answers keeps the onboarding answers and the onboarding step", async () => {
  const written = {};
  const stored = { q4: ["finance"], q13: ["sp"] };
  const supabase = {
    from(table) {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: { answers: stored }, error: null }),
        upsert: async (value) => ((written[table] = value), { data: null, error: null }),
      };
      return query;
    },
  };
  const answers = { q2: ["retired"], q13: [], q4: ["retail"], age: ["70-plus"] };
  await accountFunctions.saveProfileAnswers({ answers }, { supabase, userId: "test-user" });
  assert.deepEqual(Object.keys(written), ["questionnaire_responses"]);
  assert.deepEqual(written.questionnaire_responses.answers, { q4: ["finance"], q13: [], q2: ["retired"] });
  assert.ok(!("completed_at" in written.questionnaire_responses));
});

// ---------- Voice answers ----------

const spokenOptions = (question, language, letters) =>
  question.options.map((option) => ({
    id: option.id,
    label: option.label[language],
    ...(letters && { letter: option.id }),
  }));
test("saying an answer exactly as written always selects it", () => {
  for (const question of onboardingQuestions)
    for (const language of ["pt", "en"]) {
      const options = spokenOptions(question, language);
      for (const { id, label } of options)
        assert.deepEqual(matchSpokenAnswer(label, options, question.multiple), [id], `${question.id} ${label}`);
    }
});
for (const [id, language, spoken, expected] of [
  ["q6", "pt", "eu já usei excel e whatsapp", ["excel", "whatsapp"]],
  ["q6", "en", "I used Excel and Word", ["excel", "word"]],
  ["q6", "en", "I do not want Excel", []],
  ["q6", "pt", "não sei", ["unsure"]],
  ["q7", "pt", "quero aprender e-mail", ["email"]],
  ["q7", "en", "I'm not sure", ["recommend"]],
  ["q11", "pt", "ouvindo", ["listening"]],
  ["q11", "en", "banana", []],
  ["q4", "en", "I worked in a kitchen", ["food"]],
])
  test(`voice: “${spoken}”`, () => {
    const question = onboardingQuestions.find((item) => item.id === id);
    const found = matchSpokenAnswer(spoken, spokenOptions(question, language), question.multiple);
    assert.deepEqual([...found].sort(), [...expected].sort());
  });
test("voice understands a safe answer that starts with no", () => {
  const options = spokenOptions(content.getQuestion("SEC-01-Q001"), "pt", true);
  assert.deepEqual(matchSpokenAnswer("não pagar e verificar a vaga", options), ["A"]);
  assert.deepEqual(matchSpokenAnswer("não quero enviar dados bancários", options), []);
});
test("voice accepts the letters shown beside the answers", () => {
  const options = spokenOptions(content.getQuestion("DIG-02-Q001"), "pt", true);
  for (const [spoken, id] of [["letra B", "B"], ["bê", "B"], ["opção cê", "C"], ["copiar", "A"], ["ainda não sei", "D"], ["xis", undefined]])
    assert.deepEqual(matchSpokenAnswer(spoken, options), id ? [id] : [], spoken);
});
