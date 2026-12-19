// Signed-in home.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup: (ctx, data) => () => {
    const { t, local } = Pitaya;
    const { getBlueprint, demoJobs } = PitayaData;
    const path = data.learningPath;
    const lesson = getBlueprint(path ? path.lessonIds[0] : "lesson-eml-forward");
    const completed = data.progress.filter((item) => item.status === "completed").length;
    return {
      greeting: `${t("Olá", "Hello")}, ${data.profile ? data.profile.preferredName : ""}!`,
      stage: data.credentials.length ? 4 : completed ? 3 : path ? 2 : 1,
      lessonTitle: local(lesson.title),
      lessonSummary: local(lesson.summary),
      duration: lesson.duration,
      nextUrl: path ? "aprender.html" : "trilha.html",
      nextLabel: path
        ? t("Continuar aprendendo", "Continue learning")
        : t("Criar minha trilha", "Create my pathway"),
      completed,
      credentialCount: data.credentials.length,
      jobCount: demoJobs.length,
    };
  },
});
