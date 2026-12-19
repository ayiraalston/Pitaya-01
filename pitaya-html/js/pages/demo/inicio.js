// Demo home.
Pitaya.page({
  setup: () => () => {
    const { t, local, demo } = Pitaya;
    const { profile, completed } = demo;
    const nextId =
      profile.lessonIds.find((id) => !completed.includes(id)) || profile.lessonIds[0];
    const lesson = PitayaData.getBlueprint(nextId);
    return {
      name: profile.name,
      stage: completed.length > 1 ? 3 : profile.stage,
      pathway: t(profile.pathway, profile.pathwayEn),
      lessonTitle: local(lesson.title),
      lessonSummary: local(lesson.summary),
      duration: lesson.duration,
      lessonUrl: Pitaya.url("licao.html", { id: lesson.id }),
      startLabel: completed.length
        ? t("Continuar aprendendo", "Continue learning")
        : t("Começar primeira lição", "Start first lesson"),
      lessonCount: profile.lessonIds.length,
      completedCount: completed.length,
    };
  },
});
