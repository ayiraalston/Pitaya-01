Pitaya.page({
  setup: () => () => {
    const { prefs, demo, setPreferences } = Pitaya;
    const set = key => event => setPreferences({ [key]: event.target.checked });
    return {
      name: demo.profile.name,
      highContrast: prefs.highContrast,
      reducedMotion: prefs.reducedMotion,
      lowBandwidth: prefs.lowBandwidth,
      setHighContrast: set("highContrast"),
      setReducedMotion: set("reducedMotion"),
      setLowBandwidth: set("lowBandwidth"),
    };
  },
});
