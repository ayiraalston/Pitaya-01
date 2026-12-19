// Takes a synthetic person through the app's own server functions, from sign-up to pathway.
"use strict";
const { createHash } = require("node:crypto");
const ai = require("../ai.js");
const content = require("../content.js");
const grading = require("../grading.js");
const { accountFunctions: app } = require("../api.js");
const memoryDatabase = require("./memory-database.js");

/**
 * Returns what the person gets, and the exact requests the app would send to the AI.
 * No AI is called: each request is recorded and stopped, so the reviewed rules answer.
 * `extraAnswers`: optional profile answers, such as { q2: ["retired"] }.
 */
async function runJourney(person, extraAnswers = {}) {
  const supabase = memoryDatabase();
  // Hold question sampling constant across matched profiles.
  const account = { supabase, diagnosticRandom: () => 0.42, userId: "synthetic-person" };
  const requests = [];
  const original = { generate: ai.generateStructured, error: console.error };
  ai.generateStructured = async (request) => {
    requests.push(request);
    throw new Error("recorded, not sent");
  };
  console.error = () => {};
  try {
    await app.ensureProfile(
      {
        preferredName: "Synthetic Person",
        ageRange: person.age,
        privacyAcceptedAt: "2026-01-01T00:00:00.000Z",
      },
      account,
    );
    // Age is also placed among the answers on purpose: the server must drop it.
    const smuggled = person.age ? { age: [person.age], ageRange: [person.age] } : {};
    const answers = { ...person.answers, ...extraAnswers, ...smuggled };
    await app.saveQuestionnaire({ answers, completed: true }, account);

    let view = await app.getOrStartDiagnostic({}, account);
    const asked = [];
    while (view.question) {
      const { id, difficulty, options } = view.question;
      const right = options.find((option) => grading.isCorrectAnswer(id, option.id));
      const unsure = options.find((option) => option.label.pt === "Ainda não sei");
      asked.push(id);
      view = await app.submitDiagnosticResponse(
        {
          attemptId: view.attemptId,
          questionId: id,
          selectedOption: (difficulty <= person.correctUpTo ? right : unsure).id,
        },
        account,
      );
    }
    const path = await app.generateLearningPath({}, account);
    const pathwayRequest = requests[0];
    await app.getOrCreateLesson({ blueprintId: path.lessonIds[0] }, account);

    return {
      storedAge: supabase.tables.profiles[0].age_range,
      result: {
        pathway: view.pathway,
        questions: asked,
        strengths: view.strengths,
        focus: view.focus,
        lessons: path.lessonIds,
        title: path.title,
        summary: path.summary,
        // The app has no ranking rule: every person sees the example jobs in the catalog's order.
        jobs: content.demoJobs.map((job) => job.id),
      },
      pathwayRequest,
      requestHash: createHash("sha256").update(JSON.stringify(requests)).digest("hex"),
      requestCount: requests.length,
    };
  } finally {
    ai.generateStructured = original.generate;
    console.error = original.error;
  }
}

module.exports = { runJourney };
