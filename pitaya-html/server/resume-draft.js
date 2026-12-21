"use strict";
const content = require("./content.js");
const check = require("./check.js");
const { groqStructured } = require("./groq.js");

// Keep the PDF's factual content local. The model can only rank approved IDs.
function makeResumeDraft({ load, jobs = content.currentJobs, generate = groqStructured, key = () => process.env.GROQ_API_KEY }) {
  const calls = new Map();
  let day;
  return async function resumeDraft(input, context) {
    const language = check.oneOf(input.language, "language", ["pt", "en"]);
    const job = jobs().find(item => item.id === input.jobId);
    if (!job) throw check.invalid("jobId");
    const { competencies, questionnaire } = await load({}, context);
    const target = content.jobForLanguage(job, language);
    const ids = new Set(competencies.filter(c => ["credential_earned", "demonstrated"].includes(c.status))
      .map(c => c.competencyId));
    const skills = content.competencies.filter(c => ids.has(c.id))
      .map(c => ({ id: c.id, label: c.name[language], direct: job.skillIds.includes(c.id) }))
      .sort((a, b) => Number(b.direct) - Number(a.direct));
    const experience = content.questionnaireQuestions.find(q => q.id === "q4").options
      .filter(o => !["none", "unsure", "other"].includes(o.id) && questionnaire.q4?.includes(o.id))
      .map(o => o.label[language]);
    let aiSelected = false;
    const today = Math.floor(Date.now() / 86400000);
    if (day !== today) { calls.clear(); day = today; }
    const used = calls.get(context.userId) || 0;
    if (input.useAI === true && key() && skills.length > 1 && used < 10) {
      calls.set(context.userId, used + 1);
      try {
        const result = await generate({
          name: "resume_skills", timeout: 6000,
          instructions: "Rank up to five supplied skill IDs by relevance to the role. Include direct matches first, then transferable skills. Return unique IDs.",
          input: JSON.stringify({ role: target.title, duties: target.description, skills }),
          schema: { type: "object", additionalProperties: false, required: ["ranked"],
            properties: { ranked: { type: "array", items: { type: "string", enum: skills.map(s => s.id) } } } },
        }, key());
        const rank = result.ranked;
        if (Array.isArray(rank) && rank.length && rank.length <= 5 && new Set(rank).size === rank.length &&
            rank.every(id => skills.some(s => s.id === id))) {
          const position = id => rank.includes(id) ? rank.indexOf(id) : rank.length;
          skills.sort((a, b) => Number(b.direct) - Number(a.direct) || position(a.id) - position(b.id));
          aiSelected = true;
        }
      } catch {
        // Keep direct matches first if the provider is unavailable.
      }
    }
    const selected = skills.slice(0, 5);
    const en = language === "en";
    const sentences = [en ? "Seeking a role as " + target.title + "." : "Busco uma oportunidade como " + target.title + "."];
    if (experience.length) sentences.push((en ? "Previous experience in " : "Tenho experiência em ") +
      new Intl.ListFormat(en ? "en" : "pt-BR").format(experience.map(x => x.toLowerCase())) + ".");
    if (selected.length) sentences.push((en ? "I can " : "Sei ") +
      new Intl.ListFormat(en ? "en" : "pt-BR").format(selected.slice(0, 2).map(s => s.label[0].toLowerCase() + s.label.slice(1))) + ".");
    return { jobId: job.id, role: target.title, summary: sentences.join(" "), skills: selected, experience, aiSelected };
  };
}
module.exports = { makeResumeDraft };
