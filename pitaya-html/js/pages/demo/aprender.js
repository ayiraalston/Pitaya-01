Pitaya.page({
  setup: ctx => () => {
    const { t, local, demo } = Pitaya;
    const finished = demo.results().every(r => r.answered === 2);
    const plan = demo.plan();
    const preferred = PitayaData.topicSkills[demo.answers.q7[0]];
    const demonstrated = finished && demo.demonstrated().includes(preferred);
    return {
      skipped: demonstrated && t(
        `Você já demonstrou “${local(PitayaData.getCompetency(preferred).name)}” com dois acertos. Pulamos essa lição.`,
        `You demonstrated “${local(PitayaData.getCompetency(preferred).name)}” with two correct answers. We skipped that lesson.`),
      description: plan.some(item => item.fromJob)
        ? t("Sua trilha inclui competências escolhidas nas vagas.", "Your pathway includes skills you chose from job ads.")
        : !finished
        ? t("Conclua o diagnóstico para ver suas lições.", "Finish the diagnostic to see your lessons.")
        : plan.length
          ? t("Você vai praticar os temas com menos de dois acertos.", "Practice the topics where you got fewer than two correct.")
          : t("Você demonstrou as três competências. Escolha outro tema para continuar.", "You demonstrated all three skills. Choose another topic to continue."),
      quiz: () => { if (finished) demo.resetQuiz(); Pitaya.go("diagnostico.html"); },
      finished,
      quizLabel: !demo.configured ? t("Escolher meus objetivos", "Choose my goals")
        : !demo.started ? t("Iniciar diagnóstico", "Start diagnostic") : finished ? t("Refazer diagnóstico", "Retake diagnostic") : t("Continuar diagnóstico", "Continue diagnostic"),
      lessons: plan.map(({ lessonId: id, correct, fromJob, preferred }) => {
        const lesson = demo.blueprint(id);
        const done = demo.completed.includes(id);
        return {
          fromJob,
          remove: () => { demo.setSkillToLearn(lesson.competencyId, false); ctx.update(); },
          key: id, duration: lesson.duration, done, title: local(lesson.title),
          summary: local(lesson.summary),
          reason: fromJob ? t("Você escolheu esta competência em uma vaga.", "You chose this skill from a job ad.")
            : preferred ? t(`Você escolheu este tema primeiro e acertou ${correct} de 2 perguntas.`, `You picked this topic first and answered ${correct} of 2 correctly.`)
            : t(`Você acertou ${correct} de 2 perguntas sobre este tema.`, `You answered ${correct} of 2 questions correctly on this topic.`),
          url: Pitaya.url("licao.html", { id }),
          buttonLabel: done ? t("Revisar", "Review") : t("Abrir lição", "Open lesson"),
        };
      }),
    };
  },
});
