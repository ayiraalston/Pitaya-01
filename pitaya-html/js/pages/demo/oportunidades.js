// Demo job examples.
Pitaya.page({
  setup: () => () => ({
    jobs: PitayaData.demoJobs
      .map((job) => PitayaData.jobForLanguage(job, Pitaya.prefs.language))
      .map((job) => ({
        key: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        matched: job.matchedCompetencies.join(" · "),
        toDevelop: job.developmentSkills.join(" · "),
        searchUrl: job.applicationUrl,
      })),
  }),
});
