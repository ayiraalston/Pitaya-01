// Demo lesson finished.
Pitaya.page({
  setup: () => () => {
    const lesson = Pitaya.demo.lesson();
    return {
      lessonTitle: Pitaya.local(lesson.title),
      hasAssessment: lesson.hasAssessment,
      assessmentUrl: Pitaya.url("avaliacao.html", { id: lesson.id }),
    };
  },
});
