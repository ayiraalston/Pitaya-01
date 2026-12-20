// Marlene’s choices stay in this browser.
Pitaya.page({
  setup(ctx) {
    const { t } = Pitaya;
    const questions = PitayaData.onboardingQuestions;
    const answers = { ...Pitaya.demo.answers };
    let index = 0;

    function show(number) {
      Pitaya.stopSpeaking();
      if (number === questions.length) {
        Pitaya.demo.resetQuiz(answers);
        return Pitaya.go("diagnostico.html");
      }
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
        skip: () => show(questions.length),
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
