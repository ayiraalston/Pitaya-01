// Browser-only practice. Two checks per topic, with no effect on account credentials.
(function () {
  "use strict";
  const { getBlueprint, getCompetency, diagnosticQuestions } = window.PitayaData;
  const demo = window.Pitaya.demo;
  const career = {
    "finance-assistant": "XLS-03", "admin-assistant": "DOC-05", "customer-service": "WPP-03",
    reception: "EML-03", "data-entry": "CRM-01", retail: "POS-03", logistics: "INV-02",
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

  const { q4, q5, q7 } = demo.answers;
  const goal = [...q5].reverse().find(id => career[id]);
  demo.area = goal === "finance-assistant" ? "finance"
    : ["customer-service", "reception"].includes(goal) ? "service"
    : ["retail", "entrepreneur", "logistics"].includes(goal) ? "retail" : goal ? "administrative" : "";

  // Pick a transferable task from prior work, without granting credit for a self-report.
  const experience = {
    admin: ["EML-03", "DOC-05", "CLD-04"],
    finance: ["XLS-03", "XLS-05", "EML-04"],
    customer: ["WPP-03", "CRM-01", "ERP-01"],
    retail: ["POS-03", "INV-02", "CRM-01"],
    logistics: ["INV-02", "ERP-01", "EML-04"],
    food: ["INV-02", "POS-03", "WPP-03"],
    entrepreneur: ["ERP-01", "POS-03", "CRM-01"],
    education: ["CLD-04", "DOC-05", "EML-03"],
    community: ["CRM-01", "EML-04", "DOC-05"],
  };
  const related = {
    finance: ["XLS-05", "EML-03"], administrative: ["EML-03", "CLD-04"],
    service: ["CRM-01", "ERP-01"], retail: ["INV-02", "POS-03"],
  };
  const prior = q4.filter(id => Object.hasOwn(experience, id));
  const job = career[goal];
  const preferred = topic[q7[0]];
  const skills = [...new Set([job, preferred].filter(Boolean))];
  const origins = new Map();
  for (const field of prior) {
    if (skills.length === 3) break;
    const skill = experience[field].find(id => !skills.includes(id));
    if (skill) {
      skills.push(skill);
      origins.set(skill, field);
    }
  }
  for (const skill of [...(related[demo.area] || []), "EML-03", "DOC-05", "XLS-03"]) {
    if (skills.length === 3) break;
    if (!skills.includes(skill)) skills.push(skill);
  }

  // These second tasks require combining constraints or resolving an exception.
  // Each entry contains a bilingual prompt, then the correct choice and two alternatives.
  const challenges = {
    "EML-03": [
      ["A ata e uma planilha salarial estão anexadas ao mesmo e-mail. Ana e Beto devem receber só a ata, sem ver o endereço um do outro. Como enviar?", "An email contains meeting notes and a payroll sheet. Ana and Beto need only the notes and must not see each other’s address. How do you send them?"],
      ["Novo e-mail com só a ata e ambos em Cco", "New message with just the notes and both in Bcc"],
      ["Encaminhar os dois anexos com ambos em Cco", "Forward both files with both in Bcc"],
      ["Novo e-mail só com a ata e ambos em Cc", "New message with just the notes and both in Cc"]],
    "XLS-03": [
      ["As vendas estão em C3 até C7. C8 já contém um subtotal. Em C9, digite a fórmula SOMA usando apenas o intervalo de vendas.", "Sales are in C3 through C7. C8 already contains a subtotal. In C9, type the SUM formula using only the sales range."]],
    "DOC-05": [
      ["O portal aceita um PDF de até 2 MB. A frente do contrato ocupa 1,3 MB e o verso assinado, 1,1 MB. O que enviar?", "The portal accepts one PDF up to 2 MB. The contract front is 1.3 MB and the signed back is 1.1 MB. What do you submit?"],
      ["Unir e comprimir as duas páginas, verificar a assinatura e o tamanho final", "Merge and compress both pages, then check the signature and file size"],
      ["Enviar as duas páginas em PDFs separados de menos de 2 MB", "Send two separate PDFs under 2 MB each"],
      ["Unir as páginas a 2,4 MB e mudar o nome para contrato.pdf", "Merge the pages at 2.4 MB and rename the file contract.pdf"]],
    "WPP-03": [
      ["O pedido 72 chegou quebrado. A troca foi aprovada, mas o reembolso está em análise até sexta. O cliente quer dinheiro hoje. O que escrever?", "Order 72 arrived damaged. An exchange is approved, but a refund is under review until Friday. The customer wants cash today. What do you write?"],
      ["Sinto muito. A troca já está aprovada. Posso dar um retorno sobre o reembolso até sexta.", "I’m sorry. An exchange is approved. I can update you about the refund by Friday."],
      ["Sinto muito. O reembolso do pedido 72 será pago na sexta.", "I’m sorry. Your refund for order 72 will be paid Friday."],
      ["Já pedi a troca e encerrei seu pedido de reembolso.", "I requested the exchange and closed your refund request."]],
    "CRM-01": [
      ["Há duas clientes chamadas Ana. O pedido 42 pertence à Ana de telefone final 18. Você prometeu ligar amanhã às 9h. Como registrar?", "Two customers are called Ana. Order 42 belongs to the one whose phone ends in 18. You promised a call tomorrow at 9. What do you record?"],
      ["No cadastro final 18, vincular o pedido 42 e agendar a ligação para amanhã às 9h", "Link order 42 to the record ending in 18 and schedule the call for tomorrow at 9"],
      ["Criar uma terceira Ana com um lembrete para amanhã às 9h", "Create a third Ana with a reminder for tomorrow at 9"],
      ["Registrar a ligação como concluída no pedido 42", "Mark the call complete on order 42"]],
    "INV-02": [
      ["Há 18 unidades na prateleira. Cinco já estão reservadas e duas das demais estão danificadas. Quantas ficam disponíveis para novas vendas?", "There are 18 units on the shelf. Five are reserved and two of the remaining units are damaged. How many can you offer for new sales?"],
      ["11", "11"], ["13", "13"], ["16", "16"]],
    "POS-03": [
      ["Venda de R$ 150. O banco mostra R$ 90 recebidos e R$ 60 agendados para amanhã. O que registrar agora?", "A sale is R$150. The bank shows R$90 received and R$60 scheduled for tomorrow. What do you record now?"],
      ["R$ 90 recebidos e R$ 60 em aberto", "R$90 received and R$60 outstanding"],
      ["R$ 150 recebidos em dois pagamentos", "R$150 received in two payments"],
      ["R$ 150 em aberto até amanhã", "R$150 outstanding until tomorrow"]],
    "ERP-01": [
      ["O pedido 82 tem dois pacotes. Um foi entregue e o outro está em trânsito. O cliente recebeu só um. Como atualizar o chamado?", "Order 82 has two packages. One was delivered and one is in transit. Only one arrived. How do you update the ticket?"],
      ["Registrar entrega parcial e acompanhar o rastreio do segundo pacote", "Record partial delivery and track the second package"],
      ["Marcar o pedido inteiro como entregue pelo primeiro rastreio", "Mark the whole order delivered using the first tracking number"],
      ["Reenviar o pedido inteiro e encerrar o chamado", "Resend the whole order and close the ticket"]],
    "EML-04": [
      ["A nota 51 foi lançada duas vezes por R$ 80. O fechamento é às 16h. Qual assunto ajuda a gerente a decidir a tempo?", "Invoice 51 was entered twice for R$80. Closing is at 4 pm. Which subject helps the manager act in time?"],
      ["Nota 51 duplicada · validar estorno de R$ 80 antes das 16h", "Invoice 51 duplicated · confirm R$80 reversal before 4 pm"],
      ["Nota 51 · estornar R$ 160 até as 16h", "Invoice 51 · reverse R$160 by 4 pm"],
      ["Fechamento de hoje · revisão de notas", "Today’s close · invoice review"]],
    "CLD-04": [
      ["O cliente herdou acesso de edição pela pasta da equipe. Ele deve ler só um PDF. Qual mudança resolve os dois problemas?", "A client inherited edit access from the team folder. They should only read one PDF. Which change fixes both issues?"],
      ["Retirar o acesso à pasta e compartilhar só o PDF como leitor", "Revoke folder access and share only the PDF as viewer"],
      ["Manter a pasta compartilhada e enviar um link de leitura do PDF", "Keep the folder shared and send a view-only PDF link"],
      ["Trocar o acesso da pasta inteira para leitor", "Set the entire folder to viewer"]],
    "DIG-02": [
      ["Seu celular de trabalho sumiu com uma sessão aberta. Você tem outro dispositivo autorizado. Como bloquear o acesso atual e proteger os próximos acessos?", "Your work phone is missing with a session open. You have another authorized device. How do you block current access and protect future logins?"],
      ["Encerrar a sessão perdida, trocar a senha e revisar os métodos de verificação", "Revoke the lost session, change the password and review verification methods"],
      ["Trocar a senha e manter todas as sessões conectadas", "Change the password and keep all sessions signed in"],
      ["Mudar apenas o telefone de recuperação", "Change only the recovery phone"]],
    "DIG-03": [
      ["A IA calculou 25% de desconto em R$ 200 e escreveu R$ 160. A promoção só vale amanhã. Qual resposta está correta?", "AI calculated 25% off R$200 and wrote R$160. The promotion applies only tomorrow. Which reply is accurate?"],
      ["Amanhã o preço será R$ 150.", "Tomorrow the price will be R$150."],
      ["Amanhã o preço será R$ 160.", "Tomorrow the price will be R$160."],
      ["Hoje o preço é R$ 150.", "Today the price is R$150."]],
    "SEC-05": [
      ["Você digitou a senha do trabalho em uma página falsa e há uma sessão desconhecida. O que fazer no portal oficial?", "You typed a work password on a fake site and see an unfamiliar session. What do you do on the official portal?"],
      ["Trocar a senha, encerrar sessões suspeitas e avisar o suporte", "Change the password, revoke suspicious sessions and notify support"],
      ["Trocar a senha e manter as sessões abertas", "Change the password and keep sessions open"],
      ["Apagar a mensagem e limpar o histórico", "Delete the message and clear history"]],
  };

  const reviewTasks = {
    "JOB-04": [
      ["O anúncio pede um currículo em PDF. Qual arquivo anexar?", "The listing asks for a PDF résumé. Which file do you attach?"],
      ["Curriculo.pdf", "Resume.pdf"], ["Curriculo.docx", "Resume.docx"], ["Curriculo.png", "Resume.png"]],
    "XLS-05": [
      ["Como ver só os pedidos pagos sem remover os demais?", "How do you see only paid orders without removing other rows?"],
      ["Aplicar filtro", "Apply a filter"], ["Excluir linhas", "Delete rows"], ["Mesclar células", "Merge cells"]],
    "XLS-03": [
      ["Qual função soma uma coluna de despesas?", "Which function adds up an expense column?"],
      ["SOMA", "SUM"], ["MÉDIA", "AVERAGE"], ["MÁXIMO", "MAX"]],
  };

  function task(id, [prompt, ...choices], difficulty, answer) {
    if (choices.length) {
      const correct = choices.shift();
      choices.splice(answer, 0, correct);
      choices.push(["Ainda não sei", "I don’t know yet"]);
    }
    return {
      id: id + (difficulty === 3 ? "-TASK" : "-REVIEW"), competencyId: id, difficulty, type: "scenario",
      formula: !choices.length, prompt: pair(prompt), correctChoice: "ABC"[answer],
      options: choices.map((label, i) => ({ id: "ABCD"[i], label: pair(label) })),
    };
  }

  function challenge(id) {
    if (id === "XLS-05") return diagnosticQuestions.find(q => q.id === "XLS-05-Q001");
    if (id === "JOB-04") return diagnosticQuestions.find(q => q.id === "JOB-04-Q002");
    const answer = id === "XLS-03" ? 0 : ["EML-03", "CRM-01", "POS-03", "DIG-03"].includes(id) ? 1 : 2;
    return task(id, challenges[id], 3, answer);
  }

  // Rebuild each pair from its first response on reload and retake.
  const pairs = skills.map(id => {
    const items = checks(id);
    const first = id === "XLS-05" ? items[1] : items[0];
    const review = reviewTasks[id] ? task(id, reviewTasks[id], 1, 1) : items[1];
    const advanced = challenge(id);
    return { first, review, advanced, field: origins.get(id) };
  });
  Object.defineProperty(demo, "queue", {
    get: () => pairs.flatMap(({ first, review, advanced, field }) => {
      const response = demo.responses[first.id];
      const harder = response && demo.isCorrect(first, response);
      return [{ ...first, field }, { ...(harder ? advanced : review), field, branch: harder ? "challenge" : "review" }];
    }),
  });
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
      field: origins.get(skillId), correct, demonstrated: correct === 2, name: getCompetency(skillId).name };
  });
  demo.demonstrated = () => demo.results().filter(r => r.demonstrated).map(r => r.skillId);
  // Practice and diagnostic evidence remain separate. Both inform job suggestions.
  demo.jobSkills = () => [...new Set([...demo.demonstrated(),
    ...demo.completed.map(id => getBlueprint(id)?.competencyId).filter(Boolean)])];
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
