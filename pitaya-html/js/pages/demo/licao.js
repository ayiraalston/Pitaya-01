// Demo lesson: licao.html?id=lesson-xls-sum. Includes optional AI extra practice & simpler explanation.
Pitaya.page({
  setup(ctx) {
    const { t, local, demo, api, prefs } = Pitaya;
    const { lessonExamples } = PitayaData;
    const lesson = demo.blueprint(demo.lesson().id);
    const example = lessonExamples[lesson.competencyId];
    const questions = demo.practice(lesson.competencyId);
    const previous = demo.practiceProgress?.[lesson.id];
    let index = previous?.index ?? 0;
    let streak = previous?.streak ?? 0;
    let mistakes = previous?.mistakes ?? 0;
    let selected = "";
    let checked = false;
    let correct = false;

    // Optional AI study practice state (never affects credential grading).
    let aiArea = "finance";
    let aiBusy = false;
    let aiQuestion = null;
    let aiPicked = "";
    let simpleText = "";
    let simpleAi = false;

    let tip = null;
    let loadingTip = false;

    async function explain() {
      if (loadingTip || !checked || correct) return;
      loadingTip = true;
      ctx.update();
      const question = questions[index];
      const focus = {
        "XLS-03-Q003": 1, "XLS-05-Q002": 3, "SEC-01-Q001": 3, "SEC-01-DEMO": 3,
        "SEC-05-Q001": 3, "SEC-05-DEMO": 3, "DIG-02-Q001": 1, "DIG-02-DEMO": 1,
        "VDO-02-Q001": 1, "VDO-02-DEMO": 2, "DOC-05-Q001": 1, "DOC-05-Q002": 3,
        "EML-03-Q004": 3, "JOB-04-Q002": 3, "WPP-03-Q002": 3, "POS-03-DEMO": 3,
      };
      const fallback = { step: focus[question.id] || 2, aiSelected: false };
      tip = fallback;
      try {
        if (location.protocol !== "file:") {
          const response = await Promise.race([
            Pitaya.api("practiceHint", {
              lessonId: lesson.id, questionId: questions[index].id, choice: selected,
            }, { anonymous: true }),
            new Promise(resolve => setTimeout(() => resolve(fallback), 4000)),
          ]);
          if (response.aiSelected && Number.isInteger(response.step) && example.steps[response.step - 1]) tip = response;
        }
      } catch {
        // Offline demo uses the same approved example.
      } finally {
        loadingTip = false;
        ctx.update();
      }
    }

    // Practice never changes diagnostic evidence. A miss requires two different checks again.
    function next() {
      if (!selected || loadingTip) return;
      if (!checked) {
        correct = demo.isCorrect(questions[index], selected);
        checked = true;
        streak = correct ? streak + 1 : 0;
        if (!correct) mistakes++;
      } else if (streak >= 2) {
        delete demo.practiceProgress[lesson.id];
        demo.complete(lesson.id);
        return Pitaya.go("conclusao.html", { id: lesson.id });
      } else {
        index = (index + 1) % questions.length;
        demo.practiceProgress[lesson.id] = { index, streak, mistakes };
        demo.save();
        tip = null;
        selected = "";
        checked = false;
      }
      ctx.update();
    }

    async function generateAiQuestion() {
      aiBusy = true;
      aiPicked = "";
      ctx.update();
      try {
        aiQuestion = await api(
          "generateDemoPracticeQuestion",
          { competencyId: lesson.competencyId, experienceArea: aiArea, language: prefs.language },
          { anonymous: true },
        );
      } catch {
        aiQuestion = null;
      } finally {
        aiBusy = false;
        ctx.update();
      }
    }

    async function simplifyExplanation() {
      const current = questions[index];
      aiBusy = true;
      ctx.update();
      try {
        const res = await api(
          "explainDemoSimpler",
          {
            topic: local(lesson.title),
            originalExplanation: local(current.explanation),
            experienceArea: aiArea,
            language: prefs.language,
          },
          { anonymous: true },
        );
        simpleText = res.explanation;
        simpleAi = Boolean(res.aiGenerated);
      } catch {
        simpleText = local(current.explanation);
        simpleAi = false;
      } finally {
        aiBusy = false;
        ctx.update();
      }
    }

    return () => {
      const question = questions[index];
      const aiCorrect = Boolean(aiQuestion && aiPicked === aiQuestion.correctOption);
      return {
        title: local(lesson.title),
        summary: local(lesson.summary),
        situation: local(example.situation),
        steps: example.steps.map(({ screen, action }, key) => ({
          key, screen: local(screen), action: local(action), number: key + 1,
        })),
        progress: t(`Acertos seguidos: ${streak} de 2`, `Consecutive correct answers: ${streak} of 2`),
        review: checked && !correct,
        explain, loadingTip,
        canExplain: checked && !correct && (!tip || loadingTip),
        explainLabel: loadingTip ? t("Buscando dica…", "Finding a hint…") : t("Ver dica da Lia", "Get a hint from Lia"),
        tip: tip && !loadingTip && [example.steps[tip.step - 1].screen, example.steps[tip.step - 1].action].map(local).join(" — "),
        tipSource: tip?.aiSelected ? t("Passo selecionado por IA", "Step selected by AI")
          : t("Dica do exemplo", "Hint from the example"),
        hint: t("Revise o exemplo acima e tente outra pergunta sobre o mesmo tema.",
          "Review the example above and try another question on the same topic."),
        pause: mistakes >= 2 && streak < 2,
        question,
        selected,
        select: (id) => {
          if (checked) return;
          selected = id;
          ctx.update();
        },
        checked,
        correct,
        feedbackTitle: correct
          ? t("Isso mesmo!", "That’s right!")
          : t("Vamos entender.", "Let’s understand."),
        explanation: local(question.explanation),
        cannotContinue: !selected || loadingTip,
        next,
        nextLabel: !checked
          ? t("Verificar resposta", "Check answer")
          : streak >= 2
            ? t("Concluir lição", "Complete lesson")
            : correct ? t("Continuar", "Continue") : t("Praticar o mesmo tema", "Practice this topic again"),

        // AI extra practice bindings
        aiArea,
        setAiArea: (event) => {
          aiArea = event.target.value;
          ctx.update();
        },
        aiBusy,
        aiQuestionButton: aiBusy
          ? t("Gerando com IA…", "Generating with AI…")
          : t("Gerar questão prática com IA", "Generate AI practice question"),
        simplifyButton: aiBusy
          ? t("Adaptando…", "Adapting…")
          : t("Explicar com exemplo da minha área", "Explain with my work area"),
        simpleText,
        simpleBadge: simpleAi
          ? t("✨ Explicação adaptada por IA agora", "✨ Explanation adapted by AI just now")
          : t("📘 Explicação revisada (modo sem IA)", "📘 Reviewed explanation (no-AI mode)"),
        aiQuestion: Boolean(aiQuestion),
        aiBadge:
          aiQuestion && aiQuestion.aiGenerated
            ? t(
                `✨ Questão gerada por IA agora (${aiQuestion.model})`,
                `✨ Question generated by AI just now (${aiQuestion.model})`,
              )
            : t("📘 Questão revisada (modo sem IA)", "📘 Reviewed question (no-AI mode)"),
        aiScenario: aiQuestion ? aiQuestion.scenario : "",
        aiPrompt: aiQuestion ? aiQuestion.prompt : "",
        aiOptions: (aiQuestion ? aiQuestion.options : []).map((opt) => ({
          key: opt.id,
          id: opt.id,
          label: opt.label,
          picked: aiPicked === opt.id,
          choose: () => {
            aiPicked = opt.id;
            ctx.update();
          },
        })),
        aiPicked: Boolean(aiPicked),
        aiCorrect,
        aiFeedbackTitle: aiCorrect
          ? t("Muito bem! Resposta correta.", "Well done! Correct answer.")
          : aiPicked === "D"
            ? t("Tudo bem ainda não saber — veja a explicação:", "It is fine not to know yet — see the explanation:")
            : t("Vamos revisar juntos:", "Let’s review together:"),
        aiExplanation: aiQuestion ? aiQuestion.explanation : "",
        generateAiQuestion,
        simplifyExplanation,
      };
    };
  },
});
