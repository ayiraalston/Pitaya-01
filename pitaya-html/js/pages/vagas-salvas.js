// Saved job examples.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    let { savedJobs } = data;
    const remove = (jobId) =>
      Pitaya.run(ctx, async () => {
        await Pitaya.api("removeSavedJob", { jobId });
        savedJobs = savedJobs.filter((job) => job.id !== jobId);
      });

    return () => ({
      empty: savedJobs.length === 0,
      jobs: savedJobs
        .map((saved) => PitayaData.jobForLanguage(saved, Pitaya.prefs.language))
        .map((job) => ({
          key: job.id,
          title: job.title,
          company: job.company,
          location: job.location,
          searchUrl: job.applicationUrl,
          remove: () => remove(job.id),
        })),
    });
  },
});
