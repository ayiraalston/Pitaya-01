// Resume a partially completed browser-only diagnostic.
Pitaya.page({
  setup(ctx) {
    const { t, local, demo } = Pitaya;
    if (!demo.configured) return Pitaya.go("questionario.html");
    let questions = demo.queue;
    let index = questions.findIndex(q => !demo.responses[q.id]);
    if (index < 0) index = questions.length;
    let started = index > 0;
    let selected = "";
    let formula = "";
    const needsFormula = () => Boolean(questions[index]?.formula);

    function next() {
      if (needsFormula() && formula.trim()) {
        // Compare text only. Never execute a learner's spreadsheet formula.
        const normalized = formula.replace(/\s/g, "").toUpperCase();
        selected = /^=(SUM|SOMA)\(\$?C\$?3:\$?C\$?7\)$/.test(normalized) ? "A" : "D";
      }
      if (!selected || !questions[index]) return;
      demo.responses[questions[index].id] = selected;
      demo.save();
      questions = demo.queue;
      index = questions.findIndex(q => !demo.responses[q.id]);
      if (index < 0) index = questions.length;
      window.scrollTo?.(0, 0);
      selected = "";
      formula = "";
      ctx.update();
    }
    function retry() {
      demo.resetQuiz();
      questions = demo.queue;
      window.scrollTo?.(0, 0);
      index = 0;
      selected = "";
      formula = "";
      ctx.update();
    }
    return () => {
      const finished = index === questions.length;
      const results = demo.results();
      const labels = (id, chosen = demo.answers[id]) => PitayaData.onboardingQuestions.find(item => item.id === id).options
        .filter(o => chosen.includes(o.id)).map(o => local(o.label)).join(" · ");
      const current = questions[index];
      const field = current?.field && labels("q4", [current.field]);
      const skill = current && local(PitayaData.getCompetency(current.competencyId).name);
      const transfer = results.filter(r => r.field).map(r =>
        labels("q4", [r.field]) + " → " + local(r.name)).join(" · ");
      return {
        instructions: !started,
        asking: started && !finished,
        finished,
        transfer,
        heading: skill,
        connection: field ? t("Da sua experiência em " + field, "From your experience in " + field) : "",
        stage: current?.branch === "challenge" ? t("Desafio", "Challenge")
          : current?.branch === "review" ? t("Outra tentativa", "Try another example")
          : t("Tarefa de trabalho", "Workplace task"),
        formulaPrompt: needsFormula() ? local(current.prompt) : "",
        career: labels("q5"),
        tools: labels("q6"),
        experience: labels("q4"),
        selectedTopic: labels("q7"),
        continueLabel: t("Continuar", "Continue"),
        start: () => { started = true; ctx.update(); },
        number: index + 1,
        total: questions.length,
        question: questions[index],
        selected,
        select: id => { selected = id; ctx.update(); },
        formulaTask: needsFormula(), formula,
        setFormula(event) { formula = event.target.value; selected = ""; ctx.update(); },
        unsure() { formula = ""; selected = "D"; next(); },
        cannotContinue: needsFormula() ? !formula.trim() : !selected,
        next, retry,
        correct: results.reduce((total, r) => total + r.correct, 0),
        results: results.map(r => ({
          key: r.skillId,
          label: local(r.name) + " · " + r.correct + "/2 · " + (r.demonstrated
            ? t("Demonstrada", "Demonstrated") : t("Praticar", "Practice")),
        })),
      };
    };
  },
});
