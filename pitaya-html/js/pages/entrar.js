// Sign in.
Pitaya.page({
  load: () => Pitaya.auth.resume(),
  setup(ctx, resumed) {
    if (resumed) return;
    const { t, api, auth } = Pitaya;
    const form = () => document.querySelector("#page form").elements;
    let message = "";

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
    const signIn = () =>
      attempt(async () => {
        const email = form().email.value;
        const { error } = await auth.client.signInWithPassword({
          email,
          password: form().password.value,
        });
        if (error) throw error;
        await api("ensureProfile", {
          preferredName: email.split("@")[0],
          privacyAcceptedAt: new Date().toISOString(),
          language: Pitaya.locale() === "pt-BR" ? "pt-BR" : "en",
        });
        await auth.enter();
      });
    const resetPassword = () =>
      attempt(async () => {
        const email = form().email.value;
        if (!email) {
          message = t(
            "Informe seu e-mail para receber o link de redefinição.",
            "Enter your email to receive a reset link.",
          );
          return;
        }
        const { error } = await auth.client.resetPasswordForEmail(email, {
          redirectTo: auth.pageUrl("redefinir-senha.html"),
        });
        if (error) throw error;
        message = t(
          "Enviamos um link de redefinição para seu e-mail.",
          "We sent a reset link to your email.",
        );
      });

    return () => ({
      message,
      busy: ctx.busy,
      submitLabel: ctx.busy ? t("Aguarde…", "Please wait…") : t("Entrar", "Sign in"),
      submit: (event) => {
        event.preventDefault();
        signIn();
      },
      resetPassword,
      signInWithGoogle: () => attempt(() => auth.social("google")),
      signInWithLovable: () => attempt(() => auth.social("lovable")),
    });
  },
});
