// Passwordless & privacy-first sign-in (anonymous zero-data mode + email magic link + legacy password fallback).
Pitaya.page({
  setup(ctx) {
    const { t, api, auth } = Pitaya;
    const magicForm = () => document.querySelector("#magic-form").elements;
    const passwordForm = () => document.querySelector("#password-form").elements;
    let message = "";
    let errorMessage = "";
    let consent = false;

    async function attempt(action) {
      message = "";
      errorMessage = "";
      await Pitaya.run(ctx, async () => {
        try {
          await action();
        } catch (error) {
          errorMessage = error.message;
        }
      });
    }

    // Option 1: Zero-data anonymous entry (tries Supabase anonymous auth; falls back to browser-only local mode).
    const continueAnonymous = () =>
      attempt(async () => {
        try {
          if (typeof auth.client.signInAnonymously === "function") {
            const { error } = await auth.client.signInAnonymously();
            if (!error) {
              await api("ensureProfile", {
                preferredName: t("Visitante", "Guest"),
                privacyAcceptedAt: new Date().toISOString(),
                language: Pitaya.locale() === "pt-BR" ? "pt-BR" : "en",
              });
              await auth.enter();
              return;
            }
          }
        } catch {
          // If Supabase anonymous sign-in is disabled or offline, continue locally with zero server data.
        }
        Pitaya.go("demo/index.html");
      });

    // Option 2: Passwordless Magic Link via Supabase OTP (requires explicit LGPD consent).
    const sendMagicLink = () =>
      attempt(async () => {
        if (!consent) {
          errorMessage = t(
            "Marque a caixa de consentimento antes de enviar seu e-mail.",
            "Please check the consent box before submitting your email.",
          );
          return;
        }
        const email = magicForm().email.value.trim();
        if (!email) {
          errorMessage = t("Informe um e-mail válido.", "Enter a valid email address.");
          return;
        }
        const { error } = await auth.client.signInWithOtp({
          email,
          options: {
            emailRedirectTo: auth.pageUrl("confirmar-conta.html"),
          },
        });
        if (error) throw error;
        message = t(
          "Enviamos seu link mágico! Abra seu e-mail e clique no link para entrar sem senha.",
          "We sent your magic link! Open your email and click the link to sign in without a password.",
        );
      });

    // Optional legacy password sign-in for existing accounts.
    const signInWithPassword = () =>
      attempt(async () => {
        const email = passwordForm()["legacy-email"].value.trim();
        const password = passwordForm()["legacy-password"].value;
        const { error } = await auth.client.signInWithPassword({ email, password });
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
        const email = passwordForm()["legacy-email"].value.trim();
        if (!email) {
          errorMessage = t(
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
      errorMessage,
      consent,
      setConsent: (event) => {
        consent = event.target.checked;
        ctx.update();
      },
      busy: ctx.busy,
      cannotSendLink: ctx.busy || !consent,
      anonymousLabel: ctx.busy
        ? t("Abrindo…", "Opening…")
        : t("Entrar agora sem dados pessoais", "Start now without personal data"),
      magicLabel: ctx.busy
        ? t("Enviando link…", "Sending link…")
        : t("Receber link mágico sem senha", "Send passwordless magic link"),
      passwordLabel: ctx.busy ? t("Aguarde…", "Please wait…") : t("Entrar com senha", "Sign in with password"),
      continueAnonymous,
      sendMagicLink: (event) => {
        event.preventDefault();
        sendMagicLink();
      },
      signInWithPassword: (event) => {
        event.preventDefault();
        signInWithPassword();
      },
      resetPassword,
    });
  },
});
