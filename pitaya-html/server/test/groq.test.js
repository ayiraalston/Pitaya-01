const { test } = require("node:test");
const assert = require("node:assert/strict");
const { groqHint } = require("../practice-hint.js");

test("Groq uses a strict reviewed step schema and keeps provider errors private", async () => {
  const args = { instructions: "Select a step", input: "example", schema: { type: "object" } };
  let sent;
  const result = await groqHint(args, "test-secret", async (url, options) => {
    sent = { url, ...options };
    return { ok: true, json: async () => ({ choices: [{ message: { content: '{"step":"1"}' } }] }) };
  });
  assert.equal(sent.url, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(sent.headers.Authorization, "Bearer test-secret");
  assert.equal(sent.body.includes("test-secret"), false);
  const format = JSON.parse(sent.body).response_format.json_schema;
  assert.equal(format.strict, true);
  assert.deepEqual(format.schema, args.schema);
  assert.deepEqual(result, { step: "1" });
  await assert.rejects(groqHint(args, "key", async () => ({ ok: false })), /Groq unavailable/);
});
