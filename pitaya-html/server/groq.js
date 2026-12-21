"use strict";

async function groqStructured({ instructions, input, schema, name, timeout = 3500 }, apiKey, request = fetch) {
  const response = await request("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(timeout),
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b", reasoning_effort: "low", max_completion_tokens: 512,
      messages: [{ role: "system", content: instructions }, { role: "user", content: input }],
      response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
    }),
  });
  if (!response.ok) throw new Error("Groq unavailable");
  return JSON.parse((await response.json()).choices[0].message.content);
}

module.exports = { groqStructured };
