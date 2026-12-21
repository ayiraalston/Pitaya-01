// Details for a current Gupy posting.
Pitaya.page({
  account: true,
  setup(ctx) {
    let draft, summary;
    const create = useAI => Pitaya.run(ctx, async () => {
      const language = Pitaya.prefs.language;
      const result = await Pitaya.api("resumeDraft", { jobId: Pitaya.param("id"), language, useAI });
      draft = { ...result, language };
      summary = result.summary;
    });
    return () => {
      const { currentJobs, jobForLanguage } = PitayaData;
      const original = currentJobs().find((job) => job.id === Pitaya.param("id"));
      if (!original) return { found: false };
      const job = jobForLanguage(original, Pitaya.prefs.language);
      const keywords = encodeURIComponent(`${original.title} São Paulo`);
      return {
        found: true,
        createDraft: () => create(false),
        tailor: () => create(true),
        waiting: ctx.busy,
        hasDraft: draft?.language === Pitaya.prefs.language,
        summary,
        editSummary: event => { summary = event.target.value; },
        draftSkills: draft?.skills.map(item => ({ key: item.id, label: item.label })) || [],
        draftSource: draft?.aiSelected
          ? Pitaya.t("Competências ordenadas com IA.", "Skills ranked with AI.")
          : Pitaya.t("Resumo preparado com os dados do perfil.", "Summary prepared from your profile."),
        title: job.title,
        description: job.company,
        location: job.location,
        workMode: job.workMode,
        employmentType: job.employmentType,
        text: job.description,
        skills: job.requiredSkills.map((name) => ({ key: name, name })),
        applicationUrl: job.applicationUrl,
        glassdoorUrl: `https://www.glassdoor.com.br/Vaga/index.htm?query=${keywords}`,
        source: job.source,
      };
    };
  },
});
