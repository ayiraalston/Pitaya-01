// Step 2: short visual diagnostic.
const questions = ["EML-03-Q001", "XLS-03-Q001", "SEC-01-Q001"].map(PitayaData.getQuestion);

Pitaya.page({
  setup(ctx) {
    const { t, demo } = Pitaya;
    let started = false;
    let finished = false;
    let index = 0;
    let selected = "";
    let correct = 0;

    function next() {
      if (demo.isCorrect(questions[index], selected)) correct += 1;
      if (index === questions.length - 1) finished = true;
      else index += 1;
      selected = "";
      ctx.update();
    }

    return () => ({
      instructions: !started,
      asking: started && !finished,
      finished,
      continueLabel: t("Continuar", "Continue"),
      start: () => {
        started = true;
        ctx.update();
      },
      number: index + 1,
      total: questions.length,
      question: questions[index],
      selected,
      select: (id) => {
        selected = id;
        ctx.update();
      },
      cannotContinue: !selected,
      next,
      correct,
    });
  },
});
