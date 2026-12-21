// Menu, header and companion button around every demo page.
(function () {
  "use strict";
  const P = window.Pitaya;
  const { t } = P;
  const template = `
    <div class="min-h-screen bg-background">
      <div class="border-b bg-secondary px-4 py-2 text-center text-sm font-semibold text-primary" data-en="DEMO · Explore, learn and try it out. No personal data needed.">DEMONSTRAÇÃO · Explore, aprenda e experimente. Nenhum dado pessoal é necessário.</div>
      <aside class="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r bg-card p-6 lg:flex">
        <a aria-label="Pitaya — Início" data-en-aria-label="Pitaya — Home" href="inicio.html">
          <span class="inline-flex items-center gap-3 text-primary">
            <img class="size-12 shrink-0 object-contain" alt="Pitaya" src="../img/pitaya-logo.png" width="48" height="48">
            <span class="font-display text-3xl tracking-tight">Pitaya</span>
          </span>
        </a>
        <div class="mt-5 rounded-2xl bg-secondary p-4">
          <strong data-text="name"></strong>
          <p class="mt-1 text-sm" data-text="role"></p>
        </div>
        <nav class="mt-8 flex-1 space-y-2">
          <a data-each="nav" class="flex min-h-13 w-full items-center gap-3 rounded-2xl px-4 text-left font-semibold" data-class="active ? bg-secondary text-primary : hover:bg-muted" data-bind="href:url"><svg data-bind="data-icon:icon" data-icon="leaf" class="size-5"></svg><span data-text="label"></span></a>
        </nav>
        <a class="mb-4 flex min-h-13 items-center gap-3 rounded-2xl bg-secondary px-4 font-semibold text-primary" href="passaporte.html"><svg data-icon="award" class="size-5"></svg><span data-en="ATS Résumé &amp; AI">Currículo ATS e IA</span></a>
        <button class="flex min-h-12 items-center gap-2 font-semibold text-primary" type="button" data-bind="onclick:signOut"><svg data-icon="log-out" class="size-5"></svg><span data-en="Sign out">Sair</span></button>
      </aside>
      <div class="lg:pl-72">
        <header class="sticky top-0 z-30 flex min-h-20 items-center justify-between border-b bg-background/95 px-4 backdrop-blur sm:px-8">
          <a class="lg:hidden" aria-label="Pitaya — Início" data-en-aria-label="Pitaya — Home" href="inicio.html">
            <span class="inline-flex items-center gap-3 text-primary">
              <img class="size-12 shrink-0 object-contain" alt="Pitaya" src="../img/pitaya-logo.png" width="48" height="48">
            </span>
          </a>
          <p class="hidden text-sm text-muted-foreground lg:block" data-en="Local session · No personal data sent to external servers.">Sessão local · Nenhum dado pessoal enviado a servidores externos.</p>
          <div class="flex items-center gap-2">
            <span data-if="connectedName" class="inline-flex items-center gap-2 rounded-2xl bg-secondary px-4 py-2 text-sm font-semibold text-primary"><svg data-icon="user" class="size-4"></svg><span data-text="connectedName"></span></span>
            <button class="button-secondary !min-h-11 !px-3" type="button" aria-label="Aumentar texto" data-en-aria-label="Increase text" data-bind="onclick:increaseText"><svg data-icon="plus" class="size-4"></svg>A</button>
            <button class="button-secondary !min-h-11 !px-4" type="button" data-bind="onclick:toggleLanguage" data-text="otherLanguage"></button>
            <button class="button-secondary !min-h-11 !px-3 text-sm" type="button" data-bind="onclick:signOut"><svg data-icon="log-out" class="size-4"></svg><span data-en="Sign out">Sair</span></button>
          </div>
        </header>
        <main data-outlet class="mx-auto max-w-7xl px-4 pb-32 pt-8 sm:px-8 lg:pb-16"></main>
      </div>
      <nav class="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card lg:hidden">
        <a data-each="nav" class="flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1 px-1 text-[11px] font-bold" data-class="active ? text-pitaya" data-bind="href:url">
          <svg data-bind="data-icon:icon" data-icon="leaf" class="size-5"></svg>
          <span class="leading-tight" data-text="label"></span>
        </a>
      </nav>
      <button class="button-main fixed bottom-24 right-4 z-40 size-16 !rounded-full !p-0 lg:bottom-8 lg:right-8" type="button" aria-label="Abrir assistente de demonstração" data-en-aria-label="Open demo assistant" data-bind="onclick:openCompanion">
        <svg data-icon="message-circle" class="size-7"></svg>
      </button>
      <div data-if="companionOpen" data-component="companion" data-props="pageContext:pageContext onClose:closeCompanion demo=true"></div>
    </div>`;

  const nav = [
    { url: "inicio.html", icon: "home", name: ["Início", "Home"] },
    { url: "aprender.html", icon: "book-open", name: ["Aprender", "Learn"] },
    { url: "jardim.html", icon: "flower", name: ["Meu Jardim", "My Garden"] },
    { url: "oportunidades.html", icon: "briefcase", name: ["Oportunidades", "Opportunities"] },
    { url: "perfil.html", icon: "user", name: ["Perfil", "Profile"] },
  ];
  const page = location.pathname.split("/").pop();

  const view = () => {
    const session = P.auth && P.auth.getSession ? P.auth.getSession() : null;
    const displayName = session ? session.name : P.demo.profile.name;
    return {
      ...companion(),
      name: displayName,
      connectedName: displayName,
      role: session
        ? t("Sessão local ativa (LGPD)", "Active local session (LGPD)")
        : t(P.demo.profile.role, P.demo.profile.roleEn),
      nav: nav.map((item) => ({
        key: item.url,
        url: item.url,
        icon: item.icon,
        label: t(...item.name),
        active: item.url === (page === "agente.html" ? "oportunidades.html" : page),
      })),
      signOut: () => (P.auth ? P.auth.signOut() : P.go("../entrar.html")),
      pageContext: `Demonstração: ${page.replace(".html", "")}`,
    };
  };

  let companionOpen = false;
  let shell;
  const source = P.parse(template);
  const draw = () => (shell = P.draw(shell, source, view()));

  P.updateLayout = draw;
  P.startLayout = () => {
    if (!P.demo.profile) {
      location.replace("index.html");
      P.demo.profile = window.PitayaData.demoProfiles[0]; // Until the browser leaves this page.
    }
    shell = document.createElement("div");
    document.body.prepend(shell);
    draw();
    const outlet = shell.querySelector("[data-outlet]");
    outlet.append(document.getElementById("loading"), document.getElementById("page"));
    P.onPreferences(draw);
  };
  const companion = () => ({
    companionOpen,
    openCompanion: () => {
      companionOpen = true;
      draw();
    },
    closeCompanion: () => {
      companionOpen = false;
      draw();
    },
  });
})();
