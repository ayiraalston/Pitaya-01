// Onboarding questionnaire, one question per screen.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    const { t, local } = Pitaya;
    const questions = PitayaData.questionnaireQuestions;
    const answers = { ...data.questionnaire };
    let index = 0;
    let saved = false;

    function choose(question, id) {
      const current = answers[question.id] || [];
      if (!question.multiple) answers[question.id] = [id];
      else if (current.includes(id)) answers[question.id] = current.filter((item) => item !== id);
      else answers[question.id] = [...current, id];
      saved = false;
      ctx.update();
    }
    const save = (completed) =>
      Pitaya.run(ctx, async () => {
        await Pitaya.api("saveQuestionnaire", { answers, completed });
        saved = true;
      });
    async function next() {
      const last = index === questions.length - 1;
      if (!(await save(last))) return;
      if (last) return Pitaya.go("triagem.html");
      index += 1;
      ctx.update();
    }

    return () => {
      const question = questions[index];
      const selected = answers[question.id] || [];
      const number = index + 1;
      return {
        number,
        total: questions.length,
        progress: `width: ${(number / questions.length) * 100}%`,
        title: local(question.title),
        hint: local(question.hint),
        instruction: question.multiple
          ? t("Escolha uma ou mais opções.", "Choose one or more options.")
          : t("Escolha uma opção.", "Choose one option."),
        options: question.options.map((option) => ({
          key: `${question.id}-${option.id}`,
          label: local(option.label),
          active: selected.includes(option.id),
          pressed: String(selected.includes(option.id)),
          choose: () => choose(question, option.id),
        })),
        narrate: () =>
          Pitaya.speak(
            `${local(question.title)}. ${question.options.map((item) => local(item.label)).join(". ")}`,
          ),
        failed: ctx.failed,
        saved,
        busy: ctx.busy,
        optional: !question.required,
        cannotGoBack: index === 0 || ctx.busy,
        cannotContinue: (question.required && selected.length === 0) || ctx.busy,
        back: () => {
          index -= 1;
          ctx.update();
        },
        next,
        nextLabel: ctx.busy
          ? t("Salvando…", "Saving…")
          : number === questions.length
            ? t("Concluir questionário", "Finish questionnaire")
            : t("Salvar e continuar", "Save and continue"),
        saveForLater: () => save(false),
      };
    };
  },
});
