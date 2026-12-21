Pitaya.page({
  setup(ctx) {
    const { demo, t } = Pitaya;
    let area = demo.area;
    const jobLocation = Pitaya.jobLocation(() => ctx.update());
    return () => {
      const jobs = PitayaData.matchOpportunities(demo.demonstrated(), Pitaya.prefs.language, undefined,
        { area, city: jobLocation.city });
      return {
        agentUrl: Pitaya.url("agente.html", { area }),
        jobLocation, area, empty: !jobs.length,
        changeArea(event) { area = event.target.value; ctx.update(); },
        jobs: jobs.map(job => ({
          key: job.id, title: job.title, company: job.company, location: job.location,
          mode: job.workMode,
          cvUrl: Pitaya.url("passaporte.html", { vaga: job.id }),
          searchUrl: job.applicationUrl,
          description: job.description,
          deadline: t("Inscrições até ", "Apply by ") + job.expiresAt,
          reason: t(`${job.matchedCompetencies.length} de ${job.skillCount} competências demonstradas`,
                `${job.matchedCompetencies.length} of ${job.skillCount} skills demonstrated`),
          matched: job.matchedCompetencies.join(" · ") || t("Nenhuma confirmada ainda", "None confirmed yet"),
          toDevelop: job.developmentSkills.join(" · ") || t("Todas demonstradas", "All demonstrated"),
        })),
      };
    };
  },
});
