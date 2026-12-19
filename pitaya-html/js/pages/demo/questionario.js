// Step 1: the onboarding questions with Marlene's answers already selected. Nothing is saved.
Pitaya.page({
  setup(ctx) {
    const { t } = Pitaya;
    const questions = PitayaData.onboardingQuestions;
    const answers = {
      q1: ["return"],
      q4: ["admin", "finance"],
      q5: ["finance-assistant"],
      q6: ["excel", "email"],
      q7: ["excel"],
      q11: ["combined"],
    };
    let index = 0;

    function show(number) {
      Pitaya.stopSpeaking();
      if (number === questions.length) return Pitaya.go("diagnostico.html");
      index = number;
      ctx.update();
    }

    return () => {
      const question = questions[index];
      return {
        question,
        selected: answers[question.id],
        choose: (ids) => {
          answers[question.id] = ids;
          ctx.update();
        },
        number: index + 1,
        total: questions.length,
        first: index === 0,
        cannotContinue: answers[question.id].length === 0,
        back: () => show(index - 1),
        next: () => show(index + 1),
        nextLabel:
          index === questions.length - 1
            ? t("Ir ao diagnóstico", "Go to the diagnostic")
            : t("Próxima pergunta", "Next question"),
      };
    };
  },
});
