// Shared bilingual examples for browser demos and authenticated lessons.
const examples = require("../js/data/lesson-examples.js");
const content = require("./content.js");
const { questions } = require("./diagnostic.js");

function practice(skillId) {
  const reviewed = content.questionsForCompetency(skillId);
  return reviewed.length >= 2 ? reviewed : questions.filter(q => q.competencyId === skillId);
}

module.exports = { examples, practice };
