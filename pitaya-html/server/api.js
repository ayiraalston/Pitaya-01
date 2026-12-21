// Functions the pages call with Pitaya.api("name", data).
// Account functions receive { supabase, userId, admin }:
//   supabase  acts as the signed-in learner, so the database row-level policies apply;
//   admin()   has full access and is used only after authentication or for an exact identifier.
"use strict";
const { randomUUID } = require("node:crypto");
const content = require("./content.js");
const check = require("./check.js");
const ai = require("./ai.js");
const aiCache = require("./ai-cache.js");
const aiMetering = require("./ai-metering.js");
const aiPrivacy = require("./ai-privacy.js");
const aiPathway = require("./ai-pathway.js");
const grading = require("./grading.js");
const diagnostic = require("./diagnostic.js");
const { buildPath } = require("./pathway.js");
const engine = require("./engine.js");

const ASSESSMENTS = ["EML-03", "XLS-03"];
const now = () => new Date().toISOString();
const catalog = require("./lesson-catalog.js");
const { practiceHint } = require("./practice-hint.js");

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
    learningPath: path && { id: path.id, ...planView(check.storedAnswers(questionnaire?.answers), competencies) },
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

/** Adds a skill found in a job ad to the learner's plan, or removes it. */
async function setSkillToLearn(input, { supabase, userId }) {
  const skillId = check.oneOf(input.skillId, "skillId", content.competencies.map((skill) => skill.id));
  const wanted = check.oneOf(input.wanted, "wanted", [true, false]);
  const answers = await readAnswers(supabase, userId);
  const others = (answers.toLearn || []).filter((id) => id !== skillId);
  answers.toLearn = wanted ? [...others, skillId] : others;
  await must(
    supabase
      .from("questionnaire_responses")
      .upsert({ user_id: userId, answers, updated_at: now() }),
  );
  return { toLearn: answers.toLearn };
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
  const job = content.currentJobs().find((item) => item.id === input.jobId);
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

// Recompute on bootstrap so a newly earned credential immediately retires its lesson.
function planView(answers, rows) {
  const plan = buildPath(answers, rows);
  const count = plan.lessonIds.length;
  return {
    ...plan, aiGenerated: false,
    title: "Sua trilha personalizada", titleEn: "Your personalized pathway",
    summary: count ? "Pratique as competências da sua área, começando pelas lacunas de base."
      : "Não há outras lições revisadas para suas necessidades atuais.",
    summaryEn: count ? "Practice skills for your field, starting with foundational gaps."
      : "There are no additional reviewed lessons for your current needs.",
  };
}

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
  const result = planView(answers, competencies);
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
        ai_generated: result.aiGenerated,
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
  return { id: path.id, ...result };
}

// ---------- Lessons ----------

// Only a presentation choice crosses the AI boundary. All copy comes from the catalog.
async function chooseFocus(blueprint, answers, steps) {
  const choices = steps.map((_, i) => String(i + 1));
  try {
    const result = await ai.generateStructured({
      instructions: "Choose one approved step to highlight. Return only the supplied lesson ID and a step number.",
      input: JSON.stringify({
        approvedLessonIds: content.lessonBlueprints.map(item => item.id),
        lessonId: blueprint.id, steps, time: answers.q10, style: answers.q11, goals: answers.q7,
      }),
      schema: {
        type: "object",
        properties: {
          lessonId: { type: "string", enum: [blueprint.id] },
          step: { type: "string", enum: choices },
        },
        required: ["lessonId", "step"], additionalProperties: false,
      },
    });
    if (result.lessonId === blueprint.id && choices.includes(result.step)) return Number(result.step);
  } catch {
    // The lesson also works offline, with no gateway or an invalid response.
  }
  return 1;
}

function reviewedLesson(blueprint) {
  const skill = content.getCompetency(blueprint.competencyId);
  const assignment = content.spreadsheetAssignments[skill.id];
  const example = catalog.examples[skill.id];
  const practice = catalog.practice(skill.id);
  if (practice.length < 2) throw new Error("Missing reviewed practice");
  return {
    competencyId: skill.id, title: blueprint.title, objective: skill.objective,
    relevance: assignment ? assignment.deliverable : example.situation,
    explanation: assignment ? assignment.brief : practice[0].explanation,
    demonstrationSteps: assignment ? assignment.background : example.steps.map(item => item.action),
    screens: assignment ? [] : example.steps.map(item => item.screen),
    questions: practice.map(({ explanation, ...question }) => question),
    curriculumVersion: skill.curriculumVersion, aiGenerated: false,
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
  const reviewed = reviewedLesson(blueprint);
  if (existing) {
    const progress = await must(
      supabase
        .from("lesson_progress")
        .select("current_step")
        .eq("user_id", userId)
        .eq("lesson_id", existing.id)
        .maybeSingle(),
    );
    return { ...reviewed, id: existing.id, currentStep: progress?.current_step ?? 0,
      focusStep: existing.content?.focusStep ?? 1 };
  }

  const answers = await readAnswers(supabase, userId);
  const focusStep = await chooseFocus(blueprint, answers, reviewed.demonstrationSteps);
  const lesson = await must(
    supabase
      .from("lessons")
      .insert({
        user_id: userId,
        competency_id: competency.id,
        title: blueprint.title.pt,
        content: {
          blueprintId: blueprint.id, focusStep,
          title: reviewed.title.pt, titleEn: reviewed.title.en,
          objective: reviewed.objective.pt, objectiveEn: reviewed.objective.en,
          relevance: reviewed.relevance.pt, relevanceEn: reviewed.relevance.en,
          explanation: reviewed.explanation.pt, explanationEn: reviewed.explanation.en,
          demonstrationSteps: reviewed.demonstrationSteps.map(step => step.pt),
          demonstrationStepsEn: reviewed.demonstrationSteps.map(step => step.en),
          questionIds: reviewed.questions.map(question => question.id),
        },
        ai_generated: false,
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
  return { ...reviewed, id: lesson.id, focusStep, currentStep: 0 };
}

async function gradePractice(input) {
  const question = [...diagnostic.questions, ...content.workplaceQuestions].find(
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
  const lessonId = check.uuid(input.lessonId, "lessonId");
  const lesson = await must(supabase.from("lessons").select("competency_id")
    .eq("user_id", userId).eq("id", lessonId).maybeSingle());
  if (!lesson) throw check.invalid("lessonId");
  const questions = catalog.practice(lesson.competency_id);
  const next = check.integer(input.currentStep, "currentStep", 1, questions.length + 2);
  const previous = await must(supabase.from("lesson_progress").select("current_step,status,score")
    .eq("user_id", userId).eq("lesson_id", lessonId).maybeSingle());
  if (previous?.status === "completed" || previous?.current_step === next) return { success: true };
  if (next !== (previous?.current_step ?? 0) + 1) throw check.invalid("currentStep");
  // Store earned points as a fraction of all practice items so refresh preserves earlier answers.
  let correct = Math.round(((previous?.score ?? 0) * questions.length) / 100);
  const question = questions[next - 3];
  if (question && (await gradePractice({ ...input, questionId: question.id })).correct) correct++;
  const progress = {
    user_id: userId, lesson_id: lessonId, current_step: next,
    status: next === questions.length + 2 ? "completed" : "in_progress",
    score: Math.round(100 * correct / questions.length), updated_at: now(),
  };
  await must(supabase.from("lesson_progress").upsert(progress, { onConflict: "user_id,lesson_id" }));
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
const askCompanion = async (input, { userId } = {}) =>
  ai.generateCompanionGuidance(companionInput(input), false, {
    actorKey: userId || "account",
    aiEnabledOverride: input && input.noAi === true ? false : undefined,
  });
const askDemoCompanion = async (input) =>
  ai.generateCompanionGuidance(companionInput(input), true, {
    actorKey: "demo",
    aiEnabledOverride: input && input.noAi === true ? false : undefined,
  });

const ALLOWED_AREAS = ["finance", "retail", "service", "administrative", "logistics"];

async function generateDemoPracticeQuestion(input) {
  const competency = content.getCompetency(check.text(input.competencyId, "competencyId", { max: 32 }));
  if (!competency) throw check.invalid("competencyId");
  const experienceArea = ALLOWED_AREAS.includes(input.experienceArea) ? input.experienceArea : "finance";
  const language = check.oneOf(input.language || "pt", "language", ["pt", "en"]);
  return ai.generatePracticeQuestion(
    { competency, experienceArea, language },
    { actorKey: "demo", aiEnabledOverride: input && input.noAi === true ? false : undefined },
  );
}

async function generateDemoResume(input) {
  const experienceArea = ALLOWED_AREAS.includes(input.experienceArea) ? input.experienceArea : "finance";
  const targetRole = input.targetRole ? check.text(input.targetRole, "targetRole", { max: 80 }) : "";
  const jobDescription = input.jobDescription
    ? check.text(input.jobDescription, "jobDescription", { max: 600 })
    : "";
  const jobRequirements = Array.isArray(input.jobRequirements)
    ? input.jobRequirements
        .map((item) => String(item || "").trim().slice(0, 60))
        .filter(Boolean)
        .slice(0, 10)
    : [];
  const language = check.oneOf(input.language || "pt", "language", ["pt", "en"]);
  const skillIds = Array.isArray(input.skillIds) ? input.skillIds.slice(0, 8) : [];
  const demonstratedSkills = skillIds
    .map((id) => content.getCompetency(String(id)))
    .filter(Boolean)
    .map((c) => c.name[language]);
  return ai.generateAgeBlindResume(
    { experienceArea, targetRole, jobRequirements, jobDescription, demonstratedSkills, language },
    { actorKey: "demo", aiEnabledOverride: input && input.noAi === true ? false : undefined },
  );
}

async function explainDemoSimpler(input) {
  const topic = check.text(input.topic, "topic", { max: 120 });
  const originalExplanation = check.text(input.originalExplanation, "originalExplanation", { max: 600 });
  const experienceArea = ALLOWED_AREAS.includes(input.experienceArea) ? input.experienceArea : "finance";
  const language = check.oneOf(input.language || "pt", "language", ["pt", "en"]);
  return ai.explainSimpler(
    { topic, originalExplanation, experienceArea, language },
    { actorKey: "demo", aiEnabledOverride: input && input.noAi === true ? false : undefined },
  );
}

const getDemoAiMetrics = async () => aiMetering.getAiUsageSummary();
const getAiUsageSummary = async () => aiMetering.getAiUsageSummary();

module.exports = {
  publicFunctions: {
    verifyCredential,
    askDemoCompanion,
    practiceHint,
    generateDemoPracticeQuestion,
    generateDemoResume,
    explainDemoSimpler,
    getDemoAiMetrics,
  },
  accountFunctions: {
    resumeDraft: require("./resume-draft.js").makeResumeDraft({ load: getBootstrap }),
    ensureProfile,
    getBootstrap,
    saveQuestionnaire,
    saveProfileAnswers,
    setSkillToLearn,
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
    getAiUsageSummary,
  },
};
