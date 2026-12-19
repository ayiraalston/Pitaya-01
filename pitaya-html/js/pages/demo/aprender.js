// Marlene's lessons.
Pitaya.page({
  setup: () => () => {
    const { t, local, demo } = Pitaya;
    return {
      lessons: demo.profile.lessonIds.map((id) => {
        const lesson = PitayaData.getBlueprint(id);
        const done = demo.completed.includes(id);
        return {
          key: id,
          duration: lesson.duration,
          done,
          title: local(lesson.title),
          summary: local(lesson.summary),
          url: Pitaya.url("licao.html", { id }),
          buttonLabel: done ? t("Revisar", "Review") : t("Abrir lição", "Open lesson"),
        };
      }),
    };
  },
});
