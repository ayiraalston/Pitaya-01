// One lesson: licao.html?id=lesson-xls-sum
// Step 0 explains why it matters, step 1 demonstrates, and the next steps are the questions.
const lessonId = Pitaya.param("id");

Pitaya.page({
  account: true,
  load: () => Pitaya.api("getOrCreateLesson", { blueprintId: lessonId }),
  setup(ctx, lesson) {
    const { t, local, api } = Pitaya;
    const { spreadsheetAssignments, getBlueprint, parseWorkValue } = PitayaData;
    const assignment = spreadsheetAssignments[lesson.competencyId];
    const blueprint = getBlueprint(lesson.competencyId);
    const lastStep = lesson.questions.length + 1;

    let step = Math.min(lesson.currentStep, lastStep);
    let selected = "";
    let workValue = "";
    let feedback = null;
    let correctCount = 0;

    async function check(question) {
      feedback = await api("gradePractice", {
        questionId: question.id,
        selectedOption: selected,
        workValue: parseWorkValue(workValue),
      });
      if (feedback.correct) correctCount += 1;
    }
    async function next() {
      const question = lesson.questions[step - 2];
      if (question && !feedback) return Pitaya.run(ctx, () => check(question));

      if (step === lastStep) {
        const finished = await Pitaya.run(ctx, () =>
          api("saveLessonProgress", {
            lessonId: lesson.id,
            currentStep: lastStep + 1,
            status: "completed",
            score: Math.round((correctCount / Math.max(1, lesson.questions.length)) * 100),
          }),
        );
        if (finished) Pitaya.go("conclusao.html", { licao: lessonId });
        return;
      }
      await Pitaya.run(ctx, async () => {
        await api("saveLessonProgress", {
          lessonId: lesson.id,
          currentStep: step + 1,
          status: "in_progress",
        });
        step += 1;
        selected = "";
        workValue = "";
        feedback = null;
      });
    }

    return () => {
      const questionIndex = step - 2;
      const question = lesson.questions[questionIndex];
      const needsValue =
        question &&
        question.workProduct &&
        selected !== "D" &&
        parseWorkValue(workValue) === undefined;
      return {
        eyebrow: lesson.aiGenerated
          ? t(
              "Explicação personalizada por IA · conteúdo revisado",
              "AI-personalized explanation · reviewed content",
            )
          : t("Conteúdo educacional revisado", "Reviewed educational content"),
        title: local(assignment ? blueprint.title : lesson.title),
        description: local(assignment ? blueprint.summary : lesson.objective),
        competencyId: lesson.competencyId,
        steps: Array.from({ length: lastStep + 1 }, (_, key) => ({ key, reached: key <= step })),

        introStep: step === 0,
        relevance: local(assignment ? assignment.deliverable : lesson.relevance),
        explanation: assignment
          ? t(
              "Suas decisões precisam atender aos critérios da gerente e permitir uma conferência independente. Consulte a planilha e os conhecimentos necessários antes de avançar.",
              "Your decisions must meet the manager’s criteria and allow independent checking. Review the sheet and background knowledge before proceeding.",
            )
          : local(lesson.explanation),

        demoStep: step === 1,
        demonstration: (assignment ? assignment.background : lesson.demonstrationSteps).map(
          (item, index) => ({ key: index, number: index + 1, text: local(item) }),
        ),

        question,
        practiceLabel: assignment
          ? `${t("Etapa da tarefa", "Assignment stage")} ${questionIndex + 1} / ${lesson.questions.length}`
          : questionIndex === 0
            ? t("Prática visual guiada", "Guided visual practice")
            : t("Prática em uma situação de trabalho", "Workplace scenario practice"),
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
        locked: ctx.busy || Boolean(feedback),
        feedback,
        correct: feedback && feedback.correct,
        feedbackTitle:
          feedback && feedback.correct
            ? t("Isso mesmo!", "That’s right!")
            : t("Vamos entender esta opção.", "Let’s understand this option."),
        feedbackText: feedback && local(feedback.explanation),

        cannotContinue: ctx.busy || Boolean(question && (!selected || needsValue)),
        next,
        nextLabel: ctx.busy
          ? t("Salvando…", "Saving…")
          : question && !feedback
            ? t("Verificar resposta", "Check answer")
            : step === lastStep
              ? t("Concluir lição", "Complete lesson")
              : t("Continuar", "Continue"),
        failed: ctx.failed,
      };
    };
  },
});
