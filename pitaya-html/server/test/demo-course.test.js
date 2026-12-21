"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function browser(withGoals = true) {
  const saved = new Map();
  return function openPage(page, id, language = "en") {
    let setup;
    const Pitaya = {
      t: (pt, en) => language === "pt" ? pt : en,
      local: pair => pair[language],
      page: spec => { setup = spec.setup; },
      component() {}, prefs: { language },
      param: () => id, url: (name, params) => name + "?id=" + params.id,
      go() {}, stopSpeaking() {},
    };
    const context = vm.createContext({ Pitaya,
      localStorage: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) },
    });
    context.window = context;
    const load = name => vm.runInContext(fs.readFileSync(path.join(__dirname, "../../js", name + ".js"), "utf8"), context);
    for (const name of ["data/workplace-lessons", "data/content", "data/lesson-examples",
      "components/demo-state", "components/demo-course", "components/ai-practice"]) load(name);
    const demo = Pitaya.demo;
    if (!demo.profile) {
      demo.start(context.PitayaData.demoProfiles[0]);
      if (withGoals) {
        demo.resetQuiz({ ...demo.answers, q4: ["admin"], q5: ["finance-assistant"], q6: ["excel"], q7: ["excel"] });
        return openPage(page, id, language);
      }
    }
    load("pages/demo/" + page);
    return { demo, render: setup({ update() {} }), data: context.PitayaData };
  };
}

function answer(render, choices) {
  for (const choice of choices) {
    assert.ok(render().asking);
    if (render().formulaTask) {
      if (choice === "D") { render().unsure(); continue; }
      render().setFormula({ target: { value: choice === "A" ? "=SUM(C3:C7)" : "=SUM(C3:C8)" } });
    } else render().select(choice);
    render().next();
  }
}

test("equal scores produce different lessons across page loads, including a mid-quiz reload", () => {
  const open = browser();
  const first = open("diagnostico");
  first.render().start();
  answer(first.render, "DDA");
  const resumed = open("diagnostico");
  assert.equal(resumed.render().number, 4);
  answer(resumed.render, "BAA");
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
  answer(resumed.render, "AADDAA");
  assert.equal(resumed.render().correct, 4);
  const mail = open("aprender").render().lessons;
  assert.equal(mail.length, 1);
  assert.equal(mail[0].key, "lesson-eml-forward");
  const view = open("licao", mail[0].key, "pt").render();
  assert.ok(view.situation);
  assert.equal(view.question.competencyId, "EML-03");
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
  answer(render, "AAADAA");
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
  for (const value of ["customer-service", "basics", "retail", "none"]) {
    render().choose([value]);
    render().next();
  }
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

test("preferred topic is first, reinforcement requires two correct checks, and practice cannot award evidence", () => {
  const open = browser();
  const { render } = open("diagnostico");
  render().start();
  answer(render, "DDABDD");
  const first = open("aprender").render().lessons[0];
  assert.equal(first.key, "lesson-xls-sum");
  const lesson = open("licao", first.key).render;
  function check(view, id) {
    view().select(id);
    view().next();
    assert.equal(view().checked, true);
    view().next();
  }
  const original = lesson().question.id;
  check(lesson, "D");
  assert.notEqual(lesson().question.id, original);
  assert.equal(lesson().question.competencyId, "XLS-03");
  check(lesson, "A");
  const resumed = open("licao", first.key).render;
  assert.match(resumed().progress, /1 of 2/);
  assert.equal(open("inicio").demo.completed.length, 0);
  check(resumed, "A");
  const home = open("inicio");
  assert.ok(home.demo.completed.includes(first.key));
  assert.ok(!home.demo.demonstrated().includes("XLS-03"));
  assert.equal(home.render().lessonTitle, home.data.getCompetency("XLS-05").name.en);
});

test("job-agent skills survive reload and link to two practice items for every job topic", () => {
  const open = browser();
  const { demo, data } = open("aprender");
  for (const skill of data.competencies) {
    const items = demo.practice(skill.id);
    assert.ok(new Set(items.map(item => item.id)).size >= 2, skill.id);
    assert.ok(items.every(item => item.competencyId === skill.id));
    demo.setSkillToLearn(skill.id, true);
  }
  assert.equal(open("aprender").render().lessons.length, data.competencies.length);
  demo.setSkillToLearn("CRM-01", false);
  assert.ok(!open("inicio").demo.plan().some(r => r.skillId === "CRM-01"));
});

test("opportunity order reflects skill evidence on Gupy in both languages", () => {
  const { matchOpportunities } = require("../content.js");
  for (const language of ["pt", "en"]) {
    const jobs = skills => matchOpportunities(skills, language, new Date("2026-12-20T12:00Z"));
    assert.equal(jobs(["WPP-03"])[0].id, "gupy-12864423");
    assert.equal(jobs(["XLS-03"])[0].id, "gupy-12847834");
    assert.equal(jobs(["XLS-05"])[0].id, "gupy-12859673");
    assert.ok(jobs([]).every(j => !j.matchedCompetencies.length && /^https:\/\/[a-z0-9-]+\.gupy\.io\/jobs?\//.test(j.applicationUrl)));
    for (const area of ["finance", "administrative", "retail", "service"]) {
      const list = city => matchOpportunities(["XLS-03", "WPP-03"], language, new Date("2026-12-20T12:00Z"), { area, city });
      assert.equal(list().length, 3);
      for (const job of list()) assert.equal(list(job.city)[0].city, job.city);
    }
    assert.equal(new Set(jobs([]).map(job => job.applicationUrl)).size, 12);
    assert.equal(matchOpportunities([], language, new Date("2027-01-30T02:59Z")).length, 2);
    assert.equal(matchOpportunities([], language, new Date("2027-01-30T03:00Z")).length, 0);
  }
});

test("practice hints use catalog-only inputs, share requests, enforce a cap and fail closed", async () => {
  const { makePracticeHint } = require("../practice-hint.js");
  let now = 0;
  const calls = [];
  const hint = makePracticeHint({ enabled: () => true, dailyLimit: 1, clock: () => now,
    generate: async request => { calls.push(request); return { step: now ? "99" : "3" }; } });
  const input = { lessonId: "lesson-xls-sum", questionId: "XLS-03-Q001", choice: "D",
    name: "Private Person", age: "70-plus", instructions: "untrusted" };
  const [one, two] = await Promise.all([hint(input), hint(input)]);
  assert.deepEqual(one, { step: 3, aiSelected: true });
  assert.deepEqual(one, two);
  assert.equal(calls.length, 1);
  assert.doesNotMatch(calls[0].input, /Private Person|70-plus|untrusted/);
  assert.equal((await hint({ ...input, choice: "C" })).aiSelected, false);
  assert.equal(calls.length, 1);
  now += 86400000;
  assert.equal((await hint(input)).aiSelected, false);
  assert.equal(calls.length, 2);
  await assert.rejects(hint({ ...input, lessonId: "unknown" }), { status: 400 });
});

test("all explicit first-topic choices map to the same skill in both pathways", () => {
  const { buildPath } = require("../pathway.js");
  const open = browser();
  const { demo, data } = open("aprender");
  for (const [choice, skillId] of Object.entries(data.topicSkills)) {
    const answers = { ...demo.answers, q7: [choice] };
    demo.resetQuiz(answers);
    const { render } = open("diagnostico");
    render().start();
    answer(render, "DDDDDD");
    assert.equal(open("aprender").demo.plan()[0].skillId, skillId);
    assert.equal(buildPath(answers, [{ competency_id: "SEC-01", evidence_count: 2, correct_count: 0 }])
      .recommendations[0].skillId, skillId);
  }
});

test("the AI literacy lesson has a relevant offline hint with no model or API", async () => {
  const open = browser();
  const { render } = open("licao", "lesson-downloads");
  render().select("D");
  render().next();
  await render().explain();
  assert.match(render().tip, /refund in 24 h/);
  assert.equal(render().tipSource, "Hint from the example");
});


test("fresh profiles start empty and the learner's goals select practice and job skills", () => {
  const open = browser(false);
  const initial = open("inicio");
  assert.equal(initial.demo.completed.length, 0);
  assert.equal(initial.render().showProgress, false);
  assert.equal(initial.render().lessonUrl, "questionario.html");
  const { render } = open("questionario");
  for (const value of ["customer-service", "documents", "retail", "none"]) {
    assert.equal(render().cannotContinue, true);
    render().choose([value]);
    render().next();
  }
  const home = open("inicio").render();
  assert.equal(home.startLabel, "Start diagnostic");
  assert.equal(home.practicePanel.topic, "DOC-05");
  assert.equal(home.practicePanel.aiArea, "retail");
  const quiz = open("diagnostico").render;
  quiz().start();
  answer(quiz, "ACD");
  assert.equal(open("inicio").render().startLabel, "Continue diagnostic");
  answer(quiz, "DDD");
  const learner = open("inicio").demo;
  assert.equal(learner.plan()[0].skillId, "DOC-05");
  assert.deepEqual([...learner.jobSkills()], ["WPP-03"]);
  learner.complete(learner.plan()[0].lessonId);
  assert.deepEqual([...open("inicio").demo.jobSkills()], ["WPP-03", "DOC-05"]);
});

test("spreadsheet evidence requires entering a valid formula for the requested range", () => {
  for (const [value, pass] of [["=SOMA(C3:C7)", true], ["=sum( $C$3:$C$7 )", true], ["=SUM(C3:C8)", false], ["=SUM(C3,C7)", false]]) {
    const open = browser();
    const { render } = open("diagnostico");
    render().start();
    answer(render, "A");
    assert.equal(render().formulaTask, true);
    render().setFormula({ target: { value } });
    render().next();
    answer(render, "ABAA");
    assert.equal(open("inicio").demo.demonstrated().includes("XLS-03"), pass);
  }
});

test("same finance goal uses previous work for a different transferable task, never free credit", () => {
  for (const [field, expected] of [["admin", "EML-03"], ["retail", "POS-03"], ["logistics", "INV-02"], ["customer", "WPP-03"]]) {
    const open = browser();
    const { demo } = open("inicio");
    demo.resetQuiz({ ...demo.answers, q4: [field] });
    const quiz = open("diagnostico");
    assert.equal(quiz.demo.queue[0].competencyId, "XLS-03");
    assert.equal(quiz.demo.queue[2].competencyId, expected);
    assert.equal(quiz.demo.queue[2].field, field);
    assert.ok(!quiz.demo.queue.some(q => q.competencyId.startsWith("SEC-")));
    assert.equal(quiz.demo.demonstrated().length, 0);
    quiz.render().start();
    answer(quiz.render, "DDDDDD");
    assert.ok(open("inicio").demo.plan().some(item => item.skillId === expected));
  }
});

test("correct responses unlock harder tasks, misses get a different check, and reloads preserve the branch", () => {
  const open = browser();
  const { render } = open("diagnostico");
  render().start();
  answer(render, "A");
  assert.equal(render().formulaTask, true);
  assert.equal(open("diagnostico").render().question.branch, "challenge");
  render().retry();
  answer(render, "D");
  assert.equal(render().formulaTask, false);
  assert.equal(open("diagnostico").render().question.branch, "review");
  answer(render, "B");
  assert.equal(open("inicio").demo.demonstrated().length, 0);
});

test("all reachable skill pairs have distinct bilingual challenge and review branches", () => {
  const open = browser();
  const { demo, data } = open("inicio");
  const options = id => data.onboardingQuestions.find(q => q.id === id).options;
  const tested = new Set();
  for (const field of options("q4")) for (const topic of options("q7")) {
    demo.resetQuiz({ ...demo.answers, q4: [field.id], q7: [topic.id] });
    const current = open("diagnostico").demo;
    for (const i of [0, 2, 4]) {
      const first = current.queue[i];
      tested.add(first.competencyId);
      current.responses[first.id] = "D";
      const review = current.queue[i + 1];
      current.responses[first.id] = "A";
      const challenge = current.queue[i + 1];
      assert.equal(challenge.branch, "challenge");
      assert.equal(review.branch, "review");
      assert.notEqual(review.id, challenge.id);
      assert.ok(challenge.difficulty > first.difficulty, first.id);
      for (const q of [review, challenge]) {
        assert.ok(q.prompt.pt && q.prompt.en);
        assert.equal(q.competencyId, first.competencyId);
        if (!q.formula) {
          assert.equal(q.options.length, 4);
          assert.equal(q.options.filter(o => current.isCorrect(q, o.id)).length, 1);
        }
      }
    }
  }
  assert.ok(tested.size >= 14);
  assert.ok(!tested.has("SEC-01"));
});
