// The public demo can request a single reviewed step, never new curriculum or an answer key.
"use strict";
const ai = require("./ai.js");
const check = require("./check.js");
const content = require("./content.js");
const { examples } = require("./lesson-catalog.js");

function makePracticeHint({ enabled, generate, dailyLimit = 30, clock = Date.now }) {
  const cache = new Map();
  let day, count = 0;
  return async function practiceHint(input) {
    const lesson = content.lessonBlueprints.find(item => item.id === input.lessonId);
    if (!lesson) throw check.invalid("lessonId");
    const example = examples[lesson.competencyId];
    const choice = check.oneOf(input.choice, "choice", ["A", "B", "C", "D"]);
    const question = content.diagnosticQuestions.find(item =>
      item.competencyId === lesson.competencyId && item.id === input.questionId);
    const fallback = { step: choice === "D" ? 1 : 2, aiSelected: false };
    if (!enabled() || !question) return fallback;
    const today = Math.floor(clock() / 86400000);
    if (day !== today) {
      day = today;
      count = 0;
      cache.clear();
    }
    const key = question.id + ":" + choice;
    if (cache.has(key)) return cache.get(key);
    if (count >= dailyLimit) return fallback;
    count++;
    // Share in-flight calls too. Only text from the trusted catalog reaches the model.
    const request = async () => {
      try {
        const allowed = example.steps.map((_, index) => String(index + 1));
        const result = await generate({
          instructions: "Select the reviewed step that best addresses this practice mistake. Only return its number.",
          input: JSON.stringify({
            lessonId: lesson.id, objective: content.getCompetency(lesson.competencyId).objective.pt,
            context: question.context?.pt, prompt: question.prompt.pt,
            choice: question.options.find(o => o.id === choice).label.pt,
            explanation: question.explanation.pt, steps: example.steps.map(s => s.action.pt),
          }),
          schema: { type: "object", properties: { step: { type: "string", enum: allowed } },
            required: ["step"], additionalProperties: false },
          maxTokens: 160,
        });
        if (allowed.includes(result.step)) return { step: Number(result.step), aiSelected: true };
      } catch {
        // A failed request consumes one budget slot, without automatic retries.
      }
      return fallback;
    };
    const pending = request();
    cache.set(key, pending);
    return pending;
  };
}

async function groqHint({ instructions, input, schema }, apiKey, request = fetch) {
  const response = await request("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(3500),
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b", reasoning_effort: "low", max_completion_tokens: 512,
      messages: [{ role: "system", content: instructions }, { role: "user", content: input }],
      response_format: { type: "json_schema", json_schema: { name: "practice_step", strict: true, schema } },
    }),
  });
  if (!response.ok) throw new Error("Hint unavailable");
  return JSON.parse((await response.json()).choices[0].message.content);
}

const practiceHint = makePracticeHint({
  enabled: () => process.env.PITAYA_DEMO_HINTS === "on" && Boolean(process.env.GROQ_API_KEY || process.env.LOVABLE_API_KEY),
  generate: args => process.env.GROQ_API_KEY ? groqHint(args, process.env.GROQ_API_KEY) : ai.generateStructured(args),
});
module.exports = { makePracticeHint, practiceHint, groqHint };
