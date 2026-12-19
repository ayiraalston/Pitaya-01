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
  "DIG-02": example("No Word, você precisa repetir o código do pedido em uma nota de entrega.",
    "In Word, you need to repeat an order code on a delivery note.",
    step("Pedido • [AB-204]", "Order • [AB-204]", "Selecione apenas o código, incluindo o hífen.", "Select just the code, including the hyphen."),
    step("AB-204 → Copiar", "AB-204 → Copy", "Escolha Copiar para manter o código no original.", "Choose Copy to keep the original code in place."),
    step("Nota → Colar → AB-204", "Note → Paste → AB-204", "Clique no destino, cole e compare os dois códigos.", "Click the destination, paste and compare the two codes.")),
  "DIG-03": example("Você baixou uma nota fiscal no celular e precisa encontrá-la antes de enviar ao financeiro.",
    "You downloaded an invoice on your phone and need to find it before sending it to finance.",
    step("Arquivos → Downloads", "Files → Downloads", "Abra o aplicativo de arquivos e procure a pasta usada no download.", "Open the file manager and look for the folder used for the download."),
    step("Hoje • Nota-204.pdf", "Today • Invoice-204.pdf", "Procure pelo nome ou pela data em que o arquivo foi salvo.", "Look for the name or the date the file was saved."),
    step("Nota 204 • Loja Centro", "Invoice 204 • Central store", "Abra o PDF e confira o número e a loja.", "Open the PDF and check the number and store.")),
  "CLD-04": example("Uma colega precisa consultar a planilha de despesas no Google Drive sem alterar os valores.",
    "A colleague needs to read the expense sheet in Google Drive without changing amounts.",
    step("Despesas → Compartilhar", "Expenses → Share", "Abra o compartilhamento da planilha correta.", "Open sharing for the right sheet."),
    step("Equipe • Leitor", "Team • Viewer", "Confira o endereço da colega e escolha Leitor.", "Check your colleague’s address and choose Viewer."),
    step("Acesso geral • Restrito", "General access • Restricted", "Confira quem tem acesso antes de enviar o convite.", "Review who has access before sending the invitation.")),
  "ERP-01": example("A gerente pede a data de entrega do pedido 1042 no sistema da empresa.",
    "Your manager asks for the delivery date of order 1042 in the company system.",
    step("Pedidos → Buscar", "Orders → Search", "Abra a lista de pedidos existentes.", "Open the existing order list."),
    step("Número • 1042", "Number • 1042", "Digite o número completo e faça a busca.", "Enter the full number and search."),
    step("1042 • Entrega 12/08", "1042 • Delivery 12 Aug", "Confira o cliente e o número antes de informar a data.", "Check the customer and order number before reporting the date.")),
  "EML-04": example("Você vai enviar uma proposta em PDF pelo Outlook ou Gmail.",
    "You need to send a PDF proposal in Outlook or Gmail.",
    step("Nova mensagem → Anexar", "New message → Attach", "Use o botão de anexo, geralmente indicado por um clipe.", "Use the attachment button, usually a paper clip."),
    step("Arquivos → Proposta.pdf", "Files → Proposal.pdf", "Escolha a versão aprovada e aguarde o envio do arquivo.", "Select the approved version and wait for the upload."),
    step("Rascunho • Proposta.pdf", "Draft • Proposal.pdf", "Abra o anexo e confira o destinatário antes de enviar.", "Open the attachment and check the recipient before sending.")),
  "VDO-02": example("Em uma reunião pelo celular no Meet ou Teams, você vai apresentar o total das vendas.",
    "In a Meet or Teams call on your phone, you need to present the sales total.",
    step("Reunião • Microfone riscado", "Meeting • Crossed-out mic", "Toque na tela para ver os controles e confira se está no mudo.", "Tap the screen for controls and check whether you are muted."),
    step("Microfone • Ativo", "Microphone • On", "Na sua vez, toque no microfone para falar.", "When it is your turn, tap the microphone to speak."),
    step("Microfone • Silenciado", "Microphone • Muted", "Ao terminar, toque de novo para evitar ruídos.", "Tap again when finished to reduce background noise.")),
  "POS-03": example("Uma pessoa mostra a foto de um Pix de R$ 35 no balcão da loja.",
    "A customer shows a photo of a R$35 Pix payment at the counter.",
    step("Venda • R$ 35,00", "Sale • R$35.00", "Confira o total da venda no caixa.", "Check the sale total at the register."),
    step("Caixa → Recebimentos", "Register → Payments received", "Consulte o registro autorizado da loja. A foto sozinha não confirma o crédito.", "Check the store’s authorized record. A photo alone cannot confirm receipt."),
    step("Pix recebido • R$ 35,00", "Pix received • R$35.00", "Compare o valor e a referência da venda antes de liberar o produto.", "Match the amount and sale reference before releasing the item.")),
  "CRM-01": example("Uma cliente que já fez um pedido quer atualizar o telefone de contato.",
    "A returning customer wants to update her contact number.",
    step("Clientes → Buscar", "Customers → Search", "Siga a verificação da empresa e procure o cadastro existente.", "Follow company verification steps and find the existing record."),
    step("Cadastro → Telefone", "Record → Phone", "Atualize apenas o campo necessário ao atendimento.", "Update only the field needed for service."),
    step("Telefone • Final 42 → Salvar", "Phone • Ends in 42 → Save", "Confira a alteração e salve sem criar uma segunda ficha.", "Check the change and save without creating a duplicate.")),
  "INV-02": example("A papelaria vendeu cinco das doze caixas de canetas. O estoque mínimo é oito.",
    "A stationery shop sold five of twelve boxes of pens. Minimum stock is eight.",
    step("Estoque • 12 caixas", "Stock • 12 boxes", "Confira o saldo inicial e a unidade de medida.", "Check the starting balance and unit."),
    step("Saída • 5 → Saldo • 7", "Shipped • 5 → Balance • 7", "Registre a saída uma vez e confira o saldo.", "Record the shipment once and check the balance."),
    step("7 disponíveis • Mínimo 8", "7 available • Minimum 8", "Avise a equipe de reposição porque o saldo ficou abaixo do mínimo.", "Notify the restocking team because stock fell below the minimum.")),
  "EML-03": example("A equipe de compras precisa ver a cotação que chegou ao seu e-mail.",
    "Purchasing needs the quote that arrived in your inbox.",
    step("Entrada → Cotação", "Inbox → Quote", "Abra a mensagem e confira se pode compartilhá-la.", "Open the message and check permission to share it."),
    step("Cotação → Encaminhar", "Quote → Forward", "Escolha Encaminhar e informe o endereço da equipe.", "Choose Forward and enter the team address."),
    step("Para • Compras", "To • Purchasing", "Revise o histórico e os anexos antes de enviar.", "Review the thread and attachments before sending.")),
  "JOB-04": example("Uma vaga pede seu currículo em PDF pelo celular.",
    "A job application asks you to upload a PDF résumé from your phone.",
    step("Vaga → Anexar currículo", "Job → Upload résumé", "Abra a seleção de arquivos na candidatura.", "Open the file picker in the application."),
    step("Documentos → Currículo.pdf", "Documents → Résumé.pdf", "Selecione a versão atual em PDF.", "Select the current PDF version."),
    step("Anexo • Currículo.pdf", "Attachment • Résumé.pdf", "Confira o nome do arquivo antes de concluir.", "Check the file name before submitting.")),
  "DOC-05": example("Você precisa compartilhar uma proposta mantendo o formato do documento.",
    "You need to share a proposal while keeping its layout.",
    step("Word ou Documentos Google → Arquivo", "Word or Google Docs → File", "Confira o texto da versão final.", "Review the final text."),
    step("Exportar ou baixar → PDF", "Export or download → PDF", "Escolha PDF entre os formatos disponíveis.", "Choose PDF from the available formats."),
    step("Proposta.pdf • 2 páginas", "Proposal.pdf • 2 pages", "Abra a cópia e confira se as duas páginas estão completas.", "Open the copy and make sure both pages are complete.")),
  "WPP-03": example("Clientes perguntam pelo horário da loja no WhatsApp Business.",
    "Customers ask for shop hours on WhatsApp Business.",
    step("Respostas rápidas → Nova", "Quick replies → New", "Prepare uma resposta curta com os horários atuais.", "Write a short reply with current opening hours."),
    step("/horario → 9h às 18h", "/hours → 9 am to 6 pm", "Salve um atalho fácil de lembrar.", "Save a memorable shortcut."),
    step("Conversa → /horario", "Chat → /hours", "Insira a resposta e ajuste o texto antes de enviar.", "Insert the reply and adapt it before sending.")),
};

function practice(skillId) {
  const reviewed = content.questionsForCompetency(skillId);
  return reviewed.length >= 2 ? reviewed : questions.filter(q => q.competencyId === skillId);
}

module.exports = { examples, practice };
