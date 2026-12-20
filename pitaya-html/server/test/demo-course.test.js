"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function browser() {
  const saved = new Map();
  return (page, id, language = "en") => {
    let setup;
    const Pitaya = {
      t: (pt, en) => language === "pt" ? pt : en,
      local: pair => pair[language],
      page: spec => { setup = spec.setup; },
      param: () => id, url: (name, params) => name + "?id=" + params.id,
      go() {}, stopSpeaking() {},
    };
    const context = vm.createContext({ Pitaya,
      localStorage: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) },
    });
    context.window = context;
    const load = name => vm.runInContext(fs.readFileSync(path.join(__dirname, "../../js", name + ".js"), "utf8"), context);
    for (const name of ["data/workplace-lessons", "data/content", "data/lesson-examples",
      "components/demo-state", "components/demo-course"]) load(name);
    const demo = Pitaya.demo;
    if (!demo.profile) demo.start(context.PitayaData.demoProfiles[0]);
    load("pages/demo/" + page);
    return { demo, render: setup({ update() {} }), data: context.PitayaData };
  };
}

function answer(render, choices) {
  for (const choice of choices) {
    assert.ok(render().asking);
    render().select(choice);
    render().next();
  }
}

test("equal scores produce different lessons across page loads, including a mid-quiz reload", () => {
  const open = browser();
  const first = open("diagnostico");
  first.render().start();
  answer(first.render, "ADA");
  const resumed = open("diagnostico");
  assert.equal(resumed.render().number, 4);
  answer(resumed.render, "BDA");
  assert.equal(resumed.render().correct, 4);
  const list = open("aprender").render().lessons;
  assert.equal(list.length, 1);
  assert.equal(list[0].key, "lesson-xls-sum");
  assert.equal(open("inicio").render().lessonTitle, list[0].title);
  const sheet = open("licao", list[0].key).render();
  assert.equal(sheet.title, list[0].title);
  assert.match(sheet.steps[1].screen, /=SUM\(B2:B5\)/);
  assert.equal(sheet.question.competencyId, "XLS-03");
  resumed.render().retry();
  answer(resumed.render, "DAADAA");
  assert.equal(resumed.render().correct, 4);
  const safety = open("aprender").render().lessons;
  assert.equal(safety.length, 1);
  assert.equal(safety[0].key, "lesson-safe-recruitment");
  const view = open("licao", safety[0].key, "pt").render();
  assert.match(view.situation, /Pix/);
  assert.equal(view.question.competencyId, "SEC-01");
  assert.equal(view.steps.length, 3);
});

test("one correct answer still needs practice and a perfect retake clears recommendations", () => {
  const open = browser();
  const { render } = open("diagnostico");
  render().start();
  answer(render, "AAABAA");
  assert.equal(open("aprender").render().lessons.length, 0);
  assert.equal(open("inicio").render().hasLesson, false);
  render().retry();
  answer(render, "AAABAD");
  const lessons = open("aprender").render().lessons;
  assert.equal(lessons.length, 1);
  assert.equal(lessons[0].key, "lesson-eml-forward");
  assert.match(lessons[0].reason, /1 of 2/);
  render().retry();
  answer(render, "AAABAA");
  assert.equal(open("aprender").render().lessons.length, 0);
});

test("changed career and topic persist and every demo quiz has three distinct skill pairs", () => {
  const open = browser();
  const { render, data, demo } = open("questionario");
  render().next();
  render().next();
  render().choose(["finance-assistant", "customer-service"]);
  render().next();
  render().next();
  render().choose(["basics"]);
  render().skip();
  const changed = open("diagnostico").demo;
  assert.equal(changed.queue[1].competencyId, "WPP-03");
  assert.equal(changed.queue[2].competencyId, "DIG-02");
  const options = id => data.onboardingQuestions.find(q => q.id === id).options;
  for (const job of options("q5")) for (const topic of options("q7")) {
    demo.resetQuiz({ ...demo.answers, q5: [job.id], q7: [topic.id] });
    const { queue, results, practice, blueprint } = open("diagnostico").demo;
    assert.equal(new Set(queue.map(q => q.id)).size, 6);
    for (const { skillId, lessonId } of results()) {
      assert.equal(queue.filter(q => q.competencyId === skillId).length, 2);
      assert.equal(blueprint(lessonId).competencyId, skillId);
      assert.ok(practice(skillId).every(q => q.competencyId === skillId));
      assert.equal(data.lessonExamples[skillId].steps.length, 3);
    }
  }
});
