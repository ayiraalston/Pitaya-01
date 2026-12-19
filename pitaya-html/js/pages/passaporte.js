// Digital passport: the learner's credentials.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup: (ctx, data) => () => ({
    empty: data.credentials.length === 0,
    credentials: data.credentials.map((credential) => {
      const competency = PitayaData.getCompetency(credential.competencyId);
      return {
        key: credential.id,
        url: Pitaya.url("credencial.html", { id: credential.id }),
        competency: competency && Pitaya.local(competency.name),
        score: credential.score,
        issuedAt: Pitaya.date(credential.issuedAt),
      };
    }),
  }),
});
