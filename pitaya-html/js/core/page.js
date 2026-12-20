// Starts a page. Every file in js/pages calls Pitaya.page() once.
(function () {
  "use strict";
  const P = window.Pitaya;

  function translateHead() {
    const english = P.prefs.language === "en";
    const title = document.querySelector("title");
    const description = document.querySelector('meta[name="description"]');
    title._pt = title._pt || title.textContent;
    description._pt = description._pt || description.content;
    document.title = english ? title.dataset.en : title._pt;
    description.content = english ? description.dataset.enContent : description._pt;
  }

  function showError(page, error) {
    console.error(error);
    const offline = error.code === "offline";
    const source = P.parse(`
      <div class="page-message" role="alert">
        <h1 data-text="title"></h1>
        <p data-text="text"></p>
        <div>
          <button type="button" class="button-main" data-bind="onclick:retry" data-en="Try again">Tentar novamente</button>
          <a class="button-secondary" data-bind="href:home" data-en="Go home">Voltar ao início</a>
        </div>
      </div>`);
    const view = () => ({
      title: P.t("Esta página não carregou", "This page didn't load"),
      text: offline
        ? P.t(
            "As páginas com conta precisam do servidor do Pitaya ligado e configurado. A demonstração funciona sem ele.",
            "Account pages need the Pitaya server running and configured. The demo works without it.",
          )
        : P.t(
            "Algo não funcionou como esperado. Você pode tentar novamente ou voltar ao início.",
            "Something went wrong. You can try again or head back home.",
          ),
      retry: () => location.reload(),
      home: `${P.root}index.html`,
    });
    let target = P.draw(page, source, view());
    P.onPreferences(() => (target = P.draw(target, source, view())));
    target.removeAttribute("hidden");
  }

  /**
   * setup(ctx, data) prepares the page state and returns a function with the values for the HTML.
   *   load: optional async function; its result is passed to setup as `data`.
   *   account: true when the page requires a signed-in learner.
   */
  P.page = async function ({ setup = () => () => ({}), load, account = false }) {
    translateHead();
    P.onPreferences(translateHead);
    // The Back button can show a saved copy of a page after signing out: load it again.
    if (account) window.addEventListener("pageshow", (event) => event.persisted && location.reload());
    if (P.startLayout) P.startLayout();

    const page = document.getElementById("page");
    const loading = document.getElementById("loading");
    const source = page.cloneNode(true);
    source.removeAttribute("hidden");
    let target = page;
    try {
      if (account && !(await P.auth.requireUser())) return;
      const data = load ? await load() : undefined;
      const ctx = { update: () => {} };
      const view = setup(ctx, data);
      if (!view) return; // The page is redirecting.
      ctx.update = () => (target = P.draw(target, source, view()));
      ctx.update();
      P.onPreferences(() => ctx.update());
    } catch (error) {
      showError(target, error);
    } finally {
      if (loading) loading.remove();
    }
  };

  /** Runs an async action while ctx.busy is true; returns true when it worked. */
  P.run = async function (ctx, action) {
    ctx.busy = true;
    ctx.failed = false;
    ctx.update();
    try {
      await action();
    } catch (error) {
      console.error(error);
      ctx.failed = true;
    }
    ctx.busy = false;
    ctx.update();
    return !ctx.failed;
  };
})();
