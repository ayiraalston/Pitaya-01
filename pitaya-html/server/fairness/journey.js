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
    // Historical AI benchmark only. Production selection never calls the model.
    const pathwayRequest = benchmarkRequest(supabase.tables.questionnaire_responses[0].answers,
      supabase.tables.user_competencies.map(({ competency_id, status, evidence_count, correct_count }) =>
        ({ competency_id, status, evidence_count, correct_count })));
    if (path.lessonIds.length) await app.getOrCreateLesson({ blueprintId: path.lessonIds[0] }, account);

    return {
      storedAge: supabase.tables.profiles[0].age_range,
      result: {
        pathway: view.pathway,
        questions: asked,
        strengths: view.strengths,
        focus: view.focus,
        lessons: path.lessonIds,
        recommendations: path.recommendations,
        title: path.title,
        summary: path.summary,
        // The app has no ranking rule: every person sees the example jobs in the catalog's order.
        jobs: content.currentJobs().map((job) => job.id),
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

// The only answers the AI sees: goal, timing, experience, interests, tools, topics, devices,
// daily time, learning style and digital familiarity. Employment situation, internet access,
// work conditions, location and accessibility needs stay on the server.
const AI_QUESTIONS = ["q1", "q3", "q4", "q5", "q6", "q7", "q8", "q10", "q11", "familiarity"];
const answersForAi = (answers) =>
  Object.fromEntries(AI_QUESTIONS.filter((id) => answers[id]).map((id) => [id, answers[id]]));

function benchmarkRequest(answers, competencies) {
  const allowed = content.lessonBlueprints.map(item => item.id);
  const text = { type: "string" };
  return {
      instructions: ai.educatorInstructions,
      input: `Create a personalized learning pathway in Brazilian Portuguese and English. Choose only from these approved lesson IDs: ${allowed.join(", ")}. The pathway types are career_specific, general_readiness, or rapid_upskilling. Select 3 to 4 lessons. Do not repeat demonstrated skills unless needed as a prerequisite. Learner questionnaire: ${JSON.stringify(answersForAi(answers))}. Competency evidence: ${JSON.stringify(competencies)}. Return pathwayType, lessonIds, Portuguese title and summary, plus faithful English titleEn and summaryEn translations.`,
      schema: {
        type: "object",
        properties: {
          pathwayType: {
            type: "string",
            enum: ["career_specific", "general_readiness", "rapid_upskilling"],
          },
          title: text,
          titleEn: text,
          summary: text,
          summaryEn: text,
          lessonIds: {
            type: "array",
            items: { type: "string", enum: allowed },
            minItems: 3,
            maxItems: 4,
          },
        },
        required: ["pathwayType", "title", "titleEn", "summary", "summaryEn", "lessonIds"],
        additionalProperties: false,
      },
    };
}
