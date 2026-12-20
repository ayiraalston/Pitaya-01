Pitaya.page({
  setup: () => () => {
    const { t, local, demo } = Pitaya;
    const { profile, completed } = demo;
    const finished = demo.results().every(r => r.answered === 2);
    const plan = finished ? demo.plan() : [];
    const next = plan.find(r => !completed.includes(r.lessonId));
    const lesson = next && demo.blueprint(next.lessonId);
    return {
      name: profile.name,
      stage: completed.length > 1 ? 3 : profile.stage,
      pathway: t("Sua trilha", "Your pathway"),
      hasLesson: Boolean(lesson),
      lessonTitle: lesson ? local(lesson.title) : !finished
        ? t("Diagnóstico", "Diagnostic") : t("Etapa concluída", "Stage complete"),
      lessonSummary: lesson ? local(lesson.summary) : !finished
        ? t("Responda às perguntas para receber suas lições.", "Answer the questions to get your lessons.")
        : plan.length ? t("Você concluiu as lições recomendadas.", "You completed the recommended lessons.")
        : t("Você demonstrou as três competências.", "You demonstrated all three skills."),
      duration: lesson?.duration,
      lessonUrl: lesson ? Pitaya.url("licao.html", { id: lesson.id }) : finished ? "aprender.html" : "diagnostico.html",
      startLabel: lesson ? t("Abrir lição", "Open lesson") : finished
        ? t("Ver trilha", "View pathway") : t("Continuar diagnóstico", "Continue diagnostic"),
      lessonCount: plan.length,
      lessonLabel: plan.length === 1 ? t("lição personalizada", "personalized lesson")
        : t("lições personalizadas", "personalized lessons"),
      completedCount: completed.length,
    };
  },
});
