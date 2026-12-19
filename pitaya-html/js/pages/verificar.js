// Public credential verification: verificar.html?codigo=PITAYA-...
Pitaya.page({
  load: () =>
    Pitaya.api("verifyCredential", { identifier: Pitaya.param("codigo") }, { anonymous: true }),
  setup: (ctx, credential) => () =>
    credential
      ? {
          found: true,
          competency: Pitaya.local(credential.competencyName),
          score: credential.score,
          issuedAt: Pitaya.date(credential.issuedAt),
          identifier: credential.credentialIdentifier,
        }
      : { found: false },
});
