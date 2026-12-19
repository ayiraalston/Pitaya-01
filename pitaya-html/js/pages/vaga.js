// One job example: vaga.html?id=demo-finance-01
Pitaya.page({
  account: true,
  setup: () => () => {
    const { demoJobs, jobForLanguage } = PitayaData;
    const original = demoJobs.find((job) => job.id === Pitaya.param("id"));
    if (!original) return { found: false };
    const job = jobForLanguage(original, Pitaya.prefs.language);
    const keywords = encodeURIComponent(`${original.title} São Paulo`);
    return {
      found: true,
      title: job.title,
      description: job.company,
      location: job.location,
      workMode: job.workMode,
      employmentType: job.employmentType,
      text: job.description,
      skills: job.requiredSkills.map((name) => ({ key: name, name })),
      linkedinUrl: job.applicationUrl,
      glassdoorUrl: `https://www.glassdoor.com.br/Vaga/index.htm?query=${keywords}`,
      source: job.source,
    };
  },
});
