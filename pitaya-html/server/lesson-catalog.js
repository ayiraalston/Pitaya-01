// Each step pairs a visible sample screen state with an action in both languages.
// Text-only labels also work with narration, narrow screens and large type.
"use strict";
const content = require("./content.js");
const { questions } = require("./diagnostic.js");

const step = (pt, en, actionPt, actionEn) => ({
  screen: { pt, en }, action: { pt: actionPt, en: actionEn },
});
const example = (pt, en, ...steps) => ({ situation: { pt, en }, steps });
const examples = {
  "SEC-01": example("Uma mensagem promete uma entrevista de auxiliar financeiro se você fizer um Pix de R$ 80.",
    "A message promises a finance assistant interview if you send R$80 by Pix.",
    step("Entrevista • Pague hoje", "Interview • Pay today", "Pare antes de pagar. A cobrança é um sinal de alerta.", "Pause before paying. The fee is a warning sign."),
    step("Pix • R$ 80", "Pix • R$80", "Feche a mensagem sem enviar dinheiro ou documentos.", "Close the message without sending money or documents."),
    step("Empresa → Trabalhe conosco", "Company → Careers", "Procure o site oficial por conta própria e confirme a vaga com a empresa.", "Find the official site independently and check the opening with the company.")),
  "SEC-05": example("No celular, um SMS diz que seu acesso ao contracheque vence hoje.",
    "A text on your phone says your access to payslips expires today.",
    step("SMS • Último aviso", "Text • Final warning", "Observe a pressão para agir depressa.", "Notice the pressure to act quickly."),
    step("Link • Confirme sua senha", "Link • Confirm password", "Não toque no link nem responda com sua senha.", "Leave the link alone and keep your password private."),
    step("Aplicativo da empresa → Avisos", "Company app → Notices", "Abra o aplicativo que você já usa e confirme o aviso com o RH.", "Open the app you normally use and check the notice with HR.")),
  "DIG-02": example("Uma amiga pede pelo WhatsApp o código de 6 dígitos que chegou por SMS no seu celular.",
    "A friend asks on WhatsApp for the 6-digit code that arrived by text on your phone.",
    step("SMS • Código do WhatsApp", "Text • WhatsApp code", "Não envie o código a ninguém: ele dá acesso à sua conta.", "Never send the code to anyone: it gives access to your account."),
    step("Ligar • Ana", "Call • Ana", "Ligue para a amiga e avise que a conta dela pode ter sido invadida.", "Call your friend and warn her that her account may have been taken over."),
    step("Configurações → Verificação em duas etapas", "Settings → Two-step verification", "Ative um PIN para proteger sua conta.", "Turn on a PIN to protect your account.")),
  "DIG-03": example("Você usa um assistente de IA para responder a um cliente que reclamou de um atraso.",
    "You use an AI assistant to reply to a customer who complained about a delay.",
    step("Pedido • sem nome nem CPF", "Request • no name or CPF", "Descreva o caso sem colar dados pessoais do cliente.", "Describe the case without pasting the customer's personal details."),
    step("Rascunho • “reembolso em 24 h”", "Draft • “refund in 24 h”", "Confira cada promessa e data com a política da loja.", "Check every promise and date against the shop's policy."),
    step("Resposta revisada → Enviar", "Reviewed reply → Send", "Ajuste o tom e envie só o que você confirmou.", "Adjust the tone and send only what you have checked.")),
  "CLD-04": example("Um cliente pede a tabela de preços, que está na pasta da equipe junto com os custos internos.",
    "A customer asks for the price list, which sits in the team folder next to internal costs.",
    step("Pasta da equipe → Tabela de preços", "Team folder → Price list", "Abra o arquivo, não a pasta.", "Open the file, not the folder."),
    step("Compartilhar → e-mail do cliente • Leitor", "Share → customer's email • Viewer", "Convide só o cliente, como Leitor.", "Invite only the customer, as Viewer."),
    step("Acesso geral • Restrito", "General access • Restricted", "Confirme que só convidados podem abrir.", "Make sure only invited people can open it.")),
  "ERP-01": example("Uma cliente pergunta pela entrega, e a busca pelo nome dela mostra dois pedidos.",
    "A customer asks about her delivery, and searching her name shows two orders.",
    step("Pedidos → Buscar • Maria S.", "Orders → Search • Maria S.", "Busque pelo nome ou, melhor, pelo número do pedido.", "Search by name or, better, by order number."),
    step("2 pedidos • 1042 e 1057", "2 orders • 1042 and 1057", "Pergunte qual produto ou número ela quer acompanhar.", "Ask which product or order number she means."),
    step("1057 • Entrega 19/08", "1057 • Delivery 19 Aug", "Informe a data do pedido certo.", "Give the date for the right order.")),
  "EML-04": example("O sistema mostra 20 unidades do item 304, mas a prateleira tem 8.",
    "The system shows 20 units of item 304, but the shelf has 8.",
    step("Prateleira • 8 unidades", "Shelf • 8 units", "Conte de novo antes de avisar, para ter certeza.", "Count again before reporting, to be sure."),
    step("Mensagem • o quê e o impacto", "Message • what and the impact", "Diga em uma linha o que aconteceu e o que isso afeta.", "Say in one line what happened and what it affects."),
    step("Mensagem • próximo passo", "Message • next step", "Termine com uma sugestão: “Sugiro corrigir o sistema hoje. Posso fazer?”", "End with a suggestion: “I suggest fixing the system today. Shall I?”")),
  "VDO-02": example("Sua entrevista por vídeo é às 14h, pelo celular.",
    "Your video interview is at 2 pm, on your phone.",
    step("13h45 • Bateria e carregador", "1:45 pm • Battery and charger", "Carregue o celular e apoie-o na altura dos olhos.", "Charge the phone and prop it up at eye level."),
    step("Câmera • lugar calmo", "Camera • quiet place", "Escolha um lugar silencioso, com luz na frente do rosto.", "Choose a quiet place with light in front of your face."),
    step("Conexão caiu • “Pode repetir?”", "Connection dropped • “Could you repeat?”", "Se algo falhar, avise com calma e peça para repetir.", "If something fails, say so calmly and ask them to repeat.")),
  "POS-03": example("Uma pessoa mostra a foto de um Pix de R$ 35 no balcão da loja.",
    "A customer shows a photo of a R$35 Pix payment at the counter.",
    step("Venda • R$ 35,00", "Sale • R$35.00", "Confira o total da venda no caixa.", "Check the sale total at the register."),
    step("Caixa → Recebimentos", "Register → Payments received", "Consulte o registro autorizado da loja. A foto sozinha não confirma o crédito.", "Check the store’s authorized record. A photo alone cannot confirm receipt."),
    step("Pix recebido • R$ 35,00", "Pix received • R$35.00", "Compare o valor e a referência da venda antes de liberar o produto.", "Match the amount and sale reference before releasing the item.")),
  "CRM-01": example("Você prometeu dar retorno a três clientes, mas vai folgar na sexta.",
    "You promised to get back to three customers, but you are off on Friday.",
    step("Clientes → Anotações", "Customers → Notes", "Abra o registro de cada cliente no sistema da equipe.", "Open each customer's record in the team's system."),
    step("Anotação • o quê e até quando", "Note • what and by when", "Escreva o pedido, o combinado e o prazo.", "Write the request, what was agreed and the deadline."),
    step("Colega • turno de sexta", "Colleague • Friday shift", "Avise o colega de que as anotações estão lá.", "Let your colleague know the notes are there.")),
  "INV-02": example("O aplicativo mostra 2 cadernos, mas a prateleira está vazia e o produto segue à venda on-line.",
    "The app shows 2 notebooks, but the shelf is empty and the item is still for sale online.",
    step("Prateleira • 0", "Shelf • 0", "Confira o depósito antes de concluir que acabou.", "Check the stockroom before deciding it has run out."),
    step("App • Caderno → Esgotado", "App • Notebook → Out of stock", "Corrija o estoque para parar as vendas on-line.", "Correct the stock to stop online sales."),
    step("Mensagem • gerente", "Message • manager", "Avise a gerente sobre a diferença e a correção.", "Tell your manager about the difference and the fix.")),
  "EML-03": example("A gerente pede para enviar o cronograma ao fornecedor A. O e-mail original cita o desconto do fornecedor B.",
    "Your manager asks you to send the schedule to supplier A. The original email mentions supplier B's discount.",
    step("E-mail • Cronograma + nota interna", "Email • Schedule + internal note", "Antes de encaminhar, leia todo o histórico e os anexos.", "Before forwarding, read the whole thread and its attachments."),
    step("Novo e-mail → Anexar • Cronograma.pdf", "New email → Attach • Schedule.pdf", "Escreva um e-mail novo só com o anexo necessário.", "Write a new email with only the attachment needed."),
    step("Para • Fornecedor A", "To • Supplier A", "Confira o destinatário e envie.", "Check the recipient and send.")),
  "JOB-04": example("Você vai se candidatar a três vagas diferentes pelo celular hoje.",
    "You are applying for three different jobs from your phone today.",
    step("Vaga • Recepcionista", "Job • Receptionist", "Leia o que a vaga pede e anote as palavras principais.", "Read what the job asks for and note the key words."),
    step("Currículo • resumo do topo", "Résumé • top summary", "Ajuste o resumo para mostrar primeiro a experiência que combina.", "Adjust the summary to show the matching experience first."),
    step("Anexar • Currículo-recepcao.pdf", "Attach • Resume-reception.pdf", "Salve um PDF por vaga e confira o nome antes de enviar.", "Save one PDF per job and check the file name before sending.")),
  "DOC-05": example("Uma vaga pede seu currículo em PDF de até 2 MB, e você só tem o currículo em papel.",
    "A job asks for your résumé as a PDF of up to 2 MB, and you only have it on paper.",
    step("Digitalizar documento", "Scan document", "Use o scanner do celular, por exemplo no Google Drive ou no app Arquivos do iPhone.", "Use the phone's scanner, for example in Google Drive or the iPhone Files app."),
    step("Páginas • 1 e 2", "Pages • 1 and 2", "Digitalize todas as páginas em um só arquivo, com boa luz.", "Scan all pages into one file, in good light."),
    step("Currículo.pdf • 1,2 MB", "Résumé.pdf • 1.2 MB", "Abra o PDF, confira se está legível e veja o tamanho antes de enviar.", "Open the PDF, check it is readable and check the size before sending.")),
  "WPP-03": example("Um cliente manda a foto de um produto quebrado e exige o dinheiro de volta hoje.",
    "A customer sends a photo of a broken product and demands their money back today.",
    step("Cliente • foto do produto", "Customer • product photo", "Peça desculpas e confirme que recebeu a foto.", "Apologise and confirm you received the photo."),
    step("Política • reembolso pela gerente", "Policy • refund by manager", "Confira quem pode aprovar e quando.", "Check who can approve it and when."),
    step("Resposta • prazo real", "Reply • real date", "Diga o próximo passo e a data real, sem prometer o que não pode cumprir.", "Give the next step and a real date, without promising what you cannot deliver.")),
};

function practice(skillId) {
  const reviewed = content.questionsForCompetency(skillId);
  return reviewed.length >= 2 ? reviewed : questions.filter(q => q.competencyId === skillId);
}

module.exports = { examples, practice };
