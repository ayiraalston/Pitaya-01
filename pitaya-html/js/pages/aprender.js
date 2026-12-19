// Lessons in the learner's pathway.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup: (ctx, data) => () => {
    const { t, local } = Pitaya;
    const { getBlueprint, getCompetency } = PitayaData;
    const path = data.learningPath;
    if (!path) return { hasPath: false };
    return {
      hasPath: true,
      pathTitle: t(path.title, path.titleEn),
      pathSummary: t(path.summary, path.summaryEn),
      pathSource: t("Trilha baseada nas competências da sua área e no diagnóstico.",
        "Based on the skills required in your field and your diagnostic results."),
      lessons: path.lessonIds
        .map((id) => getBlueprint(id))
        .filter(Boolean)
        .map((lesson, index) => {
          const done = data.progress.some(
            (item) => item.status === "completed" && item.competencyId === lesson.competencyId,
          );
          return {
            key: lesson.id,
            category: local(getCompetency(lesson.competencyId).category),
            done,
            title: local(lesson.title),
            why: local(path.recommendations[index].why),
            summary: local(lesson.summary),
            duration: lesson.duration,
            url: Pitaya.url("licao.html", { id: lesson.id }),
            buttonLabel: done
              ? t("Revisar lição", "Review lesson")
              : index === 0
                ? t("Começar primeira lição", "Start first lesson")
                : t("Abrir lição", "Open lesson"),
          };
        }),
    };
  },
});
