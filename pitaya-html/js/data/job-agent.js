// The job agent: it has a goal, uses tools, looks at what came back and decides the next step.
// The decisions are written rules over reviewed summaries, not a live AI model.
// It never receives age, name or email. Plain script, shared by the pages and the tests.
(function (root) {
  "use strict";
  const data = (root.PitayaData = root.PitayaData || {});
  const text = (pt, en) => ({ pt, en });

  const TARGET = { ready: 3, stretch: 2, searches: 5 };

  // What an ad says → the skill it needs.
  const SKILL_WORDS = {
    "EML-03": /e-mails com dados/i,
    "EML-04": /relatar problemas/i,
    "DOC-05": /em PDF/i,
    "XLS-03": /conferir (os )?totais/i,
    "XLS-05": /\bfiltrar\b/i,
    "ERP-01": /acompanhar pedidos/i,
    "CLD-04": /somente leitura/i,
    "VDO-02": /entrevista por vídeo/i,
    "WPP-03": /reclamações/i,
    "CRM-01": /cadastro de clientes/i,
    "POS-03": /pagamentos por Pix/i,
    "INV-02": /atualizar o estoque/i,
  };
  const WARNINGS = [
    { sign: /\btaxa\b|\bpague\b/i, why: text("pede dinheiro para contratar", "asks for money before hiring") },
    { sign: /\bsenha\b/i, why: text("pede uma senha", "asks for a password") },
  ];

  // Words the agent can type in the job site's search box.
  const AREAS = {
    finance: text("financeiro", "finance"),
    administrative: text("administrativo", "administrative"),
    service: text("atendimento", "customer service"),
    retail: text("loja", "store"),
  };
  const SKILL_SEARCH = {
    "EML-03": text("e-mails", "emails"),
    "EML-04": text("relatar problemas", "report problems"),
    "DOC-05": text("PDF", "PDF"),
    "XLS-03": text("planilhas", "spreadsheets"),
    "XLS-05": text("filtrar", "filter"),
    "ERP-01": text("pedidos", "orders"),
    "CLD-04": text("somente leitura", "view-only"),
    "VDO-02": text("entrevista por vídeo", "video interview"),
    "WPP-03": text("WhatsApp", "WhatsApp"),
    "CRM-01": text("cadastro de clientes", "customer registration"),
    "POS-03": text("caixa", "checkout"),
    "INV-02": text("estoque", "stock"),
  };
  // Past work (question q4) → an area worth trying.
  const EXPERIENCE = {
    admin: "administrative", education: "administrative", logistics: "administrative",
    finance: "finance", customer: "service", community: "service",
    retail: "retail", food: "retail", entrepreneur: "retail",
  };

  // ---- Tools ----
  // "administrativo" also finds "administrativos" and "administrativa".
  const simple = (value) =>
    value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const searchAds = (jobs, words) => {
    const wanted = simple(words).replace(/o$/, "");
    return jobs.filter((job) => simple(`${job.title.pt} ${job.ad.pt}`).includes(wanted));
  };
  const readSkills = (job) =>
    job.skillIds ?? Object.keys(SKILL_WORDS).filter((id) => SKILL_WORDS[id].test(job.ad.pt));
  const findWarning = (job) => WARNINGS.find(({ sign }) => sign.test(job.ad.pt));

  function compare(job, have) {
    const warning = findWarning(job);
    const skills = readSkills(job);
    const matched = skills.filter((id) => have.includes(id));
    const missing = skills.filter((id) => !have.includes(id));
    const result = warning ? "unsafe"
      : !missing.length ? "ready"
      : missing.length <= 2 && (matched.length || missing.length === 1) ? "stretch"
      : "far";
    return { job, matched, missing, warning: warning && warning.why, result };
  }

  /**
   * profile: { area, experience: [q4 answers], have: [skill ids the person showed] }
   * Returns the steps in the order they happened, and what the agent chose.
   */
  function runJobAgent(profile, jobs = data.currentJobs().map(job => ({
    id: job.id, area: job.area, city: job.city, company: job.company, place: job.location, url: job.applicationUrl, expiresAt: job.expiresAt,
    title: text(job.title, job.english.title), ad: text(job.description, job.english.description),
    mode: text(job.workMode, job.english.workMode), skillIds: job.skillIds,
  }))) {
    const name = (id) => data.getCompetency(id).name;
    const join = (ids, language) => ids.map((id) => name(id)[language]).join(", ");
    const have = profile.have || [];
    const area = AREAS[profile.area] ? profile.area : "administrative";
    // Someone who showed every skill has nothing left to grow into here.
    const GOAL = { ...TARGET, stretch: Object.keys(SKILL_WORDS).every((id) => have.includes(id)) ? 0 : TARGET.stretch };
    const steps = [];
    const read = new Map(); // job id → comparison
    const tried = new Set();
    const kept = (result) => [...read.values()].filter((item) => item.result === result);
    const counts = () => ({
      ready: kept("ready").length, stretch: kept("stretch").length,
      unsafe: kept("unsafe").length, far: kept("far").length,
      read: read.size, searches: tried.size,
    });
    const step = (type, content) => steps.push({ type, ...content, counts: counts() });

    step("goal", {
      text: text(
        `Encontrar ${GOAL.ready} vagas que você já pode fazer${GOAL.stretch ? ` e ${GOAL.stretch} que valem aprender algo novo` : ""}.`,
        `Find ${GOAL.ready} jobs you can do now${GOAL.stretch ? ` and ${GOAL.stretch} worth learning something new for` : ""}.`),
    });

    /** Looks at everything read so far and picks the next search, or stops. */
    function decide() {
      const now = counts();
      const search = (words, why) => ({ words, why });
      if (!tried.size) {
        const first = AREAS[area];
        return search(first, text(
          `Seu objetivo é a área “${first.pt}”, então começo por ela.`,
          `Your goal is “${first.en}” work, so I start there.`));
      }
      if (now.ready >= GOAL.ready && now.stretch >= GOAL.stretch) return null;
      if (tried.size >= GOAL.searches) return null;

      if (now.ready < GOAL.ready) {
        const found = now.ready
          ? text(`Até agora, ${now.ready} de ${GOAL.ready} vagas servem para você hoje.`,
            `So far, ${now.ready} of ${GOAL.ready} jobs fit you today.`)
          : text("Nenhuma vaga que li serve para você hoje.", "None of the ads I read fit you today.");
        const other = (profile.experience || []).map((id) => EXPERIENCE[id])
          .find((id) => id && !tried.has(AREAS[id].pt));
        if (other) return search(AREAS[other], text(
          `${found.pt} Você já trabalhou em outra área, então mudo o plano e procuro “${AREAS[other].pt}”.`,
          `${found.en} You have experience in another area, so I change the plan and look for “${AREAS[other].en}”.`));
        // Prefer the skill that helped least so far: it has the most unseen ads to offer.
        const uses = (id) => [...read.values()].filter((item) => item.matched.includes(id)).length;
        const strength = have.filter((id) => SKILL_SEARCH[id] && !tried.has(SKILL_SEARCH[id].pt))
          .sort((a, b) => uses(b) - uses(a))[0];
        if (strength) return search(SKILL_SEARCH[strength], text(
          `${found.pt} Deixo o nome do cargo de lado e procuro pelo que você sabe fazer: “${name(strength).pt}”.`,
          `${found.en} I stop searching by job title and search by something you can do: “${name(strength).en}”.`));
      }
      if (now.stretch < GOAL.stretch) {
        const wanted = mostWanted().find((item) => !tried.has(SKILL_SEARCH[item.id].pt));
        if (wanted) return search(SKILL_SEARCH[wanted.id], text(
          `Faltam vagas para você crescer. Os anúncios que li pedem muito “${name(wanted.id).pt}”, então procuro por isso.`,
          `I still need jobs you could grow into. The ads I read often ask for “${name(wanted.id).en}”, so I search for that.`));
        const next = Object.keys(SKILL_SEARCH)
          .find((id) => !have.includes(id) && !tried.has(SKILL_SEARCH[id].pt));
        if (next) return search(SKILL_SEARCH[next], text(
          `Você já atende ao que li. Procuro algo novo para aprender: “${name(next).pt}”.`,
          `You already meet what I read. I look for something new to learn: “${name(next).en}”.`));
      }
      return null;
    }

    /** Missing skills in the safe ads read so far, the most requested first. */
    function mostWanted() {
      const times = {};
      for (const item of read.values())
        if (item.result !== "unsafe") for (const id of item.missing) times[id] = (times[id] || 0) + 1;
      return Object.entries(times).map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count);
    }

    for (let next = decide(); next; next = decide()) {
      step("decision", { text: next.why });
      const found = !tried.size && jobs.some(job => job.area)
        ? jobs.filter(job => job.area === area)
        : searchAds(jobs, next.words.pt);
      tried.add(next.words.pt);
      const fresh = found.filter((job) => !read.has(job.id));
      const repeated = found.length - fresh.length;
      step("search", {
        words: next.words,
        text: text(
          `${found.length} ${found.length === 1 ? "anúncio encontrado" : "anúncios encontrados"}${repeated ? `, ${repeated} já lidos` : ""}.`,
          `${found.length} ${found.length === 1 ? "ad" : "ads"} found${repeated ? `, ${repeated} already read` : ""}.`),
      });
      for (const job of fresh) {
        const item = { ...compare(job, have), search: tried.size };
        read.set(job.id, item);
        const reason = {
          unsafe: () => text(`Sinal de golpe: ${item.warning.pt}.`, `Scam warning: it ${item.warning.en}.`),
          ready: () => text(`Competências em comum: ${join(item.matched, "pt")}.`,
            `Matching skills: ${join(item.matched, "en")}.`),
          stretch: () => text(`Falta: ${join(item.missing, "pt")}.`, `Missing: ${join(item.missing, "en")}.`),
          far: () => text(`Pede várias coisas que você ainda não mostrou: ${join(item.missing, "pt")}.`,
            `Asks for several skills you have not shown yet: ${join(item.missing, "en")}.`),
        }[item.result]();
        step("read", { job, result: item.result, text: reason });
      }
    }

    const now = counts();
    const complete = now.ready >= GOAL.ready && now.stretch >= GOAL.stretch;
    const closest = (a, b) => Number(b.job.area === area) - Number(a.job.area === area)
      || Number(b.job.city === profile.city) - Number(a.job.city === profile.city)
      || b.matched.length - a.matched.length || a.missing.length - b.missing.length || a.search - b.search;
    const ready = kept("ready").sort(closest).slice(0, GOAL.ready);
    const stretch = kept("stretch").sort(closest).slice(0, GOAL.stretch);
    step("finish", {
      text: complete
        ? text("Objetivo cumprido. Paro de procurar.", "Goal reached. I stop searching.")
        : text(`Não encontrei tudo: ${Math.min(now.ready, GOAL.ready)} de ${GOAL.ready} para agora e ${Math.min(now.stretch, GOAL.stretch)} de ${GOAL.stretch} para crescer. Prefiro dizer isso a mostrar vagas que não servem.`,
          `I did not find everything: ${Math.min(now.ready, GOAL.ready)} of ${GOAL.ready} for now and ${Math.min(now.stretch, GOAL.stretch)} of ${GOAL.stretch} to grow into. I would rather say so than show jobs that do not fit.`),
    });

    // The one skill that would turn the most "almost" ads into jobs the person can do now.
    const opens = {};
    for (const item of kept("stretch"))
      if (item.missing.length === 1) opens[item.missing[0]] = (opens[item.missing[0]] || 0) + 1;
    const [best] = Object.entries(opens).sort((a, b) => b[1] - a[1]);

    return {
      steps, ready, stretch, complete, goal: GOAL, counts: now,
      bestSkill: best ? { id: best[0], jobs: best[1] } : null,
    };
  }

  Object.assign(data, { runJobAgent, jobAgentSkills: Object.keys(SKILL_WORDS), jobAgentAreas: AREAS });
  if (typeof module !== "undefined") module.exports = data;
})(typeof globalThis !== "undefined" ? globalThis : window);
