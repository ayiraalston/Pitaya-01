// Profile, accessibility, optional details, content feedback and account deletion.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    const { t, local, api, prefs, setPreferences } = Pitaya;
    const profile = data.profile || { preferredName: "", ageRange: "" };
    let name = profile.preferredName;
    let age = profile.ageRange || "";
    let saved = false;
    let feedback = "";
    let feedbackSent = false;
    const sending = { update: () => ctx.update() }; // Feedback has its own busy state.

    // Optional questions: each one opens on its own, and choosing the same answer again clears it.
    const details = { ...data.questionnaire };
    const savingDetails = { update: () => ctx.update() };
    let detailsSaved = false;
    let toLearn = data.questionnaire.toLearn || [];
    const removeSkill = (skillId) =>
      Pitaya.run(savingDetails, async () => {
        ({ toLearn } = await api("setSkillToLearn", { skillId, wanted: false }));
      });
    async function saveDetails() {
      detailsSaved = false;
      const answers = Object.fromEntries(
        PitayaData.profileQuestions.map(({ id }) => [id, details[id] || []]),
      );
      detailsSaved = await Pitaya.run(savingDetails, () => api("saveProfileAnswers", { answers }));
      ctx.update();
    }
    const detailView = (question) => {
      const selected = details[question.id] || [];
      const labels = question.options.filter((option) => selected.includes(option.id));
      return {
        key: question.id,
        question,
        selected,
        compact: true,
        title: local(question.title),
        answer: labels.length
          ? labels.map((option) => local(option.label)).join(", ")
          : t("Sem resposta", "No answer"),
        choose: (ids) => {
          details[question.id] = ids;
          detailsSaved = false;
          ctx.update();
        },
      };
    };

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
      details: PitayaData.profileQuestions.map(detailView),
      saveDetails,
      savingDetails: savingDetails.busy,
      detailsSaved,
      detailsFailed: savingDetails.failed,
      detailsLabel: savingDetails.busy
        ? t("Salvando…", "Saving…")
        : t("Salvar detalhes", "Save details"),
      feedback,
      setFeedback: (event) => (feedback = event.target.value),
      sendFeedback,
      sendingFeedback: sending.busy,
      feedbackSent,
      deleteAccount,
      signOut: Pitaya.auth.signOut,
      nothingToLearn: toLearn.length === 0,
      toLearn: toLearn.map((id) => ({
        key: id,
        name: local(PitayaData.getCompetency(id).name),
        remove: () => removeSkill(id),
      })),
    });
  },
});
