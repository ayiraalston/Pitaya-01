"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { makeResumeDraft } = require("../resume-draft.js");
const { accountFunctions, publicFunctions } = require("../api.js");
const content = require("../content.js");
const input = { jobId: "gupy-12847834", language: "en", useAI: true };
const context = { userId: "private-id" };
function fixture(generate) {
  return makeResumeDraft({
    key: () => "fake", generate, jobs: () => content.currentJobs(new Date("2026-12-20T12:00Z")),
    load: async (_, ctx) => {
      assert.equal(ctx, context);
      return { profile: { preferredName: "private-name", ageRange: "private-age" },
        questionnaire: { q4: ["customer"], toLearn: ["CRM-01"] },
        competencies: ["XLS-03", "EML-03", "DOC-05", "CRM-01"].map((competencyId,i) =>
          ({ competencyId, status: ["credential_earned","demonstrated","demonstrated","learning"][i] })) };
    },
  });
}
test("resume drafts are account-only and keep direct matches above model suggestions", async () => {
  assert.equal(typeof accountFunctions.resumeDraft, "function");
  assert.equal(publicFunctions.resumeDraft, undefined);
  let payload;
  const draft = await fixture(async args => {
    payload = args.input;
    return { ranked: ["DOC-05", "XLS-03"] };
  })({ ...input, skills: ["CRM-01"] }, context);
  assert.doesNotMatch(payload, /private-|CRM-01|customer service/i);
  assert.equal(draft.aiSelected, true);
  assert.deepEqual(draft.skills.map(s => s.id), ["XLS-03","DOC-05","EML-03"]);
  assert.match(draft.summary, /customer service/);
});
test("invalid IDs, failures and opt-out keep the reviewed bilingual fallback", async () => {
  let calls = 0;
  const run = fixture(async () => {
    if (++calls === 1) return { ranked: ["CRM-01"] };
    throw Error("offline");
  });
  const pt = { ...input, language: "pt" };
  const local = await run({ ...pt, useAI: false }, context);
  assert.match(local.summary, /atendimento ao cliente/);
  assert.deepEqual(await run(pt, context), local);
  assert.deepEqual(await run(pt, context), local);
  await assert.rejects(run({ ...pt, jobId: "fake" }, context), { status: 400 });
  assert.equal(calls, 2);
});
