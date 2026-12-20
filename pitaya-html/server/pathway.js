// The diagnostic and planner share catalog competency IDs. See ../SKILL_RESULTS.md.
"use strict";
const { getBlueprint, getCompetency, topicSkills } = require("./content.js");
const { requiredSkills, foundation } = require("./diagnostic.js");
const { inferPathway } = require("./engine.js");

const transfers = [
  {
    experience: ["customer", "retail", "food"], skillId: "WPP-03",
    pt: "Você pode usar sua experiência de atendimento presencial para responder a dúvidas frequentes pelo chat.",
    en: "You can apply your in-person service experience to answering common questions in chat.",
  },
  {
    experience: ["finance", "retail", "entrepreneur"], skillId: "XLS-03",
    pt: "Você pode usar sua experiência com vendas ou finanças para conferir totais em uma planilha.",
    en: "You can use your sales or finance experience to check totals in a spreadsheet.",
  },
  {
    experience: ["admin", "education"], skillId: "DOC-05",
    pt: "Você pode aplicar sua experiência com documentos ao preparar arquivos PDF para compartilhar.",
    en: "You can build on your document experience by preparing PDFs to share.",
  },
];

function buildPath(answers, rows) {
  const pathwayType = inferPathway(answers);
  const required = requiredSkills(pathwayType);
  const skills = new Set(required);
  const matches = new Map(transfers.filter(t => t.experience.some(id => answers.q4?.includes(id)))
    .map(t => [t.skillId, t]));
  const preferred = topicSkills[answers.q7?.[0]];
  if (preferred) skills.add(preferred);
  const chosen = new Set(answers.toLearn ?? []); // Added by the learner from a job ad.
  for (const id of chosen) skills.add(id);
  const goals = answers.q1 ?? [];
  if (goals.includes("business")) skills.add("WPP-03");
  const skipResume = goals.length > 0 && goals.every(g => ["current-job", "business"].includes(g))
    && preferred !== "JOB-04";
  const bySkill = new Map(rows.map(r => [r.competency_id, r]));
  const results = [];
  const recommendations = [];
  for (const skillId of skills) {
    const skill = getCompetency(skillId);
    for (const id of skill.prerequisites) skills.add(id);
    const row = bySkill.get(skillId);
    const answered = row?.evidence_count ?? 0;
    const correct = row?.correct_count ?? 0;
    const status = row?.status === "credential_earned" || (answered >= 2 && correct >= 2)
      ? "demonstrated" : answered >= 2 ? "gap" : answered ? "pending" : "not_assessed";
    const transfer = matches.get(skillId);
    const lesson = getBlueprint(skillId);
    results.push({ skillId, required: required.includes(skillId), status, answered, correct, transferable: Boolean(transfer), lessonId: lesson?.id ?? null });
  }

  const priority = item => {
    if (item.skillId === preferred) return -2;
    if (item.status === "gap" && item.skillId.startsWith("SEC-")) return -1;
    if (item.status === "gap") return foundation.includes(item.skillId) ? 0 : 1;
    if (chosen.has(item.skillId)) return 2;
    return item.transferable ? 3 : 4;
  };
  const visited = new Set();
  function include(item) {
    if (!item || visited.has(item.skillId) || item.status === "demonstrated") return;
    const { skillId, lessonId } = item;
    visited.add(skillId);
    const skill = getCompetency(skillId);
    if (skillId !== preferred) for (const id of skill.prerequisites) include(results.find(r => r.skillId === id));
    if (!lessonId || (skipResume && skillId === "JOB-04")) return;
    const transfer = matches.get(skillId);
    const name = skill.name;
    let why;
    if (skillId === preferred) why = {
      pt: `Você escolheu começar por “${name.pt}”.`,
      en: `You chose to start with “${name.en}”.`,
    };
    else if (transfer) why = { pt: transfer.pt, en: transfer.en };
    else if (item.status === "gap") why = {
      pt: `O diagnóstico indicou que vale praticar “${name.pt}” (${item.correct} de ${item.answered} acertos).`,
      en: `Your diagnostic suggests practicing “${name.en}” (${item.correct} of ${item.answered} correct).`,
    };
    else if (chosen.has(skillId)) why = {
      pt: `Você adicionou “${name.pt}” a partir de uma vaga.`,
      en: `You added “${name.en}” from a job ad.`,
    };
    else if (!required.includes(skillId)) why = {
      pt: `“${name.pt}” ajuda você a praticar o tema escolhido no questionário.`,
      en: `“${name.en}” helps you practice the topic you chose in the questionnaire.`,
    };
    else why = {
      pt: `“${name.pt}” faz parte das competências da sua trilha e ainda falta confirmar essa habilidade.`,
      en: `Your pathway requires “${name.en}” and you have yet to demonstrate it.`,
    };
    recommendations.push({ skillId, lessonId, why });
  }
  [...results].sort((a, b) => priority(a) - priority(b)).forEach(include);
  return { schemaVersion: 1, pathwayType, results, recommendations,
    lessonIds: recommendations.map(item => item.lessonId) };
}

module.exports = { buildPath };
