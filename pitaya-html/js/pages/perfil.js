// Profile, accessibility, content feedback and account deletion.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    const { t, api, prefs, setPreferences } = Pitaya;
    const profile = data.profile || { preferredName: "", ageRange: "" };
    let name = profile.preferredName;
    let age = profile.ageRange || "";
    let saved = false;
    let feedback = "";
    let feedbackSent = false;
    const sending = { update: () => ctx.update() }; // Feedback has its own busy state.

    async function save(event) {
      event.preventDefault();
      saved = false;
      saved = await Pitaya.run(ctx, () =>
        api("updateAccessibility", {
          preferredName: name,
          ageRange: age || null,
          language: prefs.language === "pt" ? "pt-BR" : "en",
          lowBandwidth: prefs.lowBandwidth,
          accessibility: {
            fontScale: prefs.fontScale,
            highContrast: prefs.highContrast,
            reducedMotion: prefs.reducedMotion,
            narrationRate: prefs.narrationRate,
          },
        }),
      );
      ctx.update();
    }
    async function sendFeedback(event) {
      event.preventDefault();
      feedbackSent = false;
      feedbackSent = await Pitaya.run(sending, () =>
        api("submitFeedback", { pageContext: "/perfil", message: feedback }),
      );
      if (feedbackSent) feedback = "";
      ctx.update();
    }
    async function deleteAccount() {
      const question = t(
        "Excluir sua conta apaga permanentemente seu perfil, respostas, progresso e credenciais. Deseja continuar?",
        "Deleting your account permanently removes your profile, answers, progress and credentials. Continue?",
      );
      if (!window.confirm(question)) return;
      const deleted = await Pitaya.run(ctx, () => api("deleteOwnAccount"));
      if (!deleted) return;
      await Pitaya.auth.client.signOut();
      location.replace("index.html");
    }
    const toggle = (key, pt, en) => ({
      key,
      label: t(pt, en),
      checked: prefs[key],
      change: (event) => setPreferences({ [key]: event.target.checked }),
    });

    return () => ({
      name,
      age,
      setName: (event) => {
        name = event.target.value;
        ctx.update();
      },
      setAge: (event) => (age = event.target.value),
      switches: [
        toggle("highContrast", "Alto contraste", "High contrast"),
        toggle("reducedMotion", "Reduzir animações e movimento", "Reduce animations and motion"),
        toggle("lowBandwidth", "Modo de internet limitada", "Low-bandwidth mode"),
      ],
      fontScale: prefs.fontScale,
      setFontScale: (event) => setPreferences({ fontScale: Number(event.target.value) }),
      narrationRate: prefs.narrationRate,
      setNarrationRate: (event) => setPreferences({ narrationRate: Number(event.target.value) }),
      language: prefs.language,
      setLanguage: (event) => setPreferences({ language: event.target.value }),
      save,
      saved,
      failed: ctx.failed,
      cannotSave: ctx.busy || name.trim().length < 2,
      saveLabel: ctx.busy
        ? t("Salvando…", "Saving…")
        : t("Salvar preferências", "Save preferences"),
      feedback,
      setFeedback: (event) => (feedback = event.target.value),
      sendFeedback,
      sendingFeedback: sending.busy,
      feedbackSent,
      deleteAccount,
    });
  },
});
