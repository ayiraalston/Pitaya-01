// Demo garden.
Pitaya.page({
  setup: () => () => {
    const { gardenAreas, gardenAreaProgress, getBlueprint } = PitayaData;
    const completedIds = Pitaya.demo.completed.map((id) => getBlueprint(id).competencyId);
    return {
      areas: gardenAreas.map((area) => ({
        key: area.id,
        name: Pitaya.local(area.name),
        stage: gardenAreaProgress(area, [], [], completedIds).stage,
      })),
    };
  },
});
