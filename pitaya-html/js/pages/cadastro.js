// Create an account.
Pitaya.page({
  load: () => Pitaya.auth.resume(),
  setup(ctx, resumed) {
    if (resumed) return;
    const { t, api, auth } = Pitaya;
    const form = () => document.querySelector("#page form");
    const language = () => (Pitaya.prefs.language === "pt" ? "pt-BR" : "en");
    let message = "";
    let confirmed = false;

    async function attempt(action) {
      message = "";
      await Pitaya.run(ctx, async () => {
        try {
          await action();
        } catch (error) {
          message = error.message;
        }
      });
    }
    const register = () =>
      attempt(async () => {
        const { name, age, email, password } = form().elements;
        const acceptedAt = new Date().toISOString();
        const { data, error } = await auth.client.signUp({
          email: email.value,
          password: password.value,
          options: {
            data: {
              preferred_name: name.value,
              age_range: age.value,
              language: language(),
              privacy_accepted_at: acceptedAt,
            },
            emailRedirectTo: auth.pageUrl("confirmar-conta.html"),
          },
        });
        if (error) throw error;
        if (!data.session) {
          confirmed = true; // The learner still has to open the email link.
          return;
        }
        await api("ensureProfile", {
          preferredName: name.value,
          ageRange: age.value || undefined,
          privacyAcceptedAt: acceptedAt,
          language: language(),
        });
        await auth.enter();
      });
    const social = (provider) =>
      attempt(async () => {
        const { name, age } = form().elements;
        if (!form().querySelector("[type=checkbox]").checked) {
          message = t(
            "Leia e aceite o aviso de privacidade para continuar.",
            "Read and accept the privacy notice to continue.",
          );
          return;
        }
        // confirmar-conta.js reads this after the provider sends the learner back.
        const consent = {
          preferredName: name.value || t("Pessoa Pitaya", "Pitaya learner"),
          ageRange: age.value,
          privacyAcceptedAt: new Date().toISOString(),
        };
        sessionStorage.setItem("kare-consent", JSON.stringify(consent));
        await auth.social(provider);
      });

    return () => ({
      message,
      confirmed,
      busy: ctx.busy,
      submitLabel: ctx.busy
        ? t("Aguarde…", "Please wait…")
        : t("Criar minha conta", "Create my account"),
      submit: (event) => {
        event.preventDefault();
        register();
      },
      signInWithGoogle: () => social("google"),
      signInWithLovable: () => social("lovable"),
    });
  },
});
