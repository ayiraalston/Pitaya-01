// Arrival page after an email confirmation, magic link, or Google sign-in.
Pitaya.page({
  async load() {
    const { data, error } = await Pitaya.auth.client.getUser();
    return error ? null : data.user;
  },
  setup(ctx, user) {
    const { t, api, auth } = Pitaya;
    let error = "";
    let needsConsent = false;
    let consent = false;
    let name = "";
    let age = "";

    async function finish(acceptedAt) {
      const worked = await Pitaya.run(ctx, async () => {
        await api("ensureProfile", {
          preferredName: name.trim(),
          ageRange: age || undefined,
          privacyAcceptedAt: acceptedAt,
          language: Pitaya.prefs.language === "pt" ? "pt-BR" : "en",
        });
        sessionStorage.removeItem("kare-consent");
        await auth.enter();
      });
      if (!worked) {
        error = t(
          "Não foi possível concluir. Tente novamente.",
          "We could not finish. Please try again.",
        );
        ctx.update();
      }
    }

    if (!user) {
      error = t(
        "Não encontramos uma sessão confirmada. Abra o link do e-mail novamente ou entre na sua conta.",
        "We could not find a confirmed session. Open the email link again or sign in.",
      );
    } else {
      let saved = {};
      try {
        saved = JSON.parse(sessionStorage.getItem("kare-consent") || "{}");
      } catch {
        /* Ask for consent again. */
      }
      const metadata = user.user_metadata || {};
      name =
        metadata.preferred_name ||
        saved.preferredName ||
        (user.email || "").split("@")[0] ||
        t("Pessoa Pitaya", "Pitaya learner");
      age = metadata.age_range || saved.ageRange || "";
      const acceptedAt = metadata.privacy_accepted_at || saved.privacyAcceptedAt;
      if (acceptedAt) setTimeout(() => finish(acceptedAt));
      else needsConsent = true;
    }

    return () => ({
      error,
      needsConsent: !error && needsConsent,
      preparing: !error && !needsConsent,
      name,
      consent,
      setName: (event) => {
        name = event.target.value;
        ctx.update();
      },
      setConsent: (event) => {
        consent = event.target.checked;
        ctx.update();
      },
      cannotFinish: !consent || ctx.busy || name.trim().length < 2,
      finish: () => finish(new Date().toISOString()),
      buttonLabel: ctx.busy
        ? t("Salvando…", "Saving…")
        : t("Confirmar e continuar", "Confirm and continue"),
    });
  },
});
