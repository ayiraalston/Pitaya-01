// Resume a partially completed browser-only diagnostic.
Pitaya.page({
  setup(ctx) {
    const { t, local, demo } = Pitaya;
    const questions = demo.queue;
    let index = questions.findIndex(q => !demo.responses[q.id]);
    if (index < 0) index = questions.length;
    let started = index > 0;
    let selected = "";

    function next() {
      if (!selected || !questions[index]) return;
      demo.responses[questions[index].id] = selected;
      demo.save();
      index++;
      selected = "";
      ctx.update();
    }
    function retry() {
      demo.resetQuiz();
      index = 0;
      selected = "";
      ctx.update();
    }
    return () => {
      const finished = index === questions.length;
      const results = demo.results();
      const labels = id => PitayaData.onboardingQuestions.find(item => item.id === id).options
        .filter(o => demo.answers[id].includes(o.id)).map(o => local(o.label)).join(" · ");
      return {
        instructions: !started,
        asking: started && !finished,
        finished,
        transfer: demo.answers.q4.some(id => ["customer", "retail", "food"].includes(id))
          ? t("Atender no balcão ajuda a ouvir o cliente e responder pelo chat.", "Counter service helps you listen to customers and respond in chat.")
          : demo.answers.q4.some(id => ["finance", "admin"].includes(id))
            ? t("Conferir documentos no escritório ajuda a revisar valores e destinatários antes de enviar um arquivo.", "Checking office paperwork helps you review amounts and recipients before sending a file.")
            : "",
        tools: labels("q6"),
        experience: labels("q4"),
        selectedTopic: labels("q7"),
        continueLabel: t("Continuar", "Continue"),
        start: () => { started = true; ctx.update(); },
        number: index + 1,
        total: questions.length,
        question: questions[index],
        selected,
        select: id => { selected = id; ctx.update(); },
        cannotContinue: !selected,
        next, retry,
        correct: results.reduce((total, r) => total + r.correct, 0),
        results: results.map(r => ({
          key: r.skillId,
          label: local(r.name) + " · " + r.correct + "/2 · " + (r.demonstrated
            ? t("Demonstrada", "Demonstrated") : t("Praticar", "Practice")),
        })),
      };
    };
  },
});
