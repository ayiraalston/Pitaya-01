// Browser-only practice. Two checks per topic, with no effect on account credentials.
(function () {
  "use strict";
  const { getBlueprint, getCompetency, diagnosticQuestions } = window.PitayaData;
  const demo = window.Pitaya.demo;
  const career = {
    "finance-assistant": "XLS-03", "admin-assistant": "DOC-05", "customer-service": "WPP-03",
    reception: "EML-03", "data-entry": "DIG-02", retail: "POS-03", logistics: "INV-02",
    remote: "CLD-04", entrepreneur: "WPP-03",
  };
  const topic = {
    basics: "DIG-03", email: "EML-03", excel: "XLS-03", documents: "DOC-05",
    applications: "JOB-04", "customer-tech": "WPP-03", payments: "POS-03", safety: "SEC-05",
  };
  // Local follow-ups use separate IDs from the account-only question bank.
  const extra = {
    "SEC-01": [["Como conferir uma oferta que exige Pix?", "How do you check a job offer that demands a Pix payment?"],
      ["Pagar uma parte", "Pay part of the fee"], ["Procurar o canal oficial da empresa", "Find the company’s official contact"], ["Enviar o cartão", "Send your card"],
      ["Confirme a vaga diretamente com a empresa antes de enviar qualquer dado.", "Check the vacancy directly with the company before sharing any details."]],
    "SEC-05": [["Um SMS pede a senha da folha de pagamento. O que fazer?", "A text asks for your payroll password. What do you do?"],
      ["Enviar a senha", "Send the password"], ["Abrir o aplicativo oficial por conta própria", "Open the official app independently"], ["Tocar no link", "Tap the link"],
      ["Use um canal conhecido para verificar o aviso.", "Use a known channel to check the alert."]],
    "DIG-02": [["Você copiou um código. Como inserir no pedido?", "You copied a code. How do you insert it into an order?"],
      ["Colar", "Paste"], ["Recortar", "Cut"], ["Desfazer", "Undo"],
      ["Colar insere o código copiado no campo escolhido.", "Paste inserts the copied code in the selected field."]],
    "DIG-03": [["Como localizar a nota que acabou de baixar?", "How do you find the invoice you just downloaded?"],
      ["Abrir a maior", "Open the largest"], ["Excluir as antigas", "Delete old ones"], ["Ver os arquivos mais recentes em Downloads", "Check recent files in Downloads"],
      ["Confira a data e o nome do arquivo baixado.", "Check the download date and file name."]],
    "CLD-04": [["A equipe só pode consultar uma planilha. Que acesso dar?", "The team may only read a sheet. Which access should you give?"],
      ["Editor", "Editor"], ["Comentador", "Commenter"], ["Leitor", "Viewer"],
      ["Leitor permite consultar a planilha sem modificar as células.", "Viewer allows reading without editing cells."]],
    "POS-03": [["O caixa registra R$ 9 para uma venda de R$ 90. E agora?", "The register shows R$9 for a R$90 sale. What next?"],
      ["Liberar a compra", "Release the goods"], ["Conferir o valor que falta", "Check the outstanding amount"], ["Pedir a senha", "Ask for the password"],
      ["Confira o valor integral no caixa antes da entrega.", "Check the full amount at the register before delivery."]],
    "INV-02": [["Saíram 5 de 12 caixas. O mínimo é 8. O que registrar?", "Five of twelve boxes shipped. Minimum stock is eight. What do you record?"],
      ["12 caixas", "12 boxes"], ["17 caixas", "17 boxes"], ["7 caixas e aviso de reposição", "7 boxes and a restock alert"],
      ["Sete caixas ficam abaixo do mínimo de oito.", "Seven boxes fall below the minimum of eight."]],
  };
  const pair = ([pt, en]) => ({ pt, en });
  function checks(skillId) {
    const items = diagnosticQuestions.filter(q => q.competencyId === skillId);
    if (items.length >= 2 || !extra[skillId]) return items;
    const [prompt, a, b, c, explanation] = extra[skillId];
    return [...items, {
      id: skillId + "-DEMO", competencyId: skillId, difficulty: 2, type: "standard",
      prompt: pair(prompt), explanation: pair(explanation),
      options: [a, b, c, ["Ainda não sei", "I don't know yet"]].map((label, i) =>
        ({ id: "ABCD"[i], label: pair(label) })),
    }];
  }

  const { q5, q7 } = demo.answers;
  const job = [...q5].reverse().map(id => career[id]).find(Boolean) || "EML-03";
  const skills = [...new Set(["SEC-01", job, topic[q7[0]], "EML-03", "DOC-05"].filter(Boolean))].slice(0, 3);
  demo.queue = [0, 1].flatMap(index => skills.map(id => checks(id)[index]));
  demo.practice = id => {
    const items = checks(id);
    // Keep forwarding practice focused on forwarding, including the attachment check.
    return id === "EML-03" ? [items[0], items[1], items[3]] : items.slice(0, 3);
  };
  demo.blueprint = id => {
    const lesson = getBlueprint(id);
    if (!lesson) return null;
    const skill = getCompetency(lesson.competencyId);
    return { ...lesson, title: skill.name, summary: skill.objective, duration: 5 };
  };
  demo.results = () => skills.map(skillId => {
    const items = demo.queue.filter(q => q.competencyId === skillId);
    const answered = items.filter(q => demo.responses[q.id]);
    const correct = answered.filter(q => demo.isCorrect(q, demo.responses[q.id])).length;
    return { skillId, lessonId: getBlueprint(skillId).id, answered: answered.length,
      correct, demonstrated: correct === 2, name: getCompetency(skillId).name };
  });
  demo.plan = () => demo.results().filter(r => r.answered === 2 && !r.demonstrated);
})();
