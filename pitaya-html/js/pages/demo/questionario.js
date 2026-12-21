// Collect the learner’s goals before selecting diagnostic topics.
Pitaya.page({
  setup(ctx) {
    const { t } = Pitaya;
    const questions = ["q5", "q7", "q4", "q6"].map(id => {
      const question = PitayaData.onboardingQuestions.find(q => q.id === id);
      return id === "q5" ? { ...question, multiple: false,
        title: { pt: "Em que você quer trabalhar?", en: "What kind of work would you like to do?" },
        hint: { pt: "Escolha uma área para começar.", en: "Choose one area to start." } } : question;
    });
    const answers = { ...Pitaya.demo.answers };
    let index = 0;

    function show(number) {
      Pitaya.stopSpeaking();
      if (number === questions.length) {
        Pitaya.demo.resetQuiz(answers);
        return Pitaya.go("diagnostico.html");
      }
      index = number;
      window.scrollTo?.(0, 0);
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
