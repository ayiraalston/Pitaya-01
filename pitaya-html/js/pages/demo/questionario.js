// Step 1: Marlene's answers, already filled in.
const marlene = {
  q1: ["return"],
  q2: ["unemployed"],
  q3: ["one-month"],
  q4: ["admin", "finance"],
  q5: ["finance-assistant"],
  q6: ["email", "excel"],
  q7: ["excel"],
  q8: ["phone", "laptop"],
  q9: ["wifi"],
  q10: ["15"],
  q11: ["combined"],
  q12: ["stable", "predictable"],
  q13: ["perus"],
  q14: ["later"],
};

Pitaya.page({
  setup: () => () => ({
    answers: PitayaData.questionnaireQuestions.map((question) => ({
      key: question.id,
      question: Pitaya.local(question.title),
      answer: question.options
        .filter((option) => (marlene[question.id] || []).includes(option.id))
        .map((option) => Pitaya.local(option.label))
        .join(" · "),
    })),
  }),
});
