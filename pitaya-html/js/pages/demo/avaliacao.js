// Demo assessment: no hints, and no real credential.
Pitaya.page({
  setup(ctx) {
    const { t, demo } = Pitaya;
    const { competencyId } = demo.lesson();
    const questions = PitayaData.diagnosticQuestions
      .filter((question) => question.competencyId === competencyId)
      .slice(0, 5);
    let index = 0;
    let selected = "";
    let correct = 0;
    let finished = false;

    function next() {
      if (demo.isCorrect(questions[index], selected)) correct += 1;
      if (index === questions.length - 1) finished = true;
      else index += 1;
      selected = "";
      ctx.update();
    }
    function retry() {
      index = 0;
      correct = 0;
      finished = false;
      ctx.update();
    }

    return () => {
      const score = Math.round((correct / questions.length) * 100);
      const passed = score >= 80;
      return {
        finished,
        score,
        passed,
        resultTitle: passed
          ? t("Lição concluída!", "Lesson complete!")
          : t("Revise e tente novamente.", "Review and try again."),
        retry,
        question: questions[index],
        selected,
        select: (id) => {
          selected = id;
          ctx.update();
        },
        cannotContinue: !selected,
        next,
        nextLabel:
          index === questions.length - 1 ? t("Enviar", "Submit") : t("Continuar", "Continue"),
      };
    };
  },
});
