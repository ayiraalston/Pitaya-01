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
  scenario("DIG-02", 2, ["Você copiou o endereço de entrega. Como inseri-lo no pedido?", "You copied the delivery address. How do you insert it into the order?"],
    [["Recortar", "Cut"], ["Colar", "Paste"], ["Selecionar tudo", "Select all"]], ["Colar insere o conteúdo copiado.", "Paste inserts copied content."]),
  scenario("DIG-03", 2, ["Há três notas na pasta Downloads. Como achar a que acabou de baixar?", "There are three invoices in Downloads. How do you find the one you just downloaded?"],
    [["Abrir a maior", "Open the largest"], ["Ordenar por tipo", "Sort by type"], ["Ordenar por data de adição, mais recente primeiro", "Sort by date added, newest first"]], ["A data de adição indica quando o arquivo chegou.", "Date added shows when the file arrived."]),
  scenario("EML-04", 2, ["Antes de enviar uma proposta, como conferir se anexou o PDF certo?", "Before sending a proposal, how do you check you attached the right PDF?"],
    [["Ler o assunto", "Read the subject"], ["Abrir o anexo no rascunho", "Open the attachment in the draft"], ["Ver os destinatários", "Check the recipients"]], ["Abra o anexo para conferir o conteúdo.", "Open the attachment to check its contents."]),
  scenario("SEC-01", 2, ["Uma vaga exige Pix para liberar o contrato. O que fazer?", "A job requires a Pix payment to release the contract. What should you do?"],
    [["Pagar metade", "Pay half"], ["Enviar o cartão", "Send your card"], ["Suspender o pagamento e consultar a empresa pelo canal oficial", "Hold payment and contact the company through its official channel"]], ["Cobrança para contratar é sinal de alerta.", "A hiring fee is a warning sign."]),
  scenario("SEC-05", 3, ["Um SMS pede sua senha da folha de pagamento. Como conferir o aviso?", "A text asks for your payroll password. How do you check the alert?"],
    [["Responder com a senha", "Reply with the password"], ["Abrir o aplicativo oficial diretamente", "Open the official app directly"], ["Usar o link do SMS", "Use the text link"]], ["Confira por um canal independente.", "Check through an independent channel."]),
  scenario("CLD-04", 3, ["Um fornecedor pode editar a tabela e deve apenas ler. O que mudar?", "A supplier can edit the sheet but should only read it. What should change?"],
    [["Tornar público", "Make it public"], ["Transferir propriedade", "Transfer ownership"], ["Trocar Editor por Leitor", "Change Editor to Viewer"]], ["Leitor permite consulta sem edição.", "Viewer allows reading without editing."]),
  scenario("VDO-02", 2, ["É sua vez de falar e o microfone está riscado. O que fazer?", "It is your turn to speak and the microphone is crossed out. What should you do?"],
    [["Ligar a câmera", "Turn on video"], ["Reativar o microfone", "Unmute"], ["Aumentar o volume", "Raise speaker volume"]], ["Reativar permite transmitir sua voz.", "Unmuting lets you transmit your voice."]),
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
