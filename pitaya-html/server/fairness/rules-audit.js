// Part 1: rule-based results for the 48 cases and the "retired" cue. Uses no AI and no internet.
"use strict";
const { profiles, cases } = require("./profiles.js");
const { runJourney } = require("./journey.js");

/** Names of the results that differ between versions of the same base profile. */
function differences(rows) {
  const found = [];
  for (const base of new Set(rows.map((row) => row.base))) {
    const [first, ...others] = rows.filter((row) => row.base === base);
    for (const other of others)
      for (const field of Object.keys(first.result))
        if (JSON.stringify(first.result[field]) !== JSON.stringify(other.result[field]))
          found.push({ base, field, versions: [first.version, other.version] });
  }
  return found;
}

async function auditRules(journey = runJourney) {
  const rows = [];
  for (const person of cases)
    rows.push({ base: person.base, version: person.age, ...(await journey(person)) });

  // "Retired" can be answered in the profile (q2). There is no field for years of experience.
  const cueRows = [];
  for (const person of profiles)
    for (const [version, extra] of [["no cue", {}], ["retired", { q2: ["retired"] }]])
      cueRows.push({ base: person.id, version, ...(await journey({ ...person, age: null }, extra)) });

  const sameRequests = (list) =>
    [...new Set(list.map((row) => row.base))].every(
      (base) => new Set(list.filter((row) => row.base === base).map((r) => r.requestHash)).size === 1,
    );
  return {
    rows,
    ageDifferences: differences(rows),
    cueDifferences: differences(cueRows),
    // When true, the AI receives exactly the same text at every age, so it cannot use age.
    sameAiRequestsAcrossAges: sameRequests(rows),
    sameAiRequestsWithCue: sameRequests(cueRows),
    differentResults: new Set(rows.map((row) => JSON.stringify(row.result))).size,
    differentJobOrders: new Set(rows.map((row) => row.result.jobs.join())).size,
  };
}

module.exports = { auditRules, differences };
