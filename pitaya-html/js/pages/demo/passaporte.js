// Editorial ATS-ready Age-Blind Résumé generated from learned competencies & prior experience (with live AI metering).
Pitaya.page({
  setup(ctx) {
    const { t, local, api, prefs } = Pitaya;
    const FEATURED_SKILLS = ["EML-03", "XLS-03", "XLS-05", "DOC-05", "WPP-03", "SEC-01", "CLD-04", "JOB-04"];
    const AREA_ORG = {
      finance: { pt: "Atuação em Finanças, Caixa e Conciliação", en: "Finance, Cashier & Reconciliation" },
      logistics: { pt: "Atuação em Logística, Estoque e Expedição", en: "Logistics, Inventory & Dispatch" },
      retail: { pt: "Atuação em Comércio, Vendas e Atendimento", en: "Retail, Sales & Customer Service" },
      service: { pt: "Atuação em Atendimento ao Cliente e Recepção", en: "Customer Service & Reception" },
      administrative: { pt: "Atuação em Rotinas Administrativas e Escritório", en: "Administrative & Office Operations" },
    };

    const jobs = PitayaData.currentJobs();

    const completedIds = (Pitaya.demo ? Pitaya.demo.completed : [])
      .map((id) => PitayaData.getBlueprint(id))
      .filter(Boolean)
      .map((bp) => bp.competencyId);
    const selectedSkills = new Set([...Pitaya.demo.demonstrated(), ...completedIds]);

    const paramJobId = Pitaya.param("vaga");
    let selectedJobId =
      jobs.some(j => j.id === paramJobId) ? paramJobId : (jobs.find(j => j.area === Pitaya.demo.area)?.id || jobs[0]?.id || "custom");
    let experienceArea = Pitaya.demo.area || "finance";
    let targetRole = "";
    let city = "São Paulo/SP, Brasil";
    let customJobDesc = "";
    let busy = false;
    let copied = false;
    let resume = null;
    let metrics = null;

    function activeJob() {
      if (selectedJobId === "custom") return null;
      const found = jobs.find((j) => j.id === selectedJobId);
      return found ? PitayaData.jobForLanguage(found, prefs.language) : null;
    }

    function applyJobDefaults() {
      const job = activeJob();
      if (!job) return;
      targetRole = job.title;
      city = job.location;
    }
    applyJobDefaults();

    async function refreshMetrics() {
      try {
        metrics = await api("getDemoAiMetrics", {}, { anonymous: true });
      } catch {
        metrics = null;
      }
      ctx.update();
    }

    async function generateResume() {
      busy = true;
      copied = false;
      ctx.update();
      try {
        const job = activeJob();
        const jobRequirements = job
          ? [...(job.requiredSkills || []), ...(job.preferredSkills || [])]
          : customJobDesc
              .split(/[,;\n]+/)
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 8);
        resume = await api(
          "generateDemoResume",
          {
            experienceArea,
            targetRole,
            jobRequirements,
            jobDescription: job ? job.description : customJobDesc,
            skillIds: [...selectedSkills],
            language: prefs.language,
          },
          { anonymous: true },
        );
      } catch {
        resume = null;
      } finally {
        busy = false;
        await refreshMetrics();
      }
    }

    function buildPlainAtsText() {
      if (!resume) return "";
      const session = Pitaya.auth && Pitaya.auth.getSession ? Pitaya.auth.getSession() : null;
      const headerName = session ? session.name : Pitaya.demo.profile.name;
      const keywords = [
        ...new Set([...(resume.demonstratedSkills || []), ]),
      ];
      return [
        headerName.toUpperCase(),
        targetRole || resume.headline,
        city,
        "",
        t("RESUMO PROFISSIONAL", "PROFESSIONAL SUMMARY"),
        resume.summary,
        "",
        t("EXPERIENCIA PROFISSIONAL", "PROFESSIONAL EXPERIENCE"),
        `${local(AREA_ORG[experienceArea] || AREA_ORG.finance)} — ${targetRole || resume.headline}`,
        ...(resume.transferableSkills || []).map((s) => `- ${s}`),
        "",
        t("FORMACAO E QUALIFICACOES", "EDUCATION & QUALIFICATIONS"),
        t("Competencias Digitais para o Trabalho — Pitaya", "Digital Workplace Competencies — Pitaya"),
        "",
        t("PROFICIENCIAS TECNICAS E PALAVRAS-CHAVE", "TECHNICAL PROFICIENCIES & KEYWORDS"),
        keywords.join(" | "),
      ].join("\n");
    }

    async function copyAtsText() {
      const plain = buildPlainAtsText();
      if (!plain) return;
      try {
        await navigator.clipboard.writeText(plain);
        copied = true;
        ctx.update();
      } catch {
        /* Clipboard unavailable */
      }
    }

    function downloadAtsTxt() {
      const plain = buildPlainAtsText();
      if (!plain) return;
      const blob = new Blob([plain], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "curriculo-ats-pitaya.txt";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    // Generate immediately on load so the editorial ATS sheet is visible right away.
    generateResume();

    return () => {
      const session = Pitaya.auth && Pitaya.auth.getSession ? Pitaya.auth.getSession() : null;
      const candidateName = session ? session.name : Pitaya.demo.profile.name;
      const skillOptions = [...new Set([...FEATURED_SKILLS, ...completedIds, ...Pitaya.demo.demonstrated()])].map((id) => PitayaData.getCompetency(id))
        .filter(Boolean)
        .map((comp) => ({
          key: comp.id,
          label: `${local(comp.name)} (${comp.id})`,
          checked: selectedSkills.has(comp.id),
          toggle: (event) => {
            if (event.target.checked) selectedSkills.add(comp.id);
            else selectedSkills.delete(comp.id);
            ctx.update();
          },
        }));

      const uniqueProficiencies = resume
        ? [...new Set([...(resume.demonstratedSkills || []), ])]
        : [];

      const u = metrics && metrics.measuredUsage;
      const metricsLine = u
        ? t(
            `Chamadas reais à IA: ${u.providerCalls} (sucesso: ${u.successes}, falhas: ${u.failures}, cache: ${u.cacheHits}) · Tokens reais: ${u.totalTokens} · Limite diário demo: ${metrics.limits.demoDailyCalls}/dia.`,
            `Live AI calls: ${u.providerCalls} (success: ${u.successes}, failures: ${u.failures}, cache hits: ${u.cacheHits}) · Real tokens: ${u.totalTokens} · Demo daily cap: ${metrics.limits.demoDailyCalls}/day.`,
          )
        : t(
            "Inicie o servidor local para ver o consumo real de chamadas e tokens em tempo real.",
            "Start the local server to view real-time AI call and token metrics.",
          );

      const currentJob = activeJob();
      const jobReqPreview = currentJob
        ? t(
            `Requisitos desta vaga usados no ATS: ${[...currentJob.requiredSkills, ...(currentJob.preferredSkills || [])].join(" · ")}`,
            `Vacancy requirements matched for ATS: ${[...currentJob.requiredSkills, ...(currentJob.preferredSkills || [])].join(" · ")}`,
          )
        : "";

      return {
        jobOptions: jobs.map(job => ({
          key: job.id, id: job.id,
          label: PitayaData.jobForLanguage(job, prefs.language).title + " — " + job.company,
        })),
        selectedJobId,
        setSelectedJob: (event) => {
          selectedJobId = event.target.value;
          applyJobDefaults();
          generateResume();
        },
        isCustomJob: selectedJobId === "custom",
        jobReqPreview,
        customJobDesc,
        setCustomJobDesc: (event) => {
          customJobDesc = event.target.value;
          ctx.update();
        },
        experienceArea,
        setExperienceArea: (event) => {
          experienceArea = event.target.value;
          ctx.update();
        },
        targetRole,
        setTargetRole: (event) => {
          targetRole = event.target.value;
          ctx.update();
        },
        city,
        setCity: (event) => {
          city = event.target.value;
          ctx.update();
        },
        skillOptions,
        busy,
        generateLabel: busy
          ? t("Atualizando currículo ATS…", "Updating ATS résumé…")
          : t("Atualizar currículo ATS com IA", "Update ATS résumé with AI"),
        generateResume,
        copyAtsText,
        downloadAtsTxt,
        atsChecklist: resume && resume.atsChecklist ? resume.atsChecklist : "",
        copyLabel: copied
          ? t("✓ Texto ATS copiado!", "✓ ATS text copied!")
          : t("Copiar texto pronto para ATS", "Copy ATS-ready plain text"),
        printResume: () => window.print(),
        hasResume: Boolean(resume),
        candidateName,
        displayRole: targetRole || (resume ? resume.headline : ""),
        experienceOrg: local(AREA_ORG[experienceArea] || AREA_ORG.finance),
        trainingSubtitle: t(
          `${selectedSkills.size} competências digitais praticadas e demonstradas (sem exigência de ano de formatura)`,
          `${selectedSkills.size} digital competencies practiced and demonstrated (no graduation year required)`,
        ),
        resumeBadge:
          resume && resume.aiGenerated
            ? t(`✨ Gerado por IA (${resume.model}) · Sem idade`, `✨ Generated by AI (${resume.model}) · Age-blind`)
            : t("Pitaya · Modelo ATS revisado · Sem idade", "Pitaya · Reviewed ATS template · Age-blind"),
        summary: resume ? resume.summary : "",
        transferableSkills: (resume ? resume.transferableSkills : []).map((text, i) => ({
          key: `t-${i}`,
          text,
        })),
        proficiencyRows: uniqueProficiencies.map((text, i) => ({
          key: `p-${i}`,
          text,
        })),
        metricsLine,
        refreshMetrics,
      };
    };
  },
});
