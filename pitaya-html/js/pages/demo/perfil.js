// Demo profile and accessibility preferences.
Pitaya.page({
  setup: (ctx) => () => {
    const { t, local, prefs, demo, setPreferences } = Pitaya;
    const { profile } = demo;
    const set = (key) => (event) => setPreferences({ [key]: event.target.checked });
    return {
      name: profile.name,
      description: t(profile.description, profile.descriptionEn),
      highContrast: prefs.highContrast,
      reducedMotion: prefs.reducedMotion,
      lowBandwidth: prefs.lowBandwidth,
      setHighContrast: set("highContrast"),
      setReducedMotion: set("reducedMotion"),
      setLowBandwidth: set("lowBandwidth"),
      restart: demo.restart,
      nothingToLearn: demo.toLearn.length === 0,
      toLearn: demo.toLearn.map((id) => ({
        key: id,
        name: local(PitayaData.getCompetency(id).name),
        remove: () => {
          demo.setSkillToLearn(id, false);
          ctx.update();
        },
      })),
    };
  },
});
