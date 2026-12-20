// Use only evidence from this browser. A location label is not a travel-time estimate.
Pitaya.page({
  setup(ctx) {
    const { demo, t } = Pitaya;
    let preference = demo.commute || "skills";
    return () => ({
      preference,
      choose(event) {
        preference = event.target.value;
        demo.commute = preference;
        demo.save();
        ctx.update();
      },
      jobs: PitayaData.matchOpportunities(demo.demonstrated(), Pitaya.prefs.language, preference)
        .map(job => ({
          key: job.id, title: job.title, company: job.company, location: job.location,
          mode: job.workMode, searchUrl: job.applicationUrl,
          reason: job.preferred ? t("Prioridade de deslocamento atendida", "Matches your travel preference")
            : t(`${job.matchedCompetencies.length} de ${job.skillCount} competências demonstradas`,
                `${job.matchedCompetencies.length} of ${job.skillCount} skills demonstrated`),
          matched: job.matchedCompetencies.join(" · ") || t("Nenhuma confirmada ainda", "None confirmed yet"),
          toDevelop: job.developmentSkills.join(" · ") || t("Todas demonstradas", "All demonstrated"),
        })),
    });
  },
});
