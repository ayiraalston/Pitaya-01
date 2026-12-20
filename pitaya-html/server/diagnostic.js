// Supplemental questions support diagnostics and lesson practice. Keep independent assessment pools unchanged.
const { diagnosticQuestions, competencies } = require("./content.js");

const local = ([pt, en]) => ({ pt, en });
function scenario(competencyId, difficulty, prompt, choices, explanation) {
  return {
    id: competencyId + "-Q002", competencyId, difficulty, type: "standard",
    prompt: local(prompt), explanation: local(explanation),
    options: [...choices, ["Ainda não sei", "I don't know yet"]].map((pair, i) =>
      ({ id: "ABCD"[i], label: local(pair) })),
  };
}

const questions = [
  ...diagnosticQuestions,
  scenario("DIG-02", 2, ["Seu banco, seu e-mail e seu WhatsApp usam a mesma senha. Hoje você só tem tempo de trocar uma. Qual?","Your bank, email and WhatsApp all use the same password. You only have time to change one today. Which one?"],
    [["O WhatsApp, porque é o mais usado","WhatsApp, because you use it most"],["O e-mail, porque quem controla o e-mail consegue trocar as outras senhas","Your email, because whoever controls it can reset the other passwords"],["O banco, porque tem dinheiro","Your bank, because it holds money"]], ["O e-mail é a chave das outras contas: é por ele que chegam os links para trocar senha.","Your email is the key to your other accounts: password reset links go there."]),
  scenario("DIG-03", 2, ["Para resumir uma reclamação, você quer colar na IA a conversa inteira, com nome, CPF e endereço do cliente. O que fazer?","To summarise a complaint, you want to paste the whole chat into an AI assistant, including the customer's name, CPF and address. What do you do?"],
    [["Colar tudo, para a IA entender melhor","Paste everything so the AI understands better"],["Colar tudo e apagar a conversa depois","Paste everything and delete the chat afterwards"],["Tirar nome, CPF e endereço antes de colar","Remove the name, CPF and address before pasting"]], ["Dados pessoais não são necessários para resumir e podem ficar guardados no serviço de IA.","Personal details aren't needed for a summary and may be stored by the AI service."]),
  scenario("EML-04", 2, ["Um cliente reclamou de um erro na nota fiscal e você já corrigiu. Precisa avisar a gerente?","A customer complained about a mistake on an invoice and you have already fixed it. Do you need to tell your manager?"],
    [["Não, já está resolvido","No, it's already solved"],["Sim: em poucas linhas, o erro, a correção e se outros pedidos podem ter o mesmo problema","Yes: in a few lines, the mistake, the fix, and whether other orders may have the same problem"],["Só se o cliente reclamar de novo","Only if the customer complains again"]], ["Um erro corrigido pode se repetir em outros pedidos. A gerente precisa saber para evitar isso.","A fixed mistake may be repeated on other orders. Your manager needs to know to prevent it."]),
  scenario("SEC-01", 2, ["Uma vaga exige Pix para liberar o contrato. O que fazer?", "A job requires a Pix payment to release the contract. What should you do?"],
    [["Pagar metade", "Pay half"], ["Enviar o cartão", "Send your card"], ["Suspender o pagamento e consultar a empresa pelo canal oficial", "Hold payment and contact the company through its official channel"]], ["Cobrança para contratar é sinal de alerta.", "A hiring fee is a warning sign."]),
  scenario("SEC-05", 3, ["Um SMS pede sua senha da folha de pagamento. Como conferir o aviso?", "A text asks for your payroll password. How do you check the alert?"],
    [["Responder com a senha", "Reply with the password"], ["Abrir o aplicativo oficial diretamente", "Open the official app directly"], ["Usar o link do SMS", "Use the text link"]], ["Confira por um canal independente.", "Check through an independent channel."]),
  scenario("CLD-04", 3, ["Você enviou a tabela de preços com o link “qualquer pessoa com o link pode ver”. O cliente encaminhou o link a um concorrente. O que muda da próxima vez?","You sent the price list with an “anyone with the link can view” link. The customer passed the link to a competitor. What changes next time?"],
    [["Nada, links são sempre públicos","Nothing, links are always public"],["Dar acesso de Editor ao cliente","Give the customer Editor access"],["Compartilhar só com o e-mail do cliente, com acesso restrito","Share only with the customer's email, with restricted access"]], ["Com acesso restrito, só quem foi convidado abre o arquivo, mesmo que o link seja repassado.","With restricted access, only invited people can open the file, even if the link is passed on."]),
  scenario("VDO-02", 2, ["No meio da entrevista, a imagem congela e você perde a pergunta. O que fazer?","Mid-interview the picture freezes and you miss the question. What do you do?"],
    [["Responder o que você acha que foi perguntado","Answer what you think was asked"],["Dizer que a conexão falhou e pedir para repetir a pergunta","Say the connection dropped and ask them to repeat the question"],["Sair e entrar de novo sem avisar","Leave and rejoin without saying anything"]], ["Falhas de conexão acontecem. Avisar com calma mostra profissionalismo; chutar a resposta, não.","Connection problems happen. Saying so calmly looks professional; guessing does not."]),
  scenario("POS-03", 3, ["A venda é de R$ 90 e o caixa confirma Pix de R$ 9. Como proceder?", "The sale is R$90 and the register confirms a R$9 Pix payment. What next?"],
    [["Dar baixa total", "Mark fully paid"], ["Aceitar uma foto", "Accept a photo"], ["Conferir o saldo restante antes de liberar a compra", "Check the outstanding balance before releasing the goods"]], ["Confira o valor integral recebido.", "Check the full amount received."]),
  scenario("CRM-01", 3, ["O cliente já tem cadastro e mudou o telefone. Como registrar a mudança?", "An existing customer changed phone numbers. How do you record the change?"],
    [["Duplicar o cadastro", "Duplicate the record"], ["Confirmar o cadastro e atualizar o telefone", "Confirm the record and update the phone"], ["Excluir o histórico", "Delete the history"]], ["Atualizar o cadastro preserva o histórico.", "Updating the record preserves history."]),
  scenario("ERP-01", 3, ["Sem o número do pedido, você sabe o cliente e a data. Como localizar a venda?", "Without the order number, you know the customer and date. How do you locate the sale?"],
    [["Criar pedido", "Create an order"], ["Abrir estoque", "Open inventory"], ["Filtrar pedidos por cliente e data", "Filter orders by customer and date"]], ["Filtros restringem a busca.", "Filters narrow the search."]),
  scenario("INV-02", 3, ["Há 12 caixas e saíram 5. O mínimo é 8. O que registrar?", "There were 12 boxes and 5 shipped. The minimum is 8. What do you record?"],
    [["17 caixas", "17 boxes"], ["7 caixas e alerta de reposição", "7 boxes and a restock alert"], ["12 caixas", "12 boxes"]], ["Sete está abaixo do mínimo.", "Seven is below the minimum."]),
];

const careerSkills = {
  administrative: ["XLS-03", "DOC-05", "VDO-02", "XLS-05"],
  finance: ["XLS-03", "XLS-05", "ERP-01", "DOC-05"],
  retail: ["WPP-03", "POS-03", "XLS-03", "INV-02"],
  service: ["WPP-03", "CRM-01", "VDO-02", "EML-04"],
  general: ["XLS-03", "DOC-05", "VDO-02", "EML-04"],
};

const foundation = ["DIG-02", "DIG-03", "EML-03", "SEC-01", "SEC-05", "CLD-04", "JOB-04"];

function requiredSkills(pathway) {
  return [...new Set([...foundation, ...(careerSkills[pathway] ?? careerSkills.general),
    ...competencies.filter(c => c.pathways.includes(pathway)).map(c => c.id)])];
}

function buildQueue(pathway, familiar, random) {
  const skills = requiredSkills(pathway);
  const first = familiar ? "SEC-05-Q001" : "DIG-02-Q001";
  const ids = [];
  for (const skill of skills) {
    const [base, ...others] = questions.filter(q => q.competencyId === skill);
    ids.push(base.id, others[Math.floor(random() * others.length)].id);
  }
  ids.splice(ids.indexOf(first), 1);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return [first, ...ids];
}

module.exports = { questions, buildQueue, requiredSkills, foundation };

// Only count distinct questions in the accepted prefix of this attempt.
function summarize(attempt, responses) {
  const evidence = {};
  const accepted = new Set(attempt.question_ids.slice(0, attempt.current_index));
  const seen = new Set();
  for (const id of new Set(attempt.question_ids)) {
    const question = questions.find(q => q.id === id);
    if (question) evidence[question.competencyId] = { answered: 0, correct: 0 };
  }
  for (const row of responses) {
    if (!accepted.has(row.question_id) || seen.has(row.question_id)) continue;
    seen.add(row.question_id);
    const question = questions.find(q => q.id === row.question_id);
    if (!question) continue;
    const item = evidence[question.competencyId];
    item.answered++;
    if (row.is_correct) item.correct++;
  }
  const strengths = [], focus = [], pending = [];
  for (const [id, item] of Object.entries(evidence)) {
    if (item.correct >= 2) strengths.push(id);
    else if (item.answered >= 2 && attempt.status === "completed") focus.push(id);
    else pending.push(id);
  }
  return { evidence, strengths, focus, pending };
}
module.exports.summarize = summarize;
