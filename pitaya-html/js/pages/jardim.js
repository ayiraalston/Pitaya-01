// Learning garden: one plant per skill area.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup: (ctx, data) => () => {
    const { t, local } = Pitaya;
    const { gardenAreas, gardenAreaProgress } = PitayaData;
    const completed = data.progress.filter((item) => item.status === "completed");
    const completedIds = completed.map((item) => item.competencyId);
    return {
      completed: completed.length,
      credentialCount: data.credentials.length,
      areas: gardenAreas.map((area) => {
        const { stage, credential, growing } = gardenAreaProgress(
          area,
          data.competencies,
          data.credentials,
          completedIds,
        );
        return {
          key: area.id,
          name: local(area.name),
          stage,
          status: credential
            ? t("Fruto: credencial", "Fruit: credential")
            : growing
              ? t("Crescendo com prática", "Growing with practice")
              : t("Nova semente", "New seed"),
        };
      }),
    };
  },
});
