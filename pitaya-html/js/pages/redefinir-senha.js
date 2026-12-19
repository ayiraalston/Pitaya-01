// Choose a new password, opened from the recovery email.
const openedFromEmail = location.hash.includes("type=recovery");

Pitaya.page({
  // Creating the client here lets it read the recovery session from the address.
  load: () => Pitaya.auth.client.getSession(),
  setup(ctx) {
    const { t, auth } = Pitaya;
    let message = "";

    async function submit(event) {
      event.preventDefault();
      const password = event.target.elements["new-password"].value;
      await Pitaya.run(ctx, async () => {
        const { error } = await auth.client.updateUser({ password });
        if (error) {
          message = error.message;
          return;
        }
        message = t("Senha atualizada. Você já pode entrar.", "Password updated. You can now sign in.");
        ctx.update();
        await auth.signOut();
      });
    }

    return () => ({
      valid: openedFromEmail,
      message,
      submit,
      busy: ctx.busy,
      buttonLabel: ctx.busy
        ? t("Salvando…", "Saving…")
        : t("Salvar nova senha", "Save new password"),
    });
  },
});
