// Interactive demo garden: click any flower to inspect learned, not-yet-learned, and what is left to bloom.
Pitaya.page({
  setup(ctx) {
    const { t, local } = Pitaya;
    const { gardenAreas, gardenAreaProgress, getBlueprint, getCompetency } = PitayaData;
    let selectedId = gardenAreas[0] ? gardenAreas[0].id : "";

    return () => {
      const completedCompetencyIds = Pitaya.demo.completed
        .map((id) => getBlueprint(id))
        .filter(Boolean)
        .map((bp) => bp.competencyId);
      const completedSet = new Set(completedCompetencyIds);

      const stageNames = {
        0: t("Semente / Raiz", "Seed / Root"),
        1: t("Caule", "Stem"),
        2: t("Botão", "Bud"),
        3: t("Flor", "Flower"),
        4: t("Fruto (Pitaya)", "Fruit (Pitaya)"),
      };

      // Stage grows strictly from how many competencies the learner completed in this area:
      // 0 = seeds/root, 1 = stem, 2 = bud, 3 = flower, 4+ (or all) = Pitaya fruit.
      const stageForCount = (done, total) => {
        if (done <= 0) return 0;
        if (total > 0 && done >= total) return 4;
        return Math.min(4, done);
      };

      const areas = gardenAreas.map((area) => {
        const total = area.competencyIds.length;
        const doneCount = area.competencyIds.filter((id) => completedSet.has(id)).length;
        const stage = stageForCount(doneCount, total);
        return {
          key: area.id,
          id: area.id,
          name: local(area.name),
          stage,
          stageName: stageNames[stage] || stageNames[0],
          selected: area.id === selectedId,
          progressLabel:
            total > 0
              ? t(
                  `${stageNames[stage]} · ${doneCount} de ${total}`,
                  `${stageNames[stage]} · ${doneCount} of ${total}`,
                )
              : t(`${stageNames[stage]} · 0 concluídas`, `${stageNames[stage]} · 0 completed`),
          select: () => {
            selectedId = area.id;
            ctx.update();
          },
        };
      });

      const current = gardenAreas.find((a) => a.id === selectedId) || gardenAreas[0];
      const currentMeta = areas.find((a) => a.id === current.id);
      const competencies = current.competencyIds.map((id) => getCompetency(id)).filter(Boolean);

      const learnedItems = competencies
        .filter((c) => completedSet.has(c.id))
        .map((c) => ({ key: c.id, label: `${local(c.name)} (${c.id})` }));

      const pendingCompetencies = competencies.filter((c) => !completedSet.has(c.id));
      const pendingItems = pendingCompetencies.map((c) => {
        const bp = getBlueprint(c.id);
        return {
          key: c.id,
          label: `${local(c.name)} (${c.id}) — ${c.duration} min`,
          lessonUrl: bp ? Pitaya.url("licao.html", { id: bp.id }) : "",
        };
      });

      const nextPendingWithLesson = pendingItems.find((item) => item.lessonUrl);
      const totalMinutesLeft = pendingCompetencies.reduce((sum, c) => sum + (c.duration || 12), 0);

      let remainingSummary;
      if (competencies.length === 0) {
        remainingSummary = t(
          "Esta área de Ferramentas de IA está crescendo: você já pode praticar gerando questões personalizadas nas lições e montando seu currículo pronto para ATS.",
          "This AI Tools area is growing: you can already practice with AI-generated lesson questions and build your ATS-ready résumé.",
        );
      } else if (pendingCompetencies.length === 0) {
        remainingSummary = t(
          "Parabéns! Esta flor floresceu por completo. Você pode gerar seu currículo ATS com todas essas competências.",
          "Congratulations! This plant has fully bloomed. You can generate your ATS résumé with all these competencies.",
        );
      } else {
        remainingSummary = t(
          `Faltam ${pendingCompetencies.length} competência(s) (~${totalMinutesLeft} minutos no total) para esta área florescer por completo.`,
          `${pendingCompetencies.length} competency(ies) left (~${totalMinutesLeft} minutes total) for this area to bloom completely.`,
        );
      }

      return {
        areas,
        selectedArea: Boolean(current),
        selectedName: local(current.name),
        selectedStageLabel: t(
          `Estágio ${currentMeta.stage} de 4 · ${currentMeta.progressLabel}`,
          `Stage ${currentMeta.stage} of 4 · ${currentMeta.progressLabel}`,
        ),
        learnedItems,
        noLearned: learnedItems.length === 0,
        pendingItems,
        noPending: pendingItems.length === 0 && competencies.length > 0,
        remainingSummary,
        nextLessonUrl: nextPendingWithLesson ? nextPendingWithLesson.lessonUrl : "",
        nextLessonLabel: t("Estudar próxima competência", "Study next competency"),
      };
    };
  },
});
