// Strengths and opportunities found by the diagnostic.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getOrStartDiagnostic"),
  setup: (ctx, data) => () => {
    const { t, local } = Pitaya;
    const names = (ids) =>
      ids
        .map((id) => PitayaData.getCompetency(id))
        .filter(Boolean)
        .map((item) => ({ key: item.id, name: local(item.name) }));
    const recommendations = {
      finance: t(
        "Uma trilha focada em fórmulas, filtros e candidaturas digitais para retomada da área financeira.",
        "A pathway focused on formulas, filters and digital applications for returning to finance.",
      ),
      retail: t(
        "Uma trilha de comunicação profissional, documentos e planilhas para ampliar oportunidades no atendimento e comércio.",
        "A pathway in professional communication, documents and spreadsheets for retail and service opportunities.",
      ),
      other: t(
        "Uma trilha de competências digitais transferíveis para o trabalho, sem repetir o que você já demonstrou.",
        "A pathway in transferable digital workplace skills without repeating what you already demonstrated.",
      ),
    };
    const strengths = names(data.strengths);
    const focus = names(data.focus);
    return {
      strengths,
      focus,
      hasStrengths: strengths.length > 0,
      hasFocus: focus.length > 0,
      recommendation: recommendations[data.pathway] || recommendations.other,
    };
  },
});
