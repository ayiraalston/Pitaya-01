// Server-side PII redaction and payload guardrails for all AI requests.
// Complements check.answers() and AI_QUESTIONS allowlisting by also scrubbing free-text messages (Lia).
"use strict";

const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const CPF_REGEX = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const CEP_REGEX = /\b(?:CEP[:\s]*)?\d{5}-\d{3}\b/gi;
const PHONE_REGEX = /(?:\+55\s?)?(?:\(?\d{2}\)?\s?)?(?:9\d{4}|\d{4})[-.\s]?\d{4}\b/g;
const ADDRESS_REGEX =
  /\b(?:Rua|R\.|Avenida|Av\.|Travessa|Alameda|Estrada|Pra[cç]a)\s+[A-Za-zÀ-ÿ0-9\s.'-]{2,50}(?:,\s*(?:n[º°o.]?\s*)?\d{1,5})?/gi;
const SELF_NAME_REGEX =
  /\b(?:meu nome [eé]|me chamo|my name is)\s+([A-ZÀ-Ý][a-zà-ÿ]+(?:\s+[A-ZÀ-Ý][a-zà-ÿ]+){0,2})/gi;
const AGE_MENTION_REGEX =
  /\b(?:tenho\s+\d{2}\s+anos(?:\s+de\s+idade)?|idade[:\s]+\d{2}|i\s+am\s+\d{2}\s+years?\s+old|aged?\s+\d{2}|faixa\s+et[aá]ria[:\s]+(?:under-40|40-49|50-59|60-69|70-plus|\d{2}[-–]\d{2}|70\+))\b/gi;

function redactPii(text) {
  const redactedTypes = new Set();
  let sanitized = String(text ?? "");

  const apply = (regex, replacement, label) => {
    const next = sanitized.replace(regex, replacement);
    if (next !== sanitized) {
      redactedTypes.add(label);
      sanitized = next;
    }
  };

  apply(EMAIL_REGEX, "[email-redacted]", "email");
  apply(CPF_REGEX, "[cpf-redacted]", "cpf");
  apply(CEP_REGEX, "[cep-redacted]", "address");
  apply(ADDRESS_REGEX, "[address-redacted]", "address");
  apply(PHONE_REGEX, "[phone-redacted]", "phone");
  apply(SELF_NAME_REGEX, "[name-redacted]", "name");
  apply(AGE_MENTION_REGEX, "[age-redacted]", "age");

  return { sanitized, redactedTypes: [...redactedTypes] };
}

function sanitizeCompanionInput(data) {
  const msg = redactPii(data.message);
  const ctx = redactPii(data.pageContext);
  const obj = data.lessonObjective ? redactPii(data.lessonObjective) : null;
  const redactedTypes = [
    ...new Set([...msg.redactedTypes, ...ctx.redactedTypes, ...(obj ? obj.redactedTypes : [])]),
  ];
  return {
    input: {
      ...data,
      message: msg.sanitized,
      pageContext: ctx.sanitized,
      ...(obj ? { lessonObjective: obj.sanitized } : {}),
    },
    redactedTypes,
  };
}

function sanitizeCompetencyRows(rows) {
  return (rows || []).map((row) => ({
    competency_id: String(row.competency_id).slice(0, 32),
    status: String(row.status).slice(0, 32),
    evidence_count: Number(row.evidence_count || 0),
    correct_count: Number(row.correct_count || 0),
  }));
}

/** Defense-in-depth check run on the outbound AI input before network calls. */
function checkPayloadSafety(payload) {
  const text = String(payload ?? "");
  const violations = [];
  if (new RegExp(EMAIL_REGEX.source, "i").test(text)) violations.push("email");
  if (new RegExp(CPF_REGEX.source).test(text)) violations.push("cpf");
  if (
    /"(?:ageRange|age_range|preferredName|preferred_name|email|address|cpf|phone|user_id|userId)"\s*:/i.test(
      text,
    )
  ) {
    violations.push("forbidden_identifier_key");
  }
  if (/"q13"\s*:/i.test(text)) violations.push("location_q13");
  return { ok: violations.length === 0, violations };
}

module.exports = {
  redactPii,
  sanitizeCompanionInput,
  sanitizeCompetencyRows,
  checkPayloadSafety,
};
