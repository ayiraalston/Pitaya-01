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
      pathSource: path.aiGenerated
        ? t(
            "Personalizada por IA com competências revisadas.",
            "AI-personalized using reviewed competencies.",
          )
        : t(
            "Trilha curada de contingência; a IA não estava disponível.",
            "Reviewed fallback pathway; AI was unavailable.",
          ),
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
