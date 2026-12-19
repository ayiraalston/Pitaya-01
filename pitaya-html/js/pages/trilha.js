// Create or review the personalized pathway.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    const { t, local } = Pitaya;
    const path = data.learningPath;

    async function generate() {
      if (await Pitaya.run(ctx, () => Pitaya.api("generateLearningPath"))) Pitaya.go("inicio.html");
    }

    return () => ({
      hasPath: Boolean(path),
      ...(path && {
        pathTitle: t(path.title, path.titleEn),
        pathSummary: t(path.summary, path.summaryEn),
        lessons: path.lessonIds
          .map((id) => PitayaData.getBlueprint(id))
          .filter(Boolean)
          .map((lesson, index) => ({
            key: lesson.id,
            number: index + 1,
            title: local(lesson.title),
            why: local(path.recommendations[index].why),
          })),
      }),
      busy: ctx.busy,
      failed: ctx.failed,
      generate,
      buttonLabel: ctx.busy
        ? t("Preparando sua trilha…", "Preparing your pathway…")
        : t("Gerar minha trilha", "Generate my pathway"),
    });
  },
});
