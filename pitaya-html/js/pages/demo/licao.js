// Demo lesson: licao.html?id=lesson-xls-sum. Graded in the browser.
Pitaya.page({
  setup(ctx) {
    const { t, local, demo } = Pitaya;
    const { lessonExamples, parseWorkValue } = PitayaData;
    const lesson = demo.blueprint(demo.lesson().id);
    const example = lessonExamples[lesson.competencyId];
    const questions = demo.practice(lesson.competencyId);
    let index = 0;
    let selected = "";
    let workValue = "";
    let checked = false;

    function next() {
      if (!checked) checked = true;
      else if (index < questions.length - 1) {
        index += 1;
        selected = "";
        workValue = "";
        checked = false;
      } else {
        demo.complete(lesson.id);
        return Pitaya.go("conclusao.html", { id: lesson.id });
      }
      ctx.update();
    }

    return () => {
      const question = questions[index];
      const correct =
        demo.isCorrect(question, selected) && demo.isWorkCorrect(question, workValue);
      const needsValue =
        question.workProduct && selected !== "D" && parseWorkValue(workValue) === undefined;
      return {
        title: local(lesson.title),
        summary: local(lesson.summary),
        situation: local(example.situation),
        steps: example.steps.map(({ screen, action }, key) => ({
          key, screen: local(screen), action: local(action), number: key + 1,
        })),
        number: index + 1,
        total: questions.length,
        question,
        selected,
        select: (id) => {
          selected = id;
          ctx.update();
        },
        workValue,
        setWorkValue: (value) => {
          workValue = value;
          ctx.update();
        },
        checked,
        correct,
        feedbackTitle: correct
          ? t("Isso mesmo!", "That’s right!")
          : t("Vamos entender.", "Let’s understand."),
        explanation: local(question.explanation),
        cannotContinue: !selected || Boolean(needsValue),
        next,
        nextLabel: !checked
          ? t("Verificar resposta", "Check answer")
          : index === questions.length - 1
            ? t("Concluir lição", "Complete lesson")
            : t("Continuar", "Continue"),
      };
    };
  },
});
