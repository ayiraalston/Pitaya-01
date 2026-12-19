// Signed-in home.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup: (ctx, data) => () => {
    const { t, local } = Pitaya;
    const { getBlueprint, demoJobs } = PitayaData;
    const path = data.learningPath;
    const lesson = path && getBlueprint(path.lessonIds[0]);
    const completed = data.progress.filter((item) => item.status === "completed").length;
    return {
      greeting: `${t("Olá", "Hello")}, ${data.profile ? data.profile.preferredName : ""}!`,
      stage: data.credentials.length ? 4 : completed ? 3 : path ? 2 : 1,
      hasLesson: Boolean(lesson),
      lessonTitle: lesson ? local(lesson.title) : t("Sua trilha", "Your pathway"),
      lessonSummary: lesson ? local(path.recommendations[0].why) : path ? t(path.summary, path.summaryEn) : t("Veja suas recomendações.", "See your recommendations."),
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
