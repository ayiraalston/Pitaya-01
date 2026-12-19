// Functions the pages call with Pitaya.api("name", data).
// Account functions receive { supabase, userId, admin }:
//   supabase  acts as the signed-in learner, so the database row-level policies apply;
//   admin()   has full access and is used only after authentication or for an exact identifier.
"use strict";
const { randomUUID } = require("node:crypto");
const content = require("./content.js");
const check = require("./check.js");
const ai = require("./ai.js");
const grading = require("./grading.js");
const diagnostic = require("./diagnostic.js");
const engine = require("./engine.js");

const ASSESSMENTS = ["EML-03", "XLS-03"];
const now = () => new Date().toISOString();
const lowerFirst = (text, locale) => text.charAt(0).toLocaleLowerCase(locale) + text.slice(1);

/** Returns the data of a database answer or throws its error. */
async function must(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// ---------- Profile ----------

async function ensureProfile(input, { supabase, userId }) {
  const profile = {
    user_id: userId,
    preferred_name: check.text(input.preferredName, "preferredName", { min: 2, max: 80 }),
    age_range: input.ageRange ? check.text(input.ageRange, "ageRange", { max: 30 }) : null,
    language: check.text(input.language || "pt-BR", "language", { max: 10 }),
    privacy_accepted_at: check.text(input.privacyAcceptedAt, "privacyAcceptedAt", { min: 20, max: 40 }),
  };
  const existing = await must(
    supabase.from("profiles").select("user_id").eq("user_id", userId).maybeSingle(),
  );
  if (!existing) await must(supabase.from("profiles").insert(profile));
  return { success: true };
}

async function getBootstrap(input, { supabase, userId }) {
  const mine = (table, columns) => supabase.from(table).select(columns).eq("user_id", userId);
  const newest = { ascending: false };
  const [profile, questionnaire, competencies, path, progress, credentials, savedJobs] =
    await Promise.all(
      [
        mine("profiles", "*").maybeSingle(),
        mine("questionnaire_responses", "answers").maybeSingle(),
        mine("user_competencies", "competency_id,status,evidence_count,correct_count"),
        mine("learning_paths", "*").order("created_at", newest).limit(1).maybeSingle(),
        mine("lesson_progress", "lesson_id,status,current_step,score,lessons(competency_id)"),
        mine(
          "credentials",
          "id,competency_id,credential_identifier,score,issued_at,verification_status",
        ).order("issued_at", newest),
        mine("saved_jobs", "job_data").order("created_at", newest),
      ].map(must),
    );
  return {
    profile: profile && {
      userId: profile.user_id,
      preferredName: profile.preferred_name,
      ageRange: profile.age_range,
      language: profile.language,
      accessibility: profile.accessibility || {},
      lowBandwidth: profile.low_bandwidth,
      onboardingStep: profile.onboarding_step,
    },
    questionnaire: check.storedAnswers(questionnaire && questionnaire.answers),
    competencies: competencies.map((item) => ({
      competencyId: item.competency_id,
      status: item.status,
      evidenceCount: item.evidence_count,
      correctCount: item.correct_count,
    })),
    learningPath: path && pathView(path),
    progress: progress.map((item) => ({
      lessonId: item.lesson_id,
      competencyId: item.lessons ? item.lessons.competency_id : "",
      status: item.status,
      currentStep: item.current_step,
      score: item.score,
    })),
    credentials: credentials.map((item) => ({
      id: item.id,
      competencyId: item.competency_id,
      credentialIdentifier: item.credential_identifier,
      score: item.score,
      issuedAt: item.issued_at,
      verificationStatus: item.verification_status,
    })),
    savedJobs: savedJobs.map((item) => item.job_data),
  };
}

async function saveQuestionnaire(input, { supabase, userId }) {
  const answers = check.answers(input.answers);
  const completed = check.oneOf(input.completed, "completed", [true, false]);
  await must(
    supabase.from("questionnaire_responses").upsert({
      user_id: userId,
      answers,
      completed_at: completed ? now() : null,
      updated_at: now(),
    }),
  );
  await must(
    supabase
      .from("profiles")
      .update({ onboarding_step: completed ? "diagnostic" : "questionnaire", updated_at: now() })
      .eq("user_id", userId),
  );
  return { success: true };
}

/** Optional profile answers. Other answers and the onboarding step stay as they are. */
async function saveProfileAnswers(input, { supabase, userId }) {
  const sent = check.answers(input.answers);
  const optional = content.profileQuestions.map((question) => question.id);
  const answers = await readAnswers(supabase, userId);
  for (const id of optional) if (sent[id]) answers[id] = sent[id];
  await must(
    supabase
      .from("questionnaire_responses")
      .upsert({ user_id: userId, answers, updated_at: now() }),
  );
  return { success: true };
}

async function updateAccessibility(input, { supabase, userId }) {
  const update = {
    accessibility: check.record(
      input.accessibility,
      "accessibility",
      (value) => value === null || ["string", "number", "boolean"].includes(typeof value),
    ),
    low_bandwidth: check.oneOf(input.lowBandwidth, "lowBandwidth", [true, false]),
    updated_at: now(),
  };
  if (input.preferredName !== undefined)
    update.preferred_name = check.text(input.preferredName, "preferredName", { min: 2, max: 80 });
  if (input.ageRange !== undefined)
    update.age_range =
      input.ageRange === null ? null : check.text(input.ageRange, "ageRange", { max: 30 });
  if (input.language !== undefined)
    update.language = check.text(input.language, "language", { max: 10 });
  await must(supabase.from("profiles").update(update).eq("user_id", userId));
  return { success: true };
}

async function submitFeedback(input, { supabase, userId }) {
  await must(
    supabase.from("user_feedback").insert({
      user_id: userId,
      page_context: check.text(input.pageContext, "pageContext", { max: 120 }),
      message: check.text(input.message, "message", { min: 3, max: 1500 }),
    }),
  );
  return { success: true };
}

async function deleteOwnAccount(input, { userId, admin }) {
  await must(admin().auth.admin.deleteUser(userId));
  return { success: true };
}

// ---------- Jobs ----------

async function saveJob(input, { supabase, userId }) {
  const job = content.demoJobs.find((item) => item.id === input.jobId);
  if (!job) throw check.invalid("jobId");
  await must(
    supabase
      .from("saved_jobs")
      .upsert({ user_id: userId, job_id: job.id, job_data: job }, { onConflict: "user_id,job_id" }),
  );
  return { success: true };
}

async function removeSavedJob(input, { supabase, userId }) {
  const jobId = check.text(input.jobId, "jobId", { max: 100 });
  await must(supabase.from("saved_jobs").delete().eq("user_id", userId).eq("job_id", jobId));
  return { success: true };
}

// ---------- Diagnostic ----------

function readResponses(supabase, userId, attemptId) {
  return must(supabase.from("diagnostic_responses")
    .select("question_id,is_correct,selected_option")
    .eq("user_id", userId).eq("attempt_id", attemptId));
}

async function diagnosticView(attempt, supabase, userId) {
  const [answers, responses] = await Promise.all([
    readAnswers(supabase, userId), readResponses(supabase, userId, attempt.id),
  ]);
  const tools = content.onboardingQuestions.find(q => q.id === "q6").options;
  const reported = tools.filter(tool => !["none", "unsure"].includes(tool.id)
    && answers.q6?.includes(tool.id)).map(tool => tool.label);
  const areas = {
    documents: { pt: "Documentos", en: "Documents" },
    spreadsheets: { pt: "Planilhas", en: "Spreadsheets" },
    meetings: { pt: "Reuniões", en: "Meetings" },
    files: { pt: "Arquivos", en: "Files" },
  };
  for (const [area, label] of Object.entries(areas))
    if (answers.familiarity?.some(value => value === area + ":some" || value === area + ":confident"))
      reported.push(label);
  const questionId = attempt.question_ids[attempt.current_index];
  const current = diagnostic.questions.find(q => q.id === questionId);
  const question = current && { ...current };
  if (question) delete question.explanation;
  return {
    attemptId: attempt.id,
    pathway: attempt.pathway,
    status: attempt.status,
    currentIndex: attempt.current_index,
    total: attempt.question_ids.length,
    question: attempt.status === "completed" ? null : question || null,
    reported,
    ...diagnostic.summarize(attempt, responses),
  };
}

async function readAnswers(supabase, userId) {
  const row = await must(
    supabase.from("questionnaire_responses").select("answers").eq("user_id", userId).maybeSingle(),
  );
  return check.storedAnswers(row && row.answers);
}

async function getOrStartDiagnostic(input, { supabase, userId, diagnosticRandom }) {
  const latest = await must(
    supabase
      .from("diagnostic_attempts")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
  if (latest) return diagnosticView(latest, supabase, userId);
  const answers = await readAnswers(supabase, userId);
  const pathway = engine.inferPathway(answers);
  const familiar =
    engine.hasUsedTools(answers) ||
    (answers.familiarity || []).some((item) => item.endsWith(":confident"));
  const attempt = await must(
    supabase
      .from("diagnostic_attempts")
      .insert({
        user_id: userId,
        pathway,
        question_ids: engine.buildDiagnosticQueue(pathway, familiar, diagnosticRandom),
      })
      .select("*")
      .single(),
  );
  return diagnosticView(attempt, supabase, userId);
}

async function submitDiagnosticResponse(input, { supabase, userId }) {
  const attempt = await must(
    supabase
      .from("diagnostic_attempts")
      .select("*")
      .eq("id", check.uuid(input.attemptId, "attemptId"))
      .eq("user_id", userId)
      .single(),
  );
  const active = attempt.question_ids[attempt.current_index];
  if (attempt.status !== "in_progress" || active !== input.questionId)
    throw Object.assign(
      new Error("Esta pergunta não está ativa. Atualize a página para continuar."),
      { status: 409 },
    );
  const question = diagnostic.questions.find(q => q.id === active);
  const option = question && question.options.find((item) => item.id === input.selectedOption);
  if (!option) throw check.invalid("selectedOption");

  const responses = await readResponses(supabase, userId, attempt.id);
  // Resume a partially saved submission without replacing its first answer.
  let response = responses.find(row => row.question_id === active);
  if (!response) {
    const correct = grading.isCorrectAnswer(active, option.id);
    response = {
      attempt_id: attempt.id, user_id: userId, question_id: active,
      competency_id: question.competencyId, selected_option: option.id, is_correct: correct,
      knowledge_state: option.label.pt === "Ainda não sei" ? "learning_opportunity"
        : correct ? "correct" : "practice",
    };
    await must(supabase.from("diagnostic_responses").insert(response));
    responses.push(response);
  }

  const nextIndex = attempt.current_index + 1;
  const completed = nextIndex >= attempt.question_ids.length;
  const { strengths, focus, evidence } = diagnostic.summarize({
    ...attempt, current_index: nextIndex, status: completed ? "completed" : "in_progress",
  }, responses);
  const { answered, correct } = evidence[question.competencyId];
  const values = {
    status: engine.knowledgeState(answered, correct),
    evidence_count: answered, correct_count: correct, source: "diagnostic", updated_at: now(),
  };
  // Create missing rows without replacing credentials, including concurrent awards.
  await must(supabase.from("user_competencies").upsert({
    user_id: userId, competency_id: question.competencyId, ...values,
  }, { onConflict: "user_id,competency_id", ignoreDuplicates: true }));
  await must(supabase.from("user_competencies").update(values)
    .eq("user_id", userId).eq("competency_id", question.competencyId)
    .neq("status", "credential_earned"));

  const updated = await must(
    supabase
      .from("diagnostic_attempts")
      .update({
        question_ids: engine.adaptDiagnosticQueue(
          attempt.question_ids,
          attempt.current_index,
          response.is_correct,
          diagnostic.questions,
        ),
        current_index: nextIndex,
        status: completed ? "completed" : "in_progress",
        strengths,
        focus,
        completed_at: completed ? now() : null,
      })
      .eq("id", attempt.id)
      .eq("user_id", userId)
      .eq("current_index", attempt.current_index)
      .select("*")
      .single(),
  );
  return diagnosticView(updated, supabase, userId);
}

// ---------- Pathway ----------

const fallbackPaths = {
  finance: ["lesson-xls-sum", "lesson-xls-filter", "lesson-job-upload"],
  administrative: ["lesson-eml-forward", "lesson-xls-sum", "lesson-doc-pdf", "lesson-job-upload"],
  retail: ["lesson-wpp-replies", "lesson-eml-forward", "lesson-xls-sum", "lesson-job-upload"],
  service: ["lesson-eml-forward", "lesson-wpp-replies", "lesson-doc-pdf", "lesson-job-upload"],
  general: ["lesson-eml-forward", "lesson-xls-sum", "lesson-doc-pdf", "lesson-job-upload"],
};
const SUMMARY_EN =
  "A short sequence that builds on your experience and develops the digital competencies most relevant to your goals.";
const titleEn = (pathway) =>
  pathway === "finance" ? "Your pathway back to finance" : "Your pathway to new opportunities";

function pathView(path) {
  return {
    id: path.id,
    pathwayType: path.pathway_type,
    title: path.title,
    titleEn: path.title_en || titleEn(path.pathway_type),
    summary: path.summary,
    summaryEn: path.summary_en || SUMMARY_EN,
    lessonIds: path.lesson_ids,
    aiGenerated: path.ai_generated,
  };
}

// The only answers the AI sees: goal, timing, experience, interests, tools, topics, devices,
// daily time, learning style and digital familiarity. Employment situation, internet access,
// work conditions, location and accessibility needs stay on the server.
const AI_QUESTIONS = ["q1", "q3", "q4", "q5", "q6", "q7", "q8", "q10", "q11", "familiarity"];
const answersForAi = (answers) =>
  Object.fromEntries(AI_QUESTIONS.filter((id) => answers[id]).map((id) => [id, answers[id]]));

async function generateLearningPath(input, { supabase, userId }) {
  const [answers, competencies] = await Promise.all([
    readAnswers(supabase, userId),
    must(
      supabase
        .from("user_competencies")
        .select("competency_id,status,evidence_count,correct_count")
        .eq("user_id", userId),
    ),
  ]);
  const pathway = engine.inferPathway(answers);
  const allowed = content.lessonBlueprints.map((item) => item.id);
  let result = {
    pathwayType: pathway,
    title:
      pathway === "finance"
        ? "Sua trilha para retomar as finanças"
        : "Sua trilha para novas oportunidades",
    titleEn: titleEn(pathway),
    summary:
      "Uma sequência curta que aproveita sua experiência e desenvolve as competências digitais mais relevantes para seus objetivos.",
    summaryEn: SUMMARY_EN,
    lessonIds: engine.recommendLessons(fallbackPaths[pathway], answers),
  };
  let aiGenerated = false;
  try {
    // Set this if the age-fairness check finds an effect: see fairness/RESULTS.md.
    if (process.env.AI_PATHWAYS === "off") throw new Error("AI pathways are turned off");
    const text = { type: "string" };
    result = await ai.generateStructured({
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
    });
    aiGenerated = true;
  } catch (error) {
    console.error("Reviewed pathway used instead of AI:", error.message);
  }
  const path = await must(
    supabase
      .from("learning_paths")
      .insert({
        user_id: userId,
        pathway_type: result.pathwayType,
        title: result.title,
        title_en: result.titleEn,
        summary: result.summary,
        summary_en: result.summaryEn,
        lesson_ids: result.lessonIds,
        ai_generated: aiGenerated,
      })
      .select("*")
      .single(),
  );
  await must(
    supabase
      .from("profiles")
      .update({ onboarding_step: "learning", updated_at: now() })
      .eq("user_id", userId),
  );
  return pathView(path);
}

// ---------- Lessons ----------

const explanationPt = (objective) =>
  `Nesta lição, você vai ${lowerFirst(objective, "pt-BR")} Observe o exemplo e pratique sem pressa.`;
const explanationEn = (objective) =>
  `In this lesson, you will ${lowerFirst(objective, "en-US")} Observe the example and practise at your own pace.`;
const relevanceEn = (category) =>
  `This competency supports real ${category.toLocaleLowerCase("en-US")} tasks and helps you communicate your experience in digital workplaces.`;
const stepsPt = [
  "Observe os nomes dos controles e leia a situação apresentada.",
  "Compare cada opção com o objetivo da tarefa.",
  "Escolha uma resposta e leia a explicação antes de continuar.",
];
const stepsEn = [
  "Observe the control names and read the situation.",
  "Compare each option with the task objective.",
  "Choose an answer and read the explanation before continuing.",
];

/** The lesson sent to the browser. Older records may have no English text, so it is completed here. */
function lessonView(lesson, currentStep) {
  const saved = lesson.content;
  const blueprint = content.getBlueprint(lesson.competency_id);
  const competency = content.getCompetency(lesson.competency_id);
  const objectiveEn = competency ? competency.objective.en : saved.objective;
  const category = competency ? competency.category.en : "digital workplace skills";
  return {
    id: lesson.id,
    competencyId: lesson.competency_id,
    title: { pt: saved.title, en: saved.titleEn || (blueprint ? blueprint.title.en : saved.title) },
    objective: { pt: saved.objective, en: saved.objectiveEn || objectiveEn },
    relevance: { pt: saved.relevance, en: saved.relevanceEn || relevanceEn(category) },
    explanation: { pt: saved.explanation, en: saved.explanationEn || explanationEn(objectiveEn) },
    demonstrationSteps: saved.demonstrationSteps.map((pt, index) => ({
      pt,
      en: (saved.demonstrationStepsEn || [])[index] || stepsEn[index] || stepsEn[0],
    })),
    questions: content.questionsForCompetency(lesson.competency_id),
    aiGenerated: lesson.ai_generated,
    curriculumVersion: lesson.curriculum_version,
    currentStep,
  };
}

async function getOrCreateLesson(input, { supabase, userId }) {
  const blueprint = content.getBlueprint(input.blueprintId);
  const competency = blueprint && content.getCompetency(blueprint.competencyId);
  if (!competency)
    throw Object.assign(new Error("Lição não encontrada no catálogo aprovado"), { status: 404 });

  const existing = await must(
    supabase
      .from("lessons")
      .select("*")
      .eq("user_id", userId)
      .eq("competency_id", competency.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
  if (existing) {
    const progress = await must(
      supabase
        .from("lesson_progress")
        .select("current_step")
        .eq("user_id", userId)
        .eq("lesson_id", existing.id)
        .maybeSingle(),
    );
    return lessonView(existing, progress ? progress.current_step : 0);
  }

  const answers = await readAnswers(supabase, userId);
  const questions = content.questionsForCompetency(competency.id);
  if (questions.length < 2) throw new Error("Not enough reviewed questions for this lesson");
  const { objective, category } = competency;
  let generated = {
    title: blueprint.title.pt,
    titleEn: blueprint.title.en,
    relevance: `Esta competência apoia tarefas reais de ${category.pt.toLocaleLowerCase("pt-BR")} e ajuda você a comunicar sua experiência em ambientes digitais.`,
    relevanceEn: relevanceEn(category.en),
    explanation: explanationPt(objective.pt),
    explanationEn: explanationEn(objective.en),
    demonstrationSteps: stepsPt,
    demonstrationStepsEn: stepsEn,
  };
  let aiGenerated = false;
  try {
    const preferences = { time: answers.q10, style: answers.q11, goals: answers.q7 };
    const text = { type: "string" };
    const steps = { type: "array", items: text, minItems: 2, maxItems: 4 };
    const properties = {
      title: text,
      titleEn: text,
      objective: text,
      objectiveEn: text,
      relevance: text,
      relevanceEn: text,
      explanation: text,
      explanationEn: text,
      demonstrationSteps: steps,
      demonstrationStepsEn: steps,
    };
    generated = await ai.generateStructured({
      instructions: ai.educatorInstructions,
      input: `Create the explanatory part of one lesson in Brazilian Portuguese with faithful English translations. Approved competency: ${JSON.stringify(competency)}. Reviewed lesson titles: ${blueprint.title.pt} / ${blueprint.title.en}. Approved objectives: ${objective.pt} / ${objective.en}. Official reference: ${competency.sourceLabel} ${competency.sourceUrl}. Learning preferences: ${JSON.stringify(preferences)}. Do not create question answers or controls. Return title, objective, relevance, explanation and 2-4 demonstrationSteps in Portuguese, plus matching titleEn, objectiveEn, relevanceEn, explanationEn and demonstrationStepsEn in English.`,
      schema: {
        type: "object",
        properties,
        required: Object.keys(properties),
        additionalProperties: false,
      },
    });
    aiGenerated = true;
  } catch (error) {
    console.error("Reviewed lesson used instead of AI:", error.message);
  }
  const lesson = await must(
    supabase
      .from("lessons")
      .insert({
        user_id: userId,
        competency_id: competency.id,
        title: generated.title,
        // The reviewed objective always wins over the generated one.
        content: {
          ...generated,
          objective: objective.pt,
          objectiveEn: objective.en,
          questionIds: questions.map((question) => question.id),
        },
        ai_generated: aiGenerated,
        curriculum_version: competency.curriculumVersion,
      })
      .select("*")
      .single(),
  );
  await must(
    supabase.from("lesson_progress").upsert({
      user_id: userId,
      lesson_id: lesson.id,
      status: "in_progress",
      current_step: 0,
      updated_at: now(),
    }),
  );
  return lessonView(lesson, 0);
}

async function gradePractice(input) {
  const question = [...content.diagnosticQuestions, ...content.workplaceQuestions].find(
    (item) => item.id === input.questionId,
  );
  if (!question || !question.options.some((item) => item.id === input.selectedOption))
    throw check.invalid("selectedOption");
  const { workValue } = input;
  if (workValue !== undefined && !(Number.isFinite(workValue) && workValue >= 0))
    throw check.invalid("workValue");
  return {
    correct: grading.gradeWorkplacePractice(question.id, input.selectedOption, workValue),
    explanation: question.explanation,
  };
}

async function saveLessonProgress(input, { supabase, userId }) {
  const progress = {
    user_id: userId,
    lesson_id: check.uuid(input.lessonId, "lessonId"),
    current_step: check.integer(input.currentStep, "currentStep", 0, 20),
    status: check.oneOf(input.status, "status", ["in_progress", "completed"]),
    updated_at: now(),
  };
  if (input.score !== undefined) progress.score = check.integer(input.score, "score", 0, 100);
  await must(
    supabase.from("lesson_progress").upsert(progress, { onConflict: "user_id,lesson_id" }),
  );
  return { success: true };
}

// ---------- Assessment and credentials ----------

async function getAssessment(input) {
  const competencyId = check.oneOf(input.competencyId, "competencyId", ASSESSMENTS);
  return { competencyId, questions: grading.assessmentQuestions(competencyId), passingScore: 80 };
}

async function submitAssessment(input, { supabase, userId, admin }) {
  const competencyId = check.oneOf(input.competencyId, "competencyId", ASSESSMENTS);
  const answers = check.record(input.answers, "answers", (value) => typeof value === "string");
  const { questions, result } = grading.gradeAssessment(competencyId, answers);
  if (
    Object.keys(answers).length !== questions.length ||
    !questions.every((question) => question.id in answers)
  )
    throw Object.assign(new Error("Responda todas as perguntas antes de enviar"), { status: 400 });

  await must(
    supabase.from("assessment_results").insert({
      user_id: userId,
      competency_id: competencyId,
      score: result.score,
      passed: result.passed,
      answers,
    }),
  );
  if (!result.passed) return result;

  const credentials = () => admin().from("credentials");
  let credential = await must(
    credentials()
      .select("id")
      .eq("user_id", userId)
      .eq("competency_id", competencyId)
      .limit(1)
      .maybeSingle(),
  );
  if (!credential)
    credential = await must(
      credentials()
        .insert({
          user_id: userId,
          competency_id: competencyId,
          credential_identifier: `PITAYA-${competencyId}-${randomUUID()}`,
          score: result.score,
        })
        .select("id")
        .single(),
    );
  await must(
    supabase.from("user_competencies").upsert(
      {
        user_id: userId,
        competency_id: competencyId,
        status: "credential_earned",
        source: "independent_assessment",
        updated_at: now(),
      },
      { onConflict: "user_id,competency_id" },
    ),
  );
  return { ...result, credentialId: credential.id };
}

/** Public: shows the credential but never who owns it. */
async function verifyCredential(input, { admin }) {
  const identifier = check.text(input.identifier, "identifier", { max: 160 });
  if (identifier.length < 12) return null;
  const credential = await must(
    admin()
      .from("credentials")
      .select("competency_id,credential_identifier,score,verification_status,issued_at")
      .eq("credential_identifier", identifier)
      .maybeSingle(),
  );
  if (!credential) return null;
  const competency = content.getCompetency(credential.competency_id);
  return {
    credentialIdentifier: credential.credential_identifier,
    competencyName: competency
      ? competency.name
      : { pt: credential.competency_id, en: credential.competency_id },
    score: credential.score,
    verificationStatus: credential.verification_status,
    issuedAt: credential.issued_at,
  };
}

// ---------- Companion ----------

function companionInput(input) {
  return {
    message: check.text(input.message, "message", { min: 1, max: 1000 }),
    pageContext: check.text(input.pageContext, "pageContext", { max: 120 }),
    language: check.oneOf(input.language, "language", ["pt", "en"]),
  };
}
const askCompanion = async (input) => ai.generateCompanionGuidance(companionInput(input), false);
const askDemoCompanion = async (input) => ai.generateCompanionGuidance(companionInput(input), true);

module.exports = {
  publicFunctions: { verifyCredential, askDemoCompanion },
  accountFunctions: {
    ensureProfile,
    getBootstrap,
    saveQuestionnaire,
    saveProfileAnswers,
    updateAccessibility,
    submitFeedback,
    deleteOwnAccount,
    saveJob,
    removeSavedJob,
    getOrStartDiagnostic,
    submitDiagnosticResponse,
    generateLearningPath,
    getOrCreateLesson,
    gradePractice,
    saveLessonProgress,
    getAssessment,
    submitAssessment,
    askCompanion,
  },
};
