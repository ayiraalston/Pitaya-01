// Shows the job agent working: its goal, each decision, each tool it uses and what it chose.
// Pitaya.jobAgent(ctx, profile) returns a function with the values for <div data-component="job-agent">.
(function () {
  "use strict";
  const P = window.Pitaya;
  const { t, local, component, prefs } = P;
  const { runJobAgent, getCompetency, getBlueprint, jobAgentSkills, jobAgentAreas } = PitayaData;

  // How long each step stays before the next one replaces it, in milliseconds. Long enough to read.
  const WAIT = { goal: 2800, decision: 4200, search: 2200, read: 2600, finish: 0 };
  // What the agent is doing, said the way an AI assistant shows its work in progress.
  const LOOK = {
    goal: { icon: "eye", name: ["Definindo o objetivo", "Setting a goal"] },
    decision: { icon: "sparkles", name: ["Decidindo o próximo passo", "Deciding what to do next"] },
    search: { icon: "search", name: ["Buscando vagas", "Searching jobs"] },
    read: { icon: "file-text", name: ["Lendo um anúncio", "Reading an ad"] },
    finish: { icon: "check-circle", name: ["Busca concluída", "Search complete"] },
  };
  const RESULT = {
    ready: ["Serve agora", "Fits now"],
    stretch: ["Para crescer", "Grow into it"],
    far: ["Deixada de lado", "Left out"],
    unsafe: ["Bloqueada", "Blocked"],
  };

  P.jobAgent = function (ctx, profile) {
    const original = [...new Set(profile.have)];
    let have = original;
    let run = null;
    let shown = 0;
    let timer = null;
    let failed = false;

    const finished = () => Boolean(run) && shown === run.steps.length;
    function stopTimer() {
      clearTimeout(timer);
      timer = null;
    }
    function showNext() {
      shown += 1;
      ctx.update();
    }
    function play() {
      stopTimer();
      if (finished()) return ctx.update();
      timer = setTimeout(() => {
        showNext();
        play();
      }, shown ? WAIT[run.steps[shown - 1].type] : 0);
      ctx.update();
    }
    function start() {
      run = runJobAgent({ area: profile.area, experience: profile.experience, have });
      shown = 1;
      if (prefs.reducedMotion) {
        showAll();
        return;
      }
      play();
    }
    function showAll() {
      stopTimer();
      shown = run.steps.length;
      ctx.update();
    }
    function toggleSkill(id) {
      have = have.includes(id) ? have.filter((item) => item !== id) : [...have, id];
      stopTimer();
      run = null;
      shown = 0;
      ctx.update();
    }
    async function add(id) {
      failed = false;
      try {
        await profile.setSkillToLearn(id, true);
      } catch (error) {
        console.error(error);
        failed = true;
      }
      ctx.update();
    }

    const skillName = (id) => local(getCompetency(id).name);
    function card(item) {
      return {
        key: item.job.id,
        title: local(item.job.title),
        place: `${item.job.company} · ${item.job.place} · ${local(item.job.mode)}`,
        ad: local(item.job.ad),
        found: t(`Encontrada na busca ${item.search}`, `Found in search ${item.search}`),
        matched: item.matched.map((id) => ({ key: id, name: skillName(id) })),
        missing: item.missing.map((id) => {
          const added = profile.toLearn().includes(id);
          return {
            key: id,
            name: skillName(id),
            added,
            add: () => add(id),
            lessonUrl: P.url("licao.html", { id: getBlueprint(id).id }),
          };
        }),
      };
    }

    return () => {
      const steps = run ? run.steps.slice(0, shown) : [];
      const counts = steps.length ? steps[steps.length - 1].counts : null;
      const done = finished();
      const areaName = local(jobAgentAreas[profile.area] || jobAgentAreas.administrative);
      return {
        person: t(`O que o agente sabe sobre ${profile.name}`, `What the agent knows about ${profile.name}`),
        areaText: t(`Objetivo: trabalhar em “${areaName}”.`, `Goal: “${areaName}” work.`),
        canChange: Boolean(profile.canChange),
        skills: (profile.canChange ? jobAgentSkills : jobAgentSkills.filter((id) => have.includes(id))).map(
          (id) => ({
            key: id,
            name: skillName(id),
            on: have.includes(id),
            pressed: String(have.includes(id)),
            fixed: !profile.canChange,
            toggle: () => toggleSkill(id),
          }),
        ),
        noSkills: !profile.canChange && !jobAgentSkills.some((id) => have.includes(id)),
        waiting: !run,
        started: Boolean(run),
        working: Boolean(run) && !done,
        playing: Boolean(timer),
        done,
        start,
        pauseLabel: timer ? t("Pausar", "Pause") : t("Continuar", "Resume"),
        pause: () => {
          if (timer) {
            stopTimer();
            ctx.update();
          } else play();
        },
        next: () => {
          stopTimer();
          showNext();
        },
        showAll,
        // Only what the agent is doing now: each step replaces the one before.
        current: steps.slice(-1).map((step) => {
          const look = LOOK[step.type];
          return {
            key: shown,
            kind: step.type,
            icons: [{ key: look.icon, icon: look.icon }],
            label: t(...look.name),
            title: step.job ? local(step.job.title) : step.words ? `“${local(step.words)}”` : "",
            hasTitle: Boolean(step.job || step.words),
            text: local(step.text),
            hasResult: Boolean(step.result),
            result: step.result ? t(...RESULT[step.result]) : "",
            tone: step.result || "",
          };
        }),
        meters: counts
          ? [
              [t("Servem agora", "Fit now"), `${Math.min(counts.ready, run.goal.ready)}/${run.goal.ready}`],
              [t("Para crescer", "To grow into"), `${Math.min(counts.stretch, run.goal.stretch)}/${run.goal.stretch}`],
              [t("Buscas", "Searches"), counts.searches],
              [t("Anúncios lidos", "Ads read"), counts.read],
              [t("Golpes bloqueados", "Scams blocked"), counts.unsafe],
            ].map(([name, value]) => ({ key: name, name, value }))
          : [],
        status: done
          ? t("O agente terminou. Veja as vagas abaixo.", "The agent is done. See the jobs below.")
          : "",
        ready: done ? run.ready.map(card) : [],
        stretch: done ? run.stretch.map(card) : [],
        hasReady: done && run.ready.length > 0,
        hasStretch: done && run.stretch.length > 0,
        failed,
        hasTip: done && Boolean(run.bestSkill),
        tip:
          done && run.bestSkill
            ? t(
                `Aprender “${skillName(run.bestSkill.id)}” abriria mais ${run.bestSkill.jobs} ${run.bestSkill.jobs === 1 ? "vaga" : "vagas"} entre as que o agente leu.`,
                `Learning “${skillName(run.bestSkill.id)}” would open ${run.bestSkill.jobs} more ${run.bestSkill.jobs === 1 ? "job" : "jobs"} among the ads the agent read.`,
              )
            : "",
      };
    };
  };

  const jobCard = (missing) => `
          <article data-each="${missing ? "stretch" : "ready"}" class="card-botanical agent-job">
            <span class="agent-sample" data-en="Sample job">Vaga de exemplo</span>
            <h3 data-text="title"></h3>
            <p class="agent-muted" data-text="place"></p>
            <p data-text="ad"></p>
            <ul class="agent-skill-list">
              <li data-each="matched"><svg data-icon="check"></svg><span data-text="name"></span></li>
            </ul>${
              missing
                ? `
            <div data-each="missing" class="agent-missing">
              <span><strong data-en="Not shown yet:">Ainda não mostrada:</strong> <span data-text="name"></span></span>
              <button data-if="!added" class="button-main" type="button" data-bind="onclick:add"><svg data-icon="plus"></svg><span data-en="Add to my skills to learn">Adicionar ao que vou aprender</span></button>
              <span data-if="added" class="agent-added" role="status"><svg data-icon="check"></svg><span data-en="Added to your profile">Adicionada ao seu perfil</span> <a data-bind="href:lessonUrl" data-en="Open the lesson">Abrir a lição</a></span>
            </div>`
                : ""
            }
            <p class="agent-muted" data-text="found"></p>
          </article>`;

  component("job-agent", {
    template: `
    <div class="agent">
      <header>
        <h1 data-en="Job agent">Agente de vagas</h1>
        <p class="agent-lead" data-en="It does more than search. It sets a goal, reads every ad, and changes its plan based on what it finds.">Ele faz mais do que buscar. Define um objetivo, lê cada anúncio e muda de plano conforme o que encontra.</p>
        <p class="agent-concept"><strong data-en="Concept: planned Maturi integration.">Conceito: integração planejada com a Maturi.</strong> <span data-en="Sample jobs and invented companies, not real openings. Maturi is not involved in this demo. The agent decides with written rules, not a live AI model yet.">Vagas de exemplo e empresas inventadas, não são vagas reais. A Maturi não participa desta demonstração. O agente decide com regras escritas, ainda não com um modelo de IA ao vivo.</span></p>
      </header>

      <section class="card-botanical agent-person">
        <h2 data-text="person"></h2>
        <p data-text="areaText"></p>
        <p data-if="canChange" data-en="Turn a skill on or off and run it again. The agent will make different choices.">Ligue ou desligue uma competência e rode de novo. O agente vai fazer outras escolhas.</p>
        <p data-if="noSkills" data-en="No job skills shown in the quiz yet. The agent will look for places to start.">O quiz ainda não mostrou competências para vagas. O agente vai procurar por onde começar.</p>
        <div class="agent-chips">
          <button data-each="skills" type="button" data-class="on ? is-on" data-bind="aria-pressed:pressed disabled:fixed onclick:toggle"><svg data-if="on" data-icon="check"></svg><svg data-if="!on" data-icon="plus"></svg><span data-text="name"></span></button>
        </div>
        <p class="agent-muted" data-en="Age, name and email are never given to the agent.">Idade, nome e e-mail nunca são passados ao agente.</p>
        <button data-if="!working" class="button-main" type="button" data-bind="onclick:start"><svg data-icon="sparkles"></svg><span data-if="waiting" data-en="Start the agent">Iniciar o agente</span><span data-if="done" data-en="Run it again">Rodar de novo</span></button>
      </section>

      <section data-if="started" class="agent-work" aria-label="O trabalho do agente" data-en-aria-label="The agent’s work">
        <div class="agent-bar">
          <dl><div data-each="meters"><dt data-text="name"></dt><dd data-text="value"></dd></div></dl>
          <div data-if="working" class="agent-controls">
            <button class="button-secondary" type="button" data-bind="onclick:pause" data-text="pauseLabel"></button>
            <button class="button-secondary" type="button" data-bind="onclick:next" data-en="Next step">Próximo passo</button>
            <button class="button-secondary" type="button" data-bind="onclick:showAll" data-en="Skip to the jobs">Pular para as vagas</button>
          </div>
        </div>
        <div class="agent-now" aria-live="polite">
          <div data-each="current" class="agent-now-item" data-bind="data-kind:kind data-tone:tone">
            <span class="agent-icon"><svg data-each="icons" data-bind="data-icon:icon" data-icon="leaf"></svg></span>
            <div>
              <p class="agent-label"><span data-text="label"></span><span data-if="playing" class="agent-dots" aria-hidden="true"><i></i><i></i><i></i></span></p>
              <p data-if="hasTitle"><strong data-text="title"></strong> <span data-if="hasResult" class="agent-result" data-text="result"></span></p>
              <p data-text="text"></p>
            </div>
          </div>
        </div>
      </section>
      <p class="sr-status" role="status" data-text="status"></p>

      <div data-if="done" class="agent-outcome">
        <section data-if="hasReady">
          <h2 data-en="Jobs you can do now">Vagas que você já pode fazer</h2>
          <div class="agent-jobs">${jobCard(false)}
          </div>
        </section>
        <section data-if="hasStretch">
          <h2 data-en="Jobs to grow into">Vagas para crescer</h2>
          <p data-if="hasTip" class="agent-tip"><svg data-icon="trending-up"></svg><span data-text="tip"></span></p>
          <p data-if="failed" class="agent-error" role="alert" data-en="Could not save. Please try again.">Não foi possível salvar. Tente novamente.</p>
          <div class="agent-jobs">${jobCard(true)}
          </div>
        </section>
        <p class="agent-muted" data-en="The agent never applies for you. You decide where to apply. A match does not predict hiring.">O agente nunca se candidata por você. Você decide onde se candidatar. Uma vaga que serve não prevê contratação.</p>
      </div>

      <details class="agent-about">
        <summary data-en="How this demo works">Como esta demonstração funciona</summary>
        <p data-en="The steps are not a recording. The agent runs each time and decides from the skills above and the ads it reads. In this demo the decisions follow written rules, not a live AI model, and the job site is a small set of sample ads. The planned version would use an AI model to read real ads and choose searches, with a job partner’s permission.">Os passos não são uma gravação. O agente roda a cada vez e decide pelas competências acima e pelos anúncios que lê. Nesta demonstração, as decisões seguem regras escritas, não um modelo de IA ao vivo, e o site de vagas é um pequeno conjunto de anúncios de exemplo. A versão planejada usaria um modelo de IA para ler anúncios reais e escolher buscas, com permissão de um parceiro de vagas.</p>
      </details>
    </div>`,
    data: ({ agent }) => agent,
  });
})();
