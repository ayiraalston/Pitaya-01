// The job agent: it adapts to the person and to the ads, blocks scams and never uses age.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const content = require("../content.js");
require("../../js/data/sample-jobs.js");
const { runJobAgent: runWithJobs, sampleJobs, jobAgentSkills } = require("../../js/data/job-agent.js");
const check = require("../check.js");
const { buildPath } = require("../pathway.js");

const runJobAgent = (profile, jobs = sampleJobs) => runWithJobs(profile, jobs);
const marlene = { area: "finance", experience: ["admin", "finance"], have: ["EML-03", "EML-04", "DOC-05"] };
const searches = (run) => run.steps.filter((s) => s.type === "search").map((s) => s.words.pt);

test("the agent changes its searches when the person's skills change", () => {
  const before = runJobAgent(marlene);
  const after = runJobAgent({ ...marlene, have: [...marlene.have, "XLS-03"] });
  assert.deepEqual(searches(before), ["financeiro", "administrativo", "e-mails"]);
  assert.deepEqual(searches(after), ["financeiro", "administrativo"]);
  assert.ok(!before.ready.some((item) => item.job.id === "f1"));
  assert.ok(after.ready.some((item) => item.job.id === "f1"));
});
test("the agent changes its searches when the ads change", () => {
  const [first] = sampleJobs;
  const easy = Array.from({ length: 5 }, (_, i) => ({ ...first, id: `x${i}`,
    ad: { pt: i < 3 ? "Setor financeiro. Enviar e-mails com dados." : "Setor financeiro. Enviar e-mails com dados e conferir totais.", en: "" } }));
  const run = runJobAgent(marlene, easy);
  assert.deepEqual(searches(run), ["financeiro"]);
  assert.ok(run.complete);
});
test("every decision follows what was read, and each ad is read once", () => {
  const { steps } = runJobAgent(marlene);
  const read = steps.filter((s) => s.type === "read").map((s) => s.job.id);
  assert.equal(new Set(read).size, read.length);
  steps.forEach((step, i) => step.type === "search" && assert.equal(steps[i - 1].type, "decision"));
});
test("scams are never recommended and jobs are placed by the skills in the ad", () => {
  const scams = ["f3", "a5"];
  for (let mask = 0; mask < 2 ** jobAgentSkills.length; mask += 7) {
    const have = jobAgentSkills.filter((_, i) => mask & (1 << i));
    for (const area of ["finance", "administrative", "service", "retail", "general"]) {
      const run = runJobAgent({ area, experience: ["customer"], have });
      for (const item of [...run.ready, ...run.stretch]) assert.ok(!scams.includes(item.job.id));
      assert.ok(run.ready.every((item) => item.missing.length === 0 && item.matched.length > 0));
      assert.ok(run.stretch.every((item) => item.missing.length > 0));
      assert.ok(run.counts.searches <= 5);
    }
  }
});
test("when nothing fits, the agent says so", () => {
  const run = runJobAgent({ area: "finance", experience: [], have: [] });
  assert.equal(run.complete, false);
  assert.equal(run.ready.length, 0);
});
test("age changes nothing", () => {
  const plain = runJobAgent(marlene);
  for (const ageRange of ["under-40", "50-59", "60-69", "70-plus"])
    assert.deepEqual(runJobAgent({ ...marlene, ageRange, age: ageRange }), plain);
});
test("every safe sample ad is understood, and every skill it needs has a lesson", () => {
  for (const job of sampleJobs) {
    const run = runJobAgent({ area: "administrative", have: [] }, [{ ...job, title: { pt: "administrativo", en: "" } }]);
    const step = run.steps.find((s) => s.type === "read");
    if (step.result !== "unsafe") assert.notEqual(step.result, "ready", job.id);
  }
  for (const id of jobAgentSkills) assert.ok(content.getBlueprint(id), id);
});
test("a skill added from a job gets a lesson, and unknown skills are refused", () => {
  const answers = check.answers({ q5: ["finance-assistant"], toLearn: ["WPP-03", "invented"] });
  assert.deepEqual(answers.toLearn, ["WPP-03"]);
  const item = buildPath(answers, []).recommendations.find((r) => r.skillId === "WPP-03");
  assert.match(item.why.en, /from a job ad/);
  const without = buildPath(check.answers({ q5: ["finance-assistant"] }), []);
  assert.ok(!without.recommendations.some((r) => r.skillId === "WPP-03"));
});
