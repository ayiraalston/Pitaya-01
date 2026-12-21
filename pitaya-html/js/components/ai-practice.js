// Shared by the dashboard and lesson pages. Practice never changes diagnostic evidence.
Pitaya.component("ai-practice", {
  template: `
    <section class="card-botanical mt-6 p-5 sm:p-8" id="practice" aria-labelledby="ai-practice-heading">
      <h2 id="ai-practice-heading" class="text-2xl text-primary" data-en="Practice with AI">Praticar com IA</h2>
      <p class="mt-2 text-sm" data-en="Choose a skill. AI adapts the work example to your experience. Practice does not change your score.">Escolha uma competência. A IA adapta o exemplo à sua experiência. A prática não altera sua nota.</p>
      <label class="block mt-4 font-semibold" for="practice-topic" data-en="Skill">Competência</label>
      <select id="practice-topic" class="w-full min-h-12 rounded-xl border bg-background px-3" data-bind="value:topic onchange:changeTopic disabled:aiBusy">
        <option data-each="topics" data-bind="value:id" data-text="label"></option>
      </select>
      <div class="mt-4 flex flex-wrap items-center gap-3">
        <div class="w-full">
          <label class="mb-2 block text-sm font-semibold" for="ai-area" data-en="Work setting">Área de trabalho</label>
          <select id="ai-area" class="min-h-12 w-full rounded-xl border bg-background px-4" data-bind="value:aiArea onchange:setAiArea disabled:aiBusy">
            <option value="finance" data-en="Finance &amp; cashier">Finanças e caixa</option>
            <option value="retail" data-en="Retail &amp; sales">Comércio e vendas</option>
            <option value="service" data-en="Customer service &amp; reception">Atendimento e recepção</option>
            <option value="administrative" data-en="Administrative &amp; office">Administrativo e escritório</option>
            <option value="logistics" data-en="Inventory &amp; logistics">Estoque e logística</option>
          </select>
        </div>
        <button class="button-main" type="button" data-bind="disabled:aiBusy onclick:generateAiQuestion" data-text="aiQuestionButton"></button>
      </div>
      <p class="mt-3" role="status" data-text="status"></p>
      <div data-if="aiQuestion" class="mt-5 rounded-2xl border bg-background p-5">
        <p class="mt-2 text-sm text-muted-foreground" data-text="aiScenario"></p>
        <p class="mt-3 font-semibold text-primary" data-text="aiPrompt"></p>
        <div class="mt-4 space-y-2">
          <button data-each="aiOptions" type="button" class="flex min-h-12 w-full items-center gap-3 rounded-xl border bg-background p-4 text-left transition hover:bg-muted" data-class="picked ? bg-secondary : bg-background" data-bind="onclick:choose disabled:aiPicked">
            <strong class="text-primary" data-text="id"></strong>
            <span data-text="label"></span>
          </button>
        </div>
        <div data-if="aiPicked" class="mt-4 rounded-2xl p-4" data-class="aiCorrect ? bg-accent : bg-secondary" role="status">
          <strong data-text="aiFeedbackTitle"></strong>
          <p class="mt-1 text-sm" data-text="aiExplanation"></p>
        </div>
      </div>
    </section>`,
  data: ({ panel }) => panel,
});

Pitaya.practicePanel = (ctx, initialTopic) => {
  const { t, demo, prefs, local } = Pitaya;
  let topic = initialTopic || PitayaData.topicSkills[demo.answers.q7[0]] ||
    demo.plan()[0]?.skillId || demo.queue[0].competencyId;
  let area = demo.experienceArea;
  let busy = false, picked = "", question = null, failed = false, language;
  function clear() {
    question = null;
    picked = "";
    failed = false;
  }
  async function generate() {
    if (busy) return;
    clear();
    busy = true;
    language = prefs.language;
    ctx.update();
    try {
      question = await Pitaya.api("generateDemoPracticeQuestion", {
        competencyId: topic, experienceArea: area, language,
      });
    } catch {
      failed = true;
    } finally {
      busy = false;
      ctx.update();
    }
  }
  return () => {
    if (!busy && language !== prefs.language) clear();
    const correct = picked && picked === question?.correctOption;
    const status = failed ? t("Não foi possível conectar. Tente novamente.", "Could not connect. Try again.")
      : busy ? t("Preparando a questão…", "Preparing your question…")
      : !question ? "" : question.aiGenerated
        ? t("Exemplo adaptado por IA · Questão revisada", "AI-adapted example · Reviewed question")
        : question.reason === "disabled" ? t("IA desativada neste servidor. Questão do catálogo.", "AI is disabled on this server. Using a catalog question.")
        : question.reason === "unconfigured" ? t("IA não configurada neste servidor. Questão do catálogo.", "AI is not configured on this server. Using a catalog question.")
        : t("IA indisponível agora. Questão do catálogo.", "AI temporarily unavailable. Using a catalog question.");
    return {
      topic, topics: PitayaData.competencies.map(c => ({ key: c.id, id: c.id, label: local(c.name) })),
      changeTopic(event) { topic = event.target.value; clear(); ctx.update(); },
      aiArea: area, setAiArea(event) { area = event.target.value; clear(); ctx.update(); },
      aiBusy: busy, status, generateAiQuestion: generate,
      aiQuestionButton: question ? t("Outra questão", "Another question") : t("Gerar questão com IA", "Generate practice with AI"),
      aiQuestion: Boolean(question), aiScenario: question?.scenario, aiPrompt: question?.prompt,
      aiOptions: (question?.options || []).map(opt => ({
        ...opt, key: opt.id, picked: picked === opt.id, choose() { picked = opt.id; ctx.update(); },
      })),
      aiPicked: Boolean(picked), aiCorrect: correct,
      aiFeedbackTitle: correct ? t("Muito bem!", "Well done!") : t("Vamos revisar juntos.", "Let’s review together."),
      aiExplanation: question?.explanation,
    };
  };
};
