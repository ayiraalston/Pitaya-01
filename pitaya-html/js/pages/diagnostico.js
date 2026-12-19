// Adaptive diagnostic. The server chooses and grades every question.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getOrStartDiagnostic"),
  setup(ctx, state) {
    const { t } = Pitaya;
    let started = false;
    let selected = "";

    async function next() {
      const worked = await Pitaya.run(ctx, async () => {
        state = await Pitaya.api("submitDiagnosticResponse", {
          attemptId: state.attemptId,
          questionId: state.question.id,
          selectedOption: selected,
        });
        selected = "";
      });
      if (worked && state.status === "completed") Pitaya.go("resultados.html");
    }

    return () => {
      const completed = state.status === "completed";
      const number = state.currentIndex + 1;
      return {
        completed,
        instructions: !completed && !started,
        asking: !completed && started,
        continueLabel: t("Confirmar e continuar", "Confirm and continue"),
        start: () => {
          started = true;
          ctx.update();
        },
        number,
        total: state.total,
        progress: `width: ${(number / state.total) * 100}%`,
        question: state.question,
        selected,
        select: (id) => {
          selected = id;
          ctx.update();
        },
        busy: ctx.busy,
        failed: ctx.failed,
        cannotContinue: !selected || ctx.busy,
        next,
        nextLabel: ctx.busy
          ? t("Salvando…", "Saving…")
          : t("Confirmar e continuar", "Confirm and continue"),
      };
    };
  },
});
