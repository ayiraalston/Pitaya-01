Pitaya.page({
  setup(ctx) {
    const practice = Pitaya.practicePanel(ctx);
    return () => {
      const { t, local, demo } = Pitaya;
      const { profile, completed } = demo;
      const finished = demo.results().every(r => r.answered === 2);
      const plan = demo.plan();
      const next = plan.find(r => !completed.includes(r.lessonId));
      const lesson = next && demo.blueprint(next.lessonId);
      return {
        practicePanel: practice(),
        name: profile.name,
        pathway: t("Sua trilha", "Your pathway"),
        hasLesson: Boolean(lesson),
        lessonTitle: lesson ? local(lesson.title) : !finished
          ? t("Diagnóstico", "Diagnostic") : t("Etapa concluída", "Stage complete"),
        lessonSummary: lesson ? local(lesson.summary) : !finished
          ? t("Responda às perguntas para receber suas lições.", "Answer the questions to get your lessons.")
          : plan.length ? t("Você concluiu as lições recomendadas.", "You completed the recommended lessons.")
          : t("Você demonstrou as três competências.", "You demonstrated all three skills."),
        duration: lesson?.duration,
        lessonUrl: !demo.configured ? "questionario.html" : lesson ? Pitaya.url("licao.html", { id: lesson.id }) : finished ? "aprender.html" : "diagnostico.html",
        startLabel: !demo.configured ? t("Escolher meus objetivos", "Choose my goals")
          : !demo.started && !lesson ? t("Iniciar diagnóstico", "Start diagnostic") : lesson ? t("Abrir lição", "Open lesson") : finished
          ? t("Ver trilha", "View pathway") : t("Continuar diagnóstico", "Continue diagnostic"),
        showProgress: finished || completed.length > 0 || plan.length > 0,
        lessonCount: plan.length,
        lessonLabel: plan.length === 1 ? t("lição personalizada", "personalized lesson")
          : t("lições personalizadas", "personalized lessons"),
        completedCount: completed.length,
      };
    };
  },
});
