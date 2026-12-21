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

    const completedIds = (Pitaya.demo ? Pitaya.demo.completed : [])
      .map((id) => PitayaData.getBlueprint(id))
      .filter(Boolean)
      .map((bp) => bp.competencyId);
    const selectedSkills = new Set(["EML-03", "XLS-03", "SEC-01", ...completedIds]);

    function availableJobs() {
      if (typeof PitayaData.matchOpportunities === "function") {
        return PitayaData.matchOpportunities([], prefs.language) || [];
      }
      if (Array.isArray(PitayaData.currentJobs)) {
        return PitayaData.currentJobs.map((j) => PitayaData.jobForLanguage(j, prefs.language));
      }
      return [];
    }

    function inferAreaFromJob(job) {
      const text = `${job.title || ""} ${job.description || ""} ${job.pathway || ""}`.toLowerCase();
      if (/financ|caixa|contab|fatur/.test(text)) return "finance";
      if (/log[ií]st|estoq|exped/.test(text)) return "logistics";
      if (/vend|varej|com[eé]rc|loja/.test(text)) return "retail";
      if (/atend|sac|chat|recep|client/.test(text)) return "service";
      return "administrative";
    }

    const initialJobs = availableJobs();
    const paramJobId = Pitaya.param("vaga");
    let selectedJobId = initialJobs.some((j) => j.id === paramJobId)
      ? paramJobId
      : initialJobs[0]
        ? initialJobs[0].id
        : "custom";
    let experienceArea = "finance";
    let targetRole = t("Auxiliar Financeiro", "Finance Assistant");
    let city = "São Paulo/SP, Brasil";
    let customJobDesc = "";
    let busy = false;
    let copied = false;
    let resume = null;
    let metrics = null;

    function activeJob() {
      if (selectedJobId === "custom") return null;
      return availableJobs().find((j) => j.id === selectedJobId) || null;
    }

    function applyJobDefaults() {
      const job = activeJob();
      if (!job) return;
      experienceArea = inferAreaFromJob(job);
      targetRole = job.title || targetRole;
      city = job.location || city;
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
        ...new Set([...(resume.demonstratedSkills || []), ...(resume.atsKeywords || [])]),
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
      const skillOptions = FEATURED_SKILLS.map((id) => PitayaData.getCompetency(id))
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
        ? [...new Set([...(resume.demonstratedSkills || []), ...(resume.atsKeywords || [])])]
        : [];

      const u = metrics && metrics.measuredUsage;
      const metricsLine = u
        ? t(
            `Chamadas reais à IA: ${u.providerCalls} (sucesso: ${u.successes}, falhas: ${u.failures}, cache: ${u.cacheHits}) · Tokens reais: ${u.totalTokens} · Limite diário demo: ${metrics.limits.demoDailyCalls}/dia · Custo free-tier: US$ 0.`,
            `Live AI calls: ${u.providerCalls} (success: ${u.successes}, failures: ${u.failures}, cache hits: ${u.cacheHits}) · Real tokens: ${u.totalTokens} · Demo daily cap: ${metrics.limits.demoDailyCalls}/day · Free-tier cost: US$ 0.`,
          )
        : t(
            "Inicie o servidor local para ver o consumo real de chamadas e tokens em tempo real.",
            "Start the local server to view real-time AI call and token metrics.",
          );

      const jobsList = availableJobs();
      const jobOptions = [
        ...jobsList.map((j) => ({
          key: j.id,
          id: j.id,
          label: `${j.title} — ${j.company} (${j.location})`,
        })),
        {
          key: "custom",
          id: "custom",
          label: t("Outra vaga (informar cargo e requisitos)", "Another vacancy (enter role and requirements)"),
        },
      ];
      const currentJob = activeJob();
      const currentReqs = currentJob
        ? [...new Set([...(currentJob.requiredSkills || []), ...(currentJob.preferredSkills || [])])]
        : [];
      const jobReqPreview = currentJob && currentReqs.length
        ? t(
            `Requisitos desta vaga usados no ATS: ${currentReqs.join(" · ")}`,
            `Vacancy requirements matched for ATS: ${currentReqs.join(" · ")}`,
          )
        : "";

      return {
        jobOptions,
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
