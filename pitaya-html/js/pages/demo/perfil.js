// Demo profile and accessibility preferences.
Pitaya.page({
  setup: () => () => {
    const { t, prefs, demo, setPreferences } = Pitaya;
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
    };
  },
});
