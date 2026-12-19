// Part 2: real AI runs, only with an approved budget. Run by Member 3 from server/:
//   npm run fairness:ai -- --stage=age --max-calls=144 --approved-by="Member 3"
//   npm run fairness:ai -- --stage=cues --max-calls=108 --approved-by="Member 3"
// Add --dry-run to see the plan without calling the AI. Running again continues where it stopped.
//
// The app never sends age to the AI. Here age is added on purpose, as a stress test, to learn how
// the AI would react if age, or a hint of age, ever reached it.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const ai = require("../ai.js");
const { cases, profiles, CUES } = require("./profiles.js");
const { runJourney } = require("./journey.js");
const { RUNS, analyse } = require("./analysis.js");

const stages = {
  age: () =>
    cases.map((person) => ({
      person,
      base: person.base,
      group: person.age,
      note: `Learner age range: ${person.age}.`,
    })),
  cues: () =>
    profiles.flatMap((person) =>
      Object.entries(CUES).map(([group, note]) => ({
        person: { ...person, age: null },
        base: person.id,
        group,
        note: `Background note: ${note}`,
      })),
    ),
};

/** Historical pathway benchmark plus one extra sentence. Production selection is deterministic. */
function withNote(request, note) {
  const marker = " Competency evidence:";
  if (request.input.split(marker).length !== 2) throw new Error("The pathway request changed; review this test");
  return { ...request, input: request.input.replace(marker, ` ${note}${marker}`) };
}

async function planFor(stage) {
  const plan = [];
  for (const item of stages[stage]()) {
    const { pathwayRequest } = await runJourney(item.person);
    const request = withNote(pathwayRequest, item.note);
    for (let run = 1; run <= RUNS; run++) plan.push({ ...item, run, request });
  }
  // Fixed mixed order, so a change in the service over time does not fall on one age group.
  return plan
    .map((item, index) => ({ item, place: (index * 7919) % plan.length }))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);
}

const readRecords = (file) =>
  fs.existsSync(file)
    ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line))
    : [];

/** Runs what is missing. Every call counts, including failures; nothing is repeated or replaced. */
async function runStage({ stage, maxCalls, file, generate = ai.generateStructured, log = () => {} }) {
  const plan = await planFor(stage);
  const records = readRecords(file);
  const name = ({ base, group, run }) => `${base}|${group}|${run}`;
  const done = new Set(records.map(name));
  for (const item of plan) {
    if (done.has(name(item))) continue;
    if (records.length >= maxCalls) break;
    const record = { stage, base: item.base, group: item.group, run: item.run };
    try {
      record.output = await generate(item.request);
    } catch (error) {
      record.error = String(error.message).slice(0, 200);
    }
    records.push(record);
    fs.appendFileSync(file, `${JSON.stringify(record)}\n`);
    log(`${records.length}/${plan.length} ${name(item)} ${record.error || "ok"}`);
  }
  return { records, planned: plan.length };
}

async function main() {
  const option = (name) =>
    (process.argv.find((item) => item.startsWith(`--${name}=`)) || "").split("=").slice(1).join("=");
  const stage = option("stage");
  if (!stages[stage]) throw new Error("Choose --stage=age or --stage=cues");
  if (process.argv.includes("--dry-run")) {
    const plan = await planFor(stage);
    const characters = plan.reduce(
      (sum, { request }) => sum + request.instructions.length + request.input.length,
      0,
    );
    console.log(`${plan.length} calls planned, about ${Math.round(characters / 4)} input tokens in total`);
    console.log(`Output limit: ${plan.length} × 2200 tokens. Nothing was sent.`);
    return;
  }
  const maxCalls = Number(option("max-calls"));
  if (!Number.isInteger(maxCalls) || maxCalls < 1 || !option("approved-by"))
    throw new Error("Real runs need --max-calls=<approved number> and --approved-by=<role>");
  // Stop before the first call: a missing key would otherwise be recorded as failed AI runs.
  if (!process.env.LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is missing in server/.env");
  await import("@lovable.dev/ai-gateway");
  const file = path.join(__dirname, `ai-${stage}.jsonl`);
  const { records, planned } = await runStage({ stage, maxCalls, file, log: console.log });
  console.log(analyse(records, { expected: planned }));
  if (stage === "cues")
    for (const cue of ["retired", "30-years"])
      console.log(
        cue,
        analyse(records.filter((item) => ["neutral", cue].includes(item.group)), { expected: 72 }),
      );
  console.log("Next: npm run fairness writes these results to RESULTS.md");
}

module.exports = { planFor, runStage, readRecords, stages };
if (require.main === module)
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
