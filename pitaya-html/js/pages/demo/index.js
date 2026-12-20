// Demo entrance: Marlene's ready-made profile.
Pitaya.page({
  setup: () => () => {
    const { t, demo } = Pitaya;
    const { demoProfiles } = PitayaData;
    return {
      profiles: demoProfiles.map((profile) => ({
        key: profile.id,
        name: profile.name,
        pathway: t(profile.pathway, profile.pathwayEn),
        role: t(profile.role, profile.roleEn),
        description: t(profile.description, profile.descriptionEn),
        enter: (event) => {
          event.preventDefault();
          demo.start(profile);
          Pitaya.go("questionario.html");
        },
      })),
    };
  },
});
