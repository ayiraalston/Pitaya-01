// Accounts saved by the Pitaya server, through the real HTTP server and a temporary file.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const folder = fs.mkdtempSync(path.join(os.tmpdir(), "pitaya-"));
const file = path.join(folder, "pitaya.json");
process.env.PITAYA_DATA_FILE = file;
delete process.env.SUPABASE_URL;
const { server } = require("../server.js");
const { openAccounts } = require("../local-accounts.js");

const ana = { email: "ana@example.com", password: "synthetic-ana-1" };
const bia = { email: "bia@example.com", password: "synthetic-bia-2" };
const profile = { preferredName: "Teste", privacyAcceptedAt: "2026-01-01T00:00:00.000Z" };
let address;
const call = async (name, input = {}, token = "") => {
  const response = await fetch(`${address}/api/${name}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
  });
  return { status: response.status, body: await response.json() };
};
const error = console.error;
before(async () => {
  console.error = () => {};
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  address = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  console.error = error;
  server.close();
  fs.rmSync(folder, { recursive: true });
});

test("each person creates an account and only their own password opens it", async () => {
  assert.equal((await call("accountSignUp", ana)).status, 200);
  assert.equal((await call("accountSignUp", bia)).status, 200);
  assert.equal((await call("accountSignUp", { ...ana, email: " ANA@example.com " })).status, 409);
  assert.equal((await call("accountSignIn", ana)).status, 200);
  assert.equal((await call("accountSignIn", { ...ana, password: bia.password })).status, 401);
  const unknown = await call("accountSignIn", { ...ana, email: "nobody@example.com" });
  assert.equal(unknown.status, 401);
  assert.equal((await call("accountSignUp", { email: "x@example.com", password: "short" })).status, 400);
  assert.equal((await call("accountSignUp", { email: "no-at", password: "long enough" })).status, 400);
});
test("passwords and session codes are never written to the file or sent by the website", async () => {
  const { body } = await call("accountSignIn", ana);
  const saved = fs.readFileSync(file, "utf8");
  for (const secret of [ana.password, bia.password, body.token]) assert.ok(!saved.includes(secret));
  assert.deepEqual(Object.keys(body.user), ["id", "email"]);
  assert.equal((await fetch(`${address}/server/data/pitaya.json`)).status, 404);
});
test("account data needs a session, and signing out ends it", async () => {
  assert.equal((await call("getBootstrap")).status, 401);
  assert.equal((await call("getBootstrap", {}, "invented")).status, 401);
  const { token } = (await call("accountSignIn", ana)).body;
  assert.equal((await call("getBootstrap", {}, token)).status, 200);
  await call("accountSignOut", {}, token);
  assert.equal((await call("getBootstrap", {}, token)).status, 401);
  assert.equal((await call("accountUser", {}, token)).body.user, null);
});
test("people see only their own progress, which survives a restart", async () => {
  const a = (await call("accountSignIn", ana)).body.token;
  const b = (await call("accountSignIn", bia)).body.token;
  for (const token of [a, b]) await call("ensureProfile", profile, token);
  await call("saveQuestionnaire", { answers: { q1: ["return"] }, completed: false }, a);
  assert.deepEqual((await call("getBootstrap", {}, a)).body.questionnaire, { q1: ["return"] });
  assert.deepEqual((await call("getBootstrap", {}, b)).body.questionnaire, {});

  const reopened = openAccounts(file);
  const { supabase, userId } = reopened.learner(a);
  const rows = (await supabase.from("questionnaire_responses").select("answers")).data;
  assert.deepEqual(rows, [{ answers: { q1: ["return"] } }]);
  // The connection itself blocks other people's rows and self-made credentials.
  const other = reopened.learner(b).supabase;
  assert.ok((await other.from("profiles").insert({ user_id: userId })).error);
  assert.deepEqual((await other.from("profiles").select("*").eq("user_id", userId)).data, []);
  assert.ok((await supabase.from("credentials").insert({ user_id: userId })).error);
});
test("deleting an account removes the person and their data, and nobody else's", async () => {
  const { token, user } = (await call("accountSignIn", ana)).body;
  assert.equal((await call("deleteOwnAccount", {}, token)).status, 200);
  assert.ok(!fs.readFileSync(file, "utf8").includes(user.id));
  assert.equal((await call("accountSignIn", ana)).status, 401);
  assert.equal((await call("accountSignIn", bia)).status, 200);
});
test("ten wrong passwords pause that email, even when sent together", async () => {
  const wrong = { ...bia, password: "wrong-password" };
  const answers = await Promise.all(Array.from({ length: 14 }, () => call("accountSignIn", wrong)));
  assert.equal(answers.filter((answer) => answer.status === 401).length, 10);
  assert.equal((await call("accountSignIn", bia)).status, 429);
});
