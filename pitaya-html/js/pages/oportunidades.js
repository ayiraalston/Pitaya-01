// Job examples with search and saved jobs.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    const jobLocation = Pitaya.jobLocation(() => ctx.update());
    const { t } = Pitaya;
    const shown = data.competencies.filter(item => ["credential_earned", "demonstrated"].includes(item.status))
      .map(item => item.competencyId);
    const savedIds = new Set(data.savedJobs.map((job) => job.id));
    let term = Pitaya.param("q");
    let workMode = Pitaya.param("mode");
    let applied = { term, workMode };

    function search() {
      applied = { term, workMode };
      const url = Pitaya.url(location.pathname, { q: term, mode: workMode });
      try {
        history.replaceState(null, "", url); // The search stays in the address.
      } catch {
        /* no-op */
      }
      ctx.update();
    }
    const save = (jobId) =>
      Pitaya.run(ctx, async () => {
        await Pitaya.api("saveJob", { jobId });
        savedIds.add(jobId);
      });

    return () => {
      const wanted = applied.term.toLocaleLowerCase(Pitaya.locale());
      const jobs = PitayaData.matchOpportunities(shown, Pitaya.prefs.language, undefined, jobLocation)
        .filter(job => !applied.workMode || job.originalMode === applied.workMode)
        .filter((job) =>
          `${job.title} ${job.requiredSkills.join(" ")}`
            .toLocaleLowerCase(Pitaya.locale())
            .includes(wanted),
        );
      return {
        jobLocation,
        savedCount: PitayaData.currentJobs().filter(job => savedIds.has(job.id)).length,
        term,
        workMode,
        setTerm: (event) => (term = event.target.value),
        setWorkMode: (event) => (workMode = event.target.value),
        search: (event) => {
          event.preventDefault();
          search();
        },
        clear: () => {
          term = workMode = "";
          search();
        },
        empty: jobs.length === 0,
        jobs: jobs.map((job) => {
          const saved = savedIds.has(job.id);
          return {
            key: job.id,
            title: job.title,
            company: job.company,
            location: job.location,
            workMode: job.workMode,
            employmentType: job.employmentType,
            matched: job.matchedCompetencies.join(" · ") || t("Nenhuma confirmada ainda", "None confirmed yet"),
            toDevelop: job.developmentSkills.join(" · ") || t("Todas demonstradas", "All demonstrated"),
            saved,
            cannotSave: saved || ctx.busy,
            save: () => save(job.id),
            saveLabel: saved ? t("Salva", "Saved") : t("Salvar", "Save"),
            url: Pitaya.url("vaga.html", { id: job.id }),
            searchUrl: job.applicationUrl,
          };
        }),
      };
    };
  },
});
