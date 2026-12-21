// The demo only needs a local display name and consent.
Pitaya.page({
  setup(ctx) {
    const { auth } = Pitaya;
    if (auth.getSession()) {
      auth.enter();
      return () => ({});
    }

    let name = "";
    let consent = false;
    const ready = () => name.trim().length >= 2 && consent;

    return () => ({
      name,
      consent,
      setName(event) {
        name = event.target.value;
        ctx.update();
      },
      setConsent(event) {
        consent = event.target.checked;
        ctx.update();
      },
      cannotStart: !ready(),
      start(event) {
        event.preventDefault();
        if (!ready()) return;
        auth.signInLocal(name.trim());
        Pitaya.go("demo/questionario.html");
      },
    });
  },
});
