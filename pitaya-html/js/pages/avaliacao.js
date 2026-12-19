// Independent assessment: avaliacao.html?competencia=EML-03
// Answers are graded only on the server, which also issues the credential.
const competencyId = Pitaya.param("competencia");

Pitaya.page({
  account: true,
  load: () => Pitaya.api("getAssessment", { competencyId }),
  setup(ctx, { questions }) {
    const { t } = Pitaya;
    let index = 0;
    let selected = "";
    let answers = {};
    let result = null;

    async function next() {
      answers[questions[index].id] = selected;
      if (index < questions.length - 1) {
        index += 1;
        selected = "";
        return ctx.update();
      }
      await Pitaya.run(ctx, async () => {
        result = await Pitaya.api("submitAssessment", { competencyId, answers });
      });
    }
    function retry() {
      index = 0;
      selected = "";
      answers = {};
      result = null;
      ctx.update();
    }

    return () => {
      if (result)
        return {
          finished: true,
          passed: result.passed,
          score: result.score,
          resultTitle: result.passed
            ? t("Seu conhecimento virou fruto.", "Your knowledge has borne fruit.")
            : t("Vamos revisar e tentar de novo.", "Let’s review and try again."),
          resultText: result.passed
            ? t(
                "Você atingiu 80% e recebeu uma microcredencial interna Pitaya de conhecimento. Ela não representa certificação oficial ou domínio prático.",
                "You reached 80% and earned an internal Pitaya knowledge microcredential. It is not official certification or practical mastery.",
              )
            : t(
                "Não houve penalidade. Revise a lição e refaça a avaliação quando estiver pronta(o).",
                "There is no penalty. Review the lesson and retake the assessment when ready.",
              ),
          hasCredential: result.passed && Boolean(result.credentialId),
          credentialUrl: Pitaya.url("credencial.html", { id: result.credentialId }),
          retry,
        };
      const number = index + 1;
      return {
        finished: false,
        number,
        total: questions.length,
        progress: `width: ${(number / questions.length) * 100}%`,
        question: questions[index],
        selected,
        select: (id) => {
          selected = id;
          ctx.update();
        },
        busy: ctx.busy,
        failed: ctx.failed,
        cannotContinue: !selected || ctx.busy,
        next,
        nextLabel: ctx.busy
          ? t("Corrigindo no servidor…", "Grading on the server…")
          : number === questions.length
            ? t("Enviar avaliação", "Submit assessment")
            : t("Próxima questão", "Next question"),
      };
    };
  },
});
