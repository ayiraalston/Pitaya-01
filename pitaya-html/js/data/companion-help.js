// Reviewed help guide used when the AI companion is unavailable.
// Plain script: in the browser everything is added to window.PitayaData; the server loads it with require().
(function (root) {
  "use strict";
  const data = (root.PitayaData = root.PitayaData || {});
  // Reviewed control names, shared by AI instructions and service-unavailable help.
  const interfaceHelp = [
    { match: /lesson|learn|start|continue|li[cç][aã]o|aprender|come[cç]|continu/i,
      pt: "Abra Aprender e escolha Começar primeira lição ou Abrir lição. Na lição, selecione uma resposta para ativar Verificar resposta; depois use Continuar ou Concluir lição. Na demonstração, você também pode começar pelo botão Começar primeira lição no Início.",
      en: "Open Learn and choose Start first lesson or Open lesson. In a lesson, select an answer to enable Check answer, then use Continue or Complete lesson. In the demo, you can also use Start first lesson on Home." },
    { match: /garden|plant|progress|jardim|planta|progresso/i,
      pt: "Abra Meu Jardim para ver seu progresso de aprendizagem como plantas. Elas crescem quando você aprende e nunca murcham quando você faz uma pausa.",
      en: "Open My Garden to see your learning progress as plants. They grow as you learn and never wilt when you take a break." },
    { match: /english|portugu|language|idioma|ingl[eê]s|\bEN\b|\bPT\b/i,
      pt: "Use o botão EN no topo da página para mudar todo o aplicativo para inglês. Use PT para voltar ao português.",
      en: "Use the EN button at the top of the page to switch the app to English. Use PT to switch back to Portuguese." },
    { match: /font|text size|bigger|contrast|accessib|perfil|profile|letra|tamanho|contraste/i,
      pt: "Use o botão A no topo para aumentar o texto. Abra Perfil para ajustar alto contraste, movimento e modo de internet limitada. Em uma conta Pitaya, use Salvar preferências para guardar os ajustes na conta.",
      en: "Use the A button at the top to enlarge text. Open Profile to adjust high contrast, motion and low-bandwidth mode. In a Pitaya account, use Save preferences to save those settings to your account." },
    { match: /job|opportunit|vaga|oportunidade|trabalho/i,
      pt: "Abra Oportunidades para comparar os exemplos de vagas. Na demonstração, use Buscar vagas reais para abrir uma busca externa. Os exemplos não são vagas abertas, e você não precisa terminar as lições para explorar oportunidades.",
      en: "Open Opportunities to compare sample jobs. In the demo, use Search real jobs to open an external search. The examples are not open vacancies, and you do not need to finish lessons to explore opportunities." },
    { match: /passport|credential|certificate|passaporte|credencial|certificado/i,
      pt: "Em uma conta Pitaya, abra Passaporte Digital para ver suas credenciais internas, emitidas após pelo menos 80% na avaliação independente. Na demonstração, Ver passaporte de demonstração aparece após passar a avaliação; esse passaporte não tem verificação pública.",
      en: "In a Pitaya account, open Digital Passport to see internal credentials, issued after at least 80% in independent assessment. In the demo, View demo passport appears after passing the assessment; that passport has no public verification." },
    { match: /back|home|navigat|voltar|in[ií]cio|navega/i,
      pt: "Use Início, Aprender, Meu Jardim, Oportunidades e Perfil para navegar. No celular, ficam na parte inferior; em telas grandes, à esquerda. Na lição, use Voltar para retornar à lista.",
      en: "Use Home, Learn, My Garden, Opportunities and Profile to navigate. On a phone, they are at the bottom; on large screens, they are on the left. In a lesson, use Back to return to the list." },
  ];

  function companionFallback(data) {
    if (/assessment|avalia[cç][aã]o/.test(data.pageContext.toLowerCase())) {
      const account = data.pageContext.startsWith("/");
      return data.language === "pt"
        ? `Na avaliação independente, selecione sua resposta e use ${account ? "Próxima questão ou Enviar avaliação" : "Continuar ou Enviar"}. Posso explicar os controles, mas não fornecer respostas ou dicas.`
        : `In an independent assessment, select your answer and use ${account ? "Next question or Submit assessment" : "Continue or Submit"}. I can explain the controls, but cannot provide answers or hints.`;
   }
    return interfaceHelp.find((item) => item.match.test(data.message))?.[data.language]
      ?? (data.language === "pt"
        ? "Posso explicar como usar Aprender, Meu Jardim, Oportunidades, Perfil e o botão de idioma. Sobre qual botão ou página você quer ajuda?"
        : "I can explain Learn, My Garden, Opportunities, Profile and the language button. Which button or page would you like help with?");
  }

  Object.assign(data, { interfaceHelp, companionFallback });
  if (typeof module !== "undefined") module.exports = data;
})(typeof globalThis !== "undefined" ? globalThis : window);
