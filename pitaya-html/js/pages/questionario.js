// Onboarding: only the questions that change the recommendations, one per screen.
// The other questions are optional and live in the profile.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    const { t } = Pitaya;
    const questions = PitayaData.onboardingQuestions;
    const answers = { ...data.questionnaire };
    let index = 0;
    let saved = false;

    function show(number) {
      Pitaya.stopSpeaking();
      index = number;
      ctx.update();
      scrollTo(0, 0);
    }
    const save = (completed) =>
      Pitaya.run(ctx, async () => {
        await Pitaya.api("saveQuestionnaire", { answers, completed });
        saved = true;
      });
    async function next() {
      const last = index === questions.length - 1;
      if (!(await save(last))) return;
      if (last) return Pitaya.go("diagnostico.html");
      show(index + 1);
    }

    return () => {
      const question = questions[index];
      const selected = answers[question.id] || [];
      const number = index + 1;
      return {
        question,
        selected,
        choose: (ids) => {
          answers[question.id] = ids;
          saved = false;
          ctx.update();
        },
        number,
        total: questions.length,
        progress: `width: ${(number / questions.length) * 100}%`,
        failed: ctx.failed,
        saved,
        busy: ctx.busy,
        cannotGoBack: index === 0 || ctx.busy,
        cannotContinue: selected.length === 0 || ctx.busy,
        back: () => show(index - 1),
        next,
        nextLabel: ctx.busy
          ? t("Salvando…", "Saving…")
          : number === questions.length
            ? t("Salvar e ir ao diagnóstico", "Save and go to the diagnostic")
            : t("Salvar e continuar", "Save and continue"),
        saveForLater: () => save(false),
      };
    };
  },
});
