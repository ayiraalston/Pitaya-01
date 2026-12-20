Pitaya.page({
  setup: () => () => {
    const { t, local, demo } = Pitaya;
    const finished = demo.results().every(r => r.answered === 2);
    const plan = finished ? demo.plan() : [];
    return {
      description: !finished
        ? t("Conclua o diagnóstico para ver suas lições.", "Finish the diagnostic to see your lessons.")
        : plan.length
          ? t("Você vai praticar os temas com menos de dois acertos.", "Practice the topics where you got fewer than two correct.")
          : t("Você demonstrou as três competências. Escolha outro tema para continuar.", "You demonstrated all three skills. Choose another topic to continue."),
      quiz: () => { if (finished) demo.resetQuiz(); Pitaya.go("diagnostico.html"); },
      quizLabel: finished ? t("Refazer diagnóstico", "Retake diagnostic") : t("Continuar diagnóstico", "Continue diagnostic"),
      lessons: plan.map(({ lessonId: id, correct }) => {
        const lesson = demo.blueprint(id);
        const done = demo.completed.includes(id);
        return {
          key: id, duration: lesson.duration, done, title: local(lesson.title),
          summary: local(lesson.summary),
          reason: t(`Você acertou ${correct} de 2 perguntas sobre este tema.`, `You answered ${correct} of 2 questions correctly on this topic.`),
          url: Pitaya.url("licao.html", { id }),
          buttonLabel: done ? t("Revisar", "Review") : t("Abrir lição", "Open lesson"),
        };
      }),
    };
  },
});
