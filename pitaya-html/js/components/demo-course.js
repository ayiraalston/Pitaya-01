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
  const topic = window.PitayaData.topicSkills;
  // Local follow-ups use separate IDs from the account-only question bank.
  const extra = {
    "EML-04": [["O que a gerente precisa saber sobre uma cobrança duplicada?", "What does your manager need to know about a duplicate charge?"],
      ["O que aconteceu, o impacto e o que já foi feito", "What happened, the impact and the action taken"], ["Apenas que deu errado", "Only that something went wrong"], ["Uma suspeita sem conferir", "An unchecked suspicion"],
      ["Relate os fatos e a ação tomada para facilitar a decisão.", "State the facts and action taken to help the manager decide."]],
    "VDO-02": [["Como testar o áudio antes da entrevista?", "How do you test audio before the interview?"],
      ["Fazer uma chamada de teste", "Make a test call"], ["Desligar o celular", "Turn off the phone"], ["Esperar a entrevista terminar", "Wait until the interview ends"],
      ["Uma chamada de teste permite ajustar o microfone antes de começar.", "A test call lets you adjust the microphone before starting."]],
    "CRM-01": [["Você prometeu ligar amanhã e vai folgar. Como garantir o retorno?", "You promised a call tomorrow but have the day off. What helps the team follow up?"],
      ["Registrar o pedido, o prazo e quem vai ligar", "Record the request, deadline and who will call"], ["Guardar de memória", "Rely on memory"], ["Apagar a conversa", "Delete the chat"],
      ["A equipe precisa saber o que fazer e quando.", "The team needs to know what to do and when."]],
    "ERP-01": [["Há dois pedidos no mesmo nome. Qual conferir?", "Two orders have the same name. Which do you check?"],
      ["O que corresponde ao número informado", "The one matching the order number"], ["Sempre o mais caro", "Always the most expensive"], ["O primeiro da lista", "The first in the list"],
      ["O número distingue pedidos com nomes iguais.", "The number distinguishes orders with matching names."]],
    "SEC-01": [["Como conferir uma oferta que exige Pix?", "How do you check a job offer that demands a Pix payment?"],
      ["Pagar uma parte", "Pay part of the fee"], ["Procurar o canal oficial da empresa", "Find the company’s official contact"], ["Enviar o cartão", "Send your card"],
      ["Confirme a vaga diretamente com a empresa antes de enviar qualquer dado.", "Check the vacancy directly with the company before sharing any details."]],
    "SEC-05": [["Um SMS pede a senha da folha de pagamento. O que fazer?", "A text asks for your payroll password. What do you do?"],
      ["Enviar a senha", "Send the password"], ["Abrir o aplicativo oficial por conta própria", "Open the official app independently"], ["Tocar no link", "Tap the link"],
      ["Use um canal conhecido para verificar o aviso.", "Use a known channel to check the alert."]],
    "DIG-02": [["Alguém pede seu código de acesso pelo chat. O que fazer?", "Someone asks for your login code in chat. What should you do?"],
      ["Guardar o código e confirmar o contato por telefone", "Keep the code private and call the contact"], ["Enviar uma foto", "Send a photo"], ["Encaminhar o código", "Forward the code"],
      ["O código pode dar acesso à sua conta. Nunca o compartilhe.", "The code can grant access to your account. Keep it private."]],
    "DIG-03": [["A IA sugeriu uma data de entrega que você não informou. E agora?", "AI suggested a delivery date you never provided. What now?"],
      ["Enviar a resposta", "Send the reply"], ["Inventar outra data", "Invent another date"], ["Conferir o pedido antes de responder", "Check the order before replying"],
      ["Confirme os fatos no sistema antes de enviar o texto da IA.", "Verify facts in the order system before sending AI text."]],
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
  const goal = [...q5].reverse().find(id => career[id]);
  const job = career[goal] || "EML-03";
  demo.area = goal === "finance-assistant" ? "finance"
    : ["customer-service", "reception"].includes(goal) ? "service"
    : ["retail", "entrepreneur"].includes(goal) ? "retail" : "administrative";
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
  demo.demonstrated = () => demo.results().filter(r => r.demonstrated).map(r => r.skillId);
  demo.plan = () => {
    const results = demo.results();
    const plan = results.every(r => r.answered === 2)
      ? results.filter(r => !r.demonstrated).map(r => ({ ...r, preferred: r.skillId === topic[q7[0]] }))
      : [];
    plan.sort((a, b) => Number(b.preferred) - Number(a.preferred));
    for (const skillId of demo.toLearn) {
      const lesson = getBlueprint(skillId);
      if (!lesson || plan.some(r => r.skillId === skillId) ||
          results.some(r => r.skillId === skillId && r.demonstrated)) continue;
      plan.push({ skillId, lessonId: lesson.id, fromJob: true });
    }
    return plan;
  };
})();
