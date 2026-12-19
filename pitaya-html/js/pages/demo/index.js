// Demo entrance: Marlene's ready-made profile.
Pitaya.page({
  setup: () => () => {
    const { t, local, demo } = Pitaya;
    const { demoProfiles, getBlueprint } = PitayaData;
    return {
      profiles: demoProfiles.map((profile) => ({
        key: profile.id,
        name: profile.name,
        pathway: t(profile.pathway, profile.pathwayEn),
        role: t(profile.role, profile.roleEn),
        description: t(profile.description, profile.descriptionEn),
        lessonTitles: profile.lessonIds.map((id) => local(getBlueprint(id).title)).join(" · "),
        enter: (event) => {
          event.preventDefault();
          demo.start(profile);
          Pitaya.go("questionario.html");
        },
      })),
    };
  },
});
