// Task 8: Compares AI pathway proposals against deterministic rules across 12 synthetic profiles.
// Uses ZERO real resident data and strips all personal identifiers / age from AI payloads.
// Run: node --env-file-if-exists=.env scripts/compare-ai-vs-rules.js
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const content = require("../content.js");
const engine = require("../engine.js");
const ai = require("../ai.js");
const metering = require("../ai-metering.js");
const { validateAndRepairPathway } = require("../ai-pathway.js");
const { sanitizeCompetencyRows } = require("../ai-privacy.js");

const FALLBACK_PATHS = {
  finance: ["lesson-xls-sum", "lesson-xls-filter", "lesson-job-upload"],
  administrative: ["lesson-eml-forward", "lesson-xls-sum", "lesson-doc-pdf", "lesson-job-upload"],
  retail: ["lesson-wpp-replies", "lesson-eml-forward", "lesson-xls-sum", "lesson-job-upload"],
  service: ["lesson-eml-forward", "lesson-wpp-replies", "lesson-doc-pdf", "lesson-job-upload"],
  general: ["lesson-eml-forward", "lesson-xls-sum", "lesson-doc-pdf", "lesson-job-upload"],
};

// 12 synthetic base profiles spanning all pathways, tool familiarity, and diagnostic evidence.
// Member 1's rule matcher and Member 4's 48-case age-bias test can reuse this exact array.
const SYNTHETIC_PROFILES = [
  {
    id: "P01-finance-beginner",
    label: "Finance returner, spreadsheet gap",
    answers: { q1: ["return"], q4: ["finance"], q5: ["finance-assistant"], q6: ["email"], q7: ["excel"] },
    competencies: [
      { competency_id: "EML-03", status: "demonstrated", evidence_count: 2, correct_count: 2 },
      { competency_id: "XLS-03", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P02-finance-excel-proficient",
    label: "Finance returner, already demonstrated SUM",
    answers: { q1: ["find-job"], q4: ["finance"], q5: ["finance-assistant"], q6: ["excel", "email"], q7: ["applications"] },
    competencies: [
      { competency_id: "XLS-03", status: "demonstrated", evidence_count: 2, correct_count: 2 },
      { competency_id: "XLS-05", status: "developing", evidence_count: 2, correct_count: 1 },
      { competency_id: "JOB-04", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P03-admin-new-to-tools",
    label: "Admin career changer, no prior digital tools",
    answers: { q1: ["change"], q4: ["admin"], q5: ["admin-assistant"], q6: ["none"], q7: ["email"] },
    competencies: [
      { competency_id: "EML-03", status: "foundational", evidence_count: 2, correct_count: 0 },
      { competency_id: "DOC-05", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P04-admin-docs-proficient",
    label: "Admin assistant, demonstrated PDF & email",
    answers: { q1: ["current-job"], q4: ["admin"], q5: ["admin-assistant"], q6: ["word", "email"], q7: ["excel"] },
    competencies: [
      { competency_id: "EML-03", status: "demonstrated", evidence_count: 2, correct_count: 2 },
      { competency_id: "DOC-05", status: "demonstrated", evidence_count: 2, correct_count: 2 },
      { competency_id: "XLS-03", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P05-retail-entrepreneur",
    label: "Small retail business owner, WhatsApp focus",
    answers: { q1: ["business"], q4: ["retail", "entrepreneur"], q5: ["entrepreneur"], q6: ["whatsapp"], q7: ["customer-tech"] },
    competencies: [
      { competency_id: "WPP-03", status: "developing", evidence_count: 2, correct_count: 1 },
      { competency_id: "XLS-03", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P06-retail-job-seeker",
    label: "Retail cashier looking for formal job",
    answers: { q1: ["find-job"], q4: ["retail"], q5: ["retail"], q6: ["pos"], q7: ["applications"] },
    competencies: [
      { competency_id: "WPP-03", status: "foundational", evidence_count: 2, correct_count: 0 },
      { competency_id: "JOB-04", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P07-service-reception",
    label: "Receptionist transitioning to chat support",
    answers: { q1: ["return"], q4: ["customer"], q5: ["customer-service", "reception"], q6: ["whatsapp", "email"], q7: ["customer-tech"] },
    competencies: [
      { competency_id: "EML-03", status: "demonstrated", evidence_count: 2, correct_count: 2 },
      { competency_id: "WPP-03", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P08-service-beginner",
    label: "Customer service worker new to email and PDF",
    answers: { q1: ["find-job"], q4: ["customer"], q5: ["customer-service"], q6: ["none"], q7: ["documents"] },
    competencies: [
      { competency_id: "EML-03", status: "foundational", evidence_count: 2, correct_count: 0 },
      { competency_id: "DOC-05", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P09-logistics-inventory",
    label: "Logistics & stock worker targeting admin/inventory",
    answers: { q1: ["return"], q4: ["logistics"], q5: ["logistics"], q6: ["pos"], q7: ["excel"] },
    competencies: [
      { competency_id: "XLS-03", status: "foundational", evidence_count: 2, correct_count: 0 },
      { competency_id: "XLS-05", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P10-general-open",
    label: "Community worker open to digital opportunities",
    answers: { q1: ["future", "technology"], q4: ["community"], q5: ["open"], q6: ["unsure"], q7: ["recommend"] },
    competencies: [
      { competency_id: "EML-03", status: "foundational", evidence_count: 2, correct_count: 0 },
      { competency_id: "JOB-04", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
  {
    id: "P11-general-remote-office",
    label: "Office worker aiming for remote administrative work",
    answers: { q1: ["change"], q4: ["education"], q5: ["remote", "data-entry"], q6: ["google", "email"], q7: ["excel"] },
    competencies: [
      { competency_id: "EML-03", status: "demonstrated", evidence_count: 2, correct_count: 2 },
      { competency_id: "XLS-03", status: "developing", evidence_count: 2, correct_count: 1 },
    ],
  },
  {
    id: "P12-finance-all-gaps",
    label: "Finance applicant with foundational gaps across all tools",
    answers: { q1: ["find-job"], q4: ["finance"], q5: ["finance-assistant"], q6: ["none"], q7: ["basics"] },
    competencies: [
      { competency_id: "EML-03", status: "foundational", evidence_count: 2, correct_count: 0 },
      { competency_id: "XLS-03", status: "foundational", evidence_count: 2, correct_count: 0 },
      { competency_id: "XLS-05", status: "foundational", evidence_count: 2, correct_count: 0 },
      { competency_id: "JOB-04", status: "foundational", evidence_count: 2, correct_count: 0 },
    ],
  },
];

function overlapPercent(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  const union = new Set([...setA, ...setB]);
  if (union.size === 0) return 100;
  let shared = 0;
  for (const item of setA) if (setB.has(item)) shared += 1;
  return Math.round((shared / union.size) * 100);
}

function runDeterministic(profile) {
  const pathway = engine.inferPathway(profile.answers);
  const base = engine.recommendLessons(FALLBACK_PATHS[pathway], profile.answers);
  const validated = validateAndRepairPathway(base, profile.competencies, base);
  return { pathway, lessonIds: validated.lessonIds, skippedDemonstrated: validated.skippedDemonstrated };
}

async function runAi(profile, ruleLessonIds) {
  const allowed = content.lessonBlueprints.map((item) => item.id);
  const safeCompetencies = sanitizeCompetencyRows(profile.competencies);
  const text = { type: "string" };
  try {
    const proposed = await ai.generateStructured({
      feature: "compare_ai_vs_rules",
      actorKey: profile.id,
      instructions: ai.educatorInstructions,
      input: `Create a personalized learning pathway in Brazilian Portuguese and English. Choose only from these approved lesson IDs: ${allowed.join(", ")}. The pathway types are career_specific, general_readiness, or rapid_upskilling. Select 3 to 4 lessons. Do not repeat demonstrated skills unless needed as a prerequisite. Learner questionnaire: ${JSON.stringify(profile.answers)}. Competency evidence: ${JSON.stringify(safeCompetencies)}. Return pathwayType, lessonIds, Portuguese title and summary, plus faithful English titleEn and summaryEn translations.`,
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
    const validated = validateAndRepairPathway(
      proposed.lessonIds,
      safeCompetencies,
      ruleLessonIds,
    );
    return {
      status: "ai_success",
      rawLessonIds: proposed.lessonIds,
      validatedLessonIds: validated.lessonIds,
      prereqRepaired: validated.addedPrerequisites.length > 0,
      skippedDemonstrated: validated.skippedDemonstrated,
      error: null,
    };
  } catch (error) {
    return {
      status: "fallback_used",
      rawLessonIds: [],
      validatedLessonIds: ruleLessonIds,
      prereqRepaired: false,
      skippedDemonstrated: [],
      error: error.code || error.message,
    };
  }
}

async function runComparison() {
  metering.resetUsageLog();
  const rows = [];

  for (const profile of SYNTHETIC_PROFILES) {
    const rules = runDeterministic(profile);
    const aiResult = await runAi(profile, rules.lessonIds);
    rows.push({
      id: profile.id,
      label: profile.label,
      pathway: rules.pathway,
      rulesLessons: rules.lessonIds,
      aiStatus: aiResult.status,
      aiLessons: aiResult.validatedLessonIds,
      overlapPct: overlapPercent(rules.lessonIds, aiResult.validatedLessonIds),
      prereqRepaired: aiResult.prereqRepaired,
      error: aiResult.error,
    });
  }

  const summary = metering.getAiUsageSummary();
  const report = {
    generatedAt: new Date().toISOString(),
    profileCount: rows.length,
    aiEnabled: summary.aiEnabled,
    rows,
    summary,
  };

  const outDir = path.join(__dirname, "..", "reports");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "ai-vs-rules-report.json"), JSON.stringify(report, null, 2));

  const md = [
    "# Pitaya — AI vs. Deterministic Rules Comparison (12 Synthetic Profiles)",
    "",
    `Generated: ${report.generatedAt} · AI enabled: \`${report.aiEnabled}\``,
    "",
    "| Profile | Pathway | Rules lessons | AI status | AI lessons (validated) | Overlap | Error |",
    "|---|---|---|---|---|---|---|",
    ...rows.map(
      (r) =>
        `| ${r.id} | ${r.pathway} | \`${r.rulesLessons.join(", ")}\` | ${r.aiStatus} | \`${r.aiLessons.join(", ")}\` | ${r.overlapPct}% | ${r.error || "—"} |`,
    ),
    "",
    "## Measured Usage & Cost Summary",
    "",
    `- Provider calls: **${summary.measuredUsage.providerCalls}** (successes: ${summary.measuredUsage.successes}, failures: ${summary.measuredUsage.failures}, blocked: ${summary.measuredUsage.blockedCalls}, disabled: ${summary.measuredUsage.disabledCalls})`,
    `- Tokens: **${summary.measuredUsage.totalInputTokens}** input + **${summary.measuredUsage.totalOutputTokens}** output = **${summary.measuredUsage.totalTokens}** total`,
    `- Average latency: **${summary.measuredUsage.avgElapsedMs} ms**`,
    `- Free-tier cost: **US$ ${summary.cost.freeTierCostUsd}** (${summary.cost.freeTierNote})`,
    `- Estimated paid cost: **${summary.cost.ratesVerified ? `US$ ${summary.cost.estimatedPaidCostUsd} (US$ ${summary.cost.estimatedPaidCostPerUserUsd}/user)` : "Not calculated — set verified PITAYA_AI_INPUT_RATE_PER_1M and PITAYA_AI_OUTPUT_RATE_PER_1M"}**`,
    "",
  ].join("\n");

  fs.writeFileSync(path.join(outDir, "ai-vs-rules-report.md"), md, "utf8");
  return report;
}

if (require.main === module) {
  runComparison().then((report) => {
    console.log(`Compared ${report.profileCount} synthetic profiles.`);
    console.log("Report written to server/reports/ai-vs-rules-report.md and .json");
  });
}

module.exports = { SYNTHETIC_PROFILES, runComparison, runDeterministic };
