// Signed-in home.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup: (ctx, data) => () => {
    const { t, local } = Pitaya;
    const { getBlueprint, demoJobs } = PitayaData;
    const path = data.learningPath;
    const finished = data.progress.filter(item => item.status === "completed");
    const completed = finished.length;
    const next = path?.recommendations.find(item =>
      !finished.some(row => row.competencyId === item.skillId));
    const lesson = next && getBlueprint(next.lessonId);
    const summary = next ? local(next.why)
      : path?.lessonIds.length ? t("Você concluiu as lições da trilha.", "You completed the lessons in this pathway.")
      : path ? t(path.summary, path.summaryEn) : t("Veja suas recomendações.", "See your recommendations.");
    return {
      greeting: `${t("Olá", "Hello")}, ${data.profile ? data.profile.preferredName : ""}!`,
      stage: data.credentials.length ? 4 : completed ? 3 : path ? 2 : 1,
      hasLesson: Boolean(lesson),
      lessonTitle: lesson ? local(lesson.title) : t("Sua trilha", "Your pathway"),
      lessonSummary: summary,
      duration: lesson?.duration,
      nextUrl: path ? "aprender.html" : "trilha.html",
      nextLabel: path && !lesson ? t("Ver trilha", "View pathway") : path
        ? t("Continuar aprendendo", "Continue learning")
        : t("Criar minha trilha", "Create my pathway"),
      completed,
      credentialCount: data.credentials.length,
      jobCount: demoJobs.length,
    };
  },
});
