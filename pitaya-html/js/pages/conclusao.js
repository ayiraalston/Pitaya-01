// Lesson finished: conclusao.html?licao=lesson-eml-forward
Pitaya.page({
  account: true,
  setup: () => () => {
    const { t, local } = Pitaya;
    const lesson = PitayaData.getBlueprint(Pitaya.param("licao"));
    return {
      message: lesson
        ? t(
            `Você concluiu “${lesson.title.pt}”. Seu progresso foi salvo e sua planta cresceu — sem pressa e sem comparação.`,
            `You completed “${local(lesson.title)}”. Your progress was saved and your plant grew — at your pace, with no comparison.`,
          )
        : t(
            "Sua lição foi concluída e o progresso foi salvo.",
            "Your lesson is complete and progress was saved.",
          ),
      hasAssessment: Boolean(lesson && lesson.hasAssessment),
      assessmentUrl:
        lesson && Pitaya.url("avaliacao.html", { competencia: lesson.competencyId }),
    };
  },
});
