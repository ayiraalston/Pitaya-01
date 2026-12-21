// Menu, header and companion button around every account page.
(function () {
  "use strict";
  const P = window.Pitaya;
  const { t } = P;
  const template = `
    <div class="min-h-screen bg-background">
      <a class="fixed left-3 top-3 z-[100] -translate-y-24 rounded-lg bg-primary p-3 text-primary-foreground focus:translate-y-0" href="#main-content" data-en="Skip to content">Pular para o conteúdo</a>
      <aside class="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r bg-card p-6 lg:flex">
        <a href="inicio.html" aria-label="Pitaya — Início" data-en-aria-label="Pitaya — Home">
          <span class="inline-flex items-center gap-3 text-primary">
            <img class="size-12 shrink-0 object-contain" alt="Pitaya" src="img/pitaya-logo.png" width="48" height="48">
            <span class="font-display text-3xl tracking-tight">Pitaya</span>
          </span>
        </a>
        <p class="mt-3 text-sm text-muted-foreground" data-en="Experience that keeps blooming.">Experiência que continua florescendo.</p>
        <nav class="mt-10 flex-1 space-y-2" aria-label="Navegação principal" data-en-aria-label="Main navigation">
          <a data-each="nav" class="flex min-h-13 items-center gap-3 rounded-2xl px-4 font-semibold" data-class="active ? bg-secondary text-primary : text-foreground hover:bg-muted" data-bind="href:url"><svg data-bind="data-icon:icon" data-icon="leaf" class="size-5"></svg><span data-text="label"></span></a>
        </nav>
        <a class="mb-3 flex min-h-13 items-center gap-3 rounded-2xl bg-accent px-4 font-semibold text-success-foreground" href="passaporte.html"><svg data-icon="flower" class="size-5"></svg><span data-en="Digital Passport">Passaporte Digital</span></a>
        <button class="flex min-h-13 items-center gap-3 rounded-2xl px-4 text-left font-semibold text-muted-foreground hover:bg-muted" type="button" data-bind="onclick:signOut"><svg data-icon="log-out" class="size-5"></svg><span data-en="Sign out">Sair da conta</span></button>
      </aside>
      <div class="lg:pl-72">
        <header class="sticky top-0 z-30 flex min-h-20 items-center justify-between border-b bg-background/95 px-4 backdrop-blur sm:px-8">
          <a class="lg:hidden" href="inicio.html" aria-label="Pitaya — Início" data-en-aria-label="Pitaya — Home">
            <span class="inline-flex items-center gap-3 text-primary">
              <img class="size-12 shrink-0 object-contain" alt="Pitaya" src="img/pitaya-logo.png" width="48" height="48">
            </span>
          </a>
          <div class="hidden text-sm text-muted-foreground lg:block" data-en="Learning at your pace, with no rush or comparison.">Aprendizado no seu ritmo, sem pressa e sem comparação.</div>
          <div class="flex items-center gap-2">
            <span data-if="connectedName" class="inline-flex items-center gap-2 rounded-2xl bg-secondary px-4 py-2 text-sm font-semibold text-primary"><svg data-icon="user" class="size-4"></svg><span data-text="connectedName"></span></span>
            <button class="button-secondary !min-h-11 !px-3" type="button" aria-label="Aumentar tamanho do texto" data-en-aria-label="Increase text size" data-bind="onclick:increaseText">
              <svg data-icon="plus" class="size-4"></svg>
              <span class="font-display text-xl">A</span>
            </button>
            <button class="button-secondary !min-h-11 !px-4" type="button" aria-label="Mudar para inglês" data-en-aria-label="Switch to Portuguese" data-bind="onclick:toggleLanguage" data-text="otherLanguage"></button>
            <button class="button-secondary !min-h-11 !px-3 text-sm" type="button" data-bind="onclick:signOut"><svg data-icon="log-out" class="size-4"></svg><span data-en="Sign out">Sair</span></button>
          </div>
        </header>
        <main id="main-content" data-outlet class="mx-auto max-w-7xl px-4 pb-32 pt-8 sm:px-8 lg:pb-16"></main>
      </div>
      <nav class="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card px-1 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navegação principal" data-en-aria-label="Main navigation">
        <a data-each="nav" class="flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1 px-1 text-center text-[11px] font-bold" data-class="active ? text-pitaya" data-bind="href:url">
          <svg data-bind="data-icon:icon" data-icon="leaf" class="size-5 shrink-0"></svg>
          <span class="leading-tight" data-text="label"></span>
        </a>
      </nav>
      <button class="button-main fixed bottom-24 right-4 z-40 size-16 !rounded-full !p-0 shadow-xl lg:bottom-8 lg:right-8" type="button" aria-label="Abrir companheiro Pitaya" data-en-aria-label="Open Pitaya companion" data-bind="onclick:openCompanion">
        <svg data-icon="message-circle" class="size-7"></svg>
      </button>
      <div data-if="companionOpen" data-component="companion" data-props="pageContext:pageContext onClose:closeCompanion"></div>
    </div>`;

  const nav = [
    { url: "inicio.html", icon: "home", name: ["Início", "Home"], pages: [] },
    { url: "aprender.html", icon: "book-open", name: ["Aprender", "Learn"], pages: ["licao.html"] },
    { url: "jardim.html", icon: "flower", name: ["Meu Jardim", "My Garden"], pages: [] },
    {
      url: "oportunidades.html",
      icon: "briefcase",
      name: ["Oportunidades", "Opportunities"],
      pages: ["vaga.html", "agente.html"],
    },
    { url: "perfil.html", icon: "user", name: ["Perfil", "Profile"], pages: [] },
  ];
  const page = location.pathname.split("/").pop();

  const view = () => {
    const session = P.auth && P.auth.getSession ? P.auth.getSession() : null;
    return {
      ...companion(),
      connectedName: session ? session.name : "",
      nav: nav.map((item) => ({
        key: item.url,
        url: item.url,
        icon: item.icon,
        label: t(...item.name),
        active: item.url === page || item.pages.includes(page),
      })),
      signOut: () => P.auth.signOut(),
      // The help guide recognizes assessments by this text and never gives hints there.
      pageContext: `/${page.replace(".html", "")}`,
    };
  };

  let companionOpen = false;
  let shell;
  const source = P.parse(template);
  const draw = () => (shell = P.draw(shell, source, view()));

  P.updateLayout = draw;
  P.startLayout = () => {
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
