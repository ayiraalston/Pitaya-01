// Invented job ads for the job agent demo. No real company, opening or Maturi data is used.
// The agent reads the Portuguese `ad`; `areas` and skills are deliberately not given to it.
(function (root) {
  "use strict";
  const data = (root.PitayaData = root.PitayaData || {});
  const text = (pt, en) => ({ pt, en });
  const onSite = text("Presencial", "On-site");
  const hybrid = text("Híbrido", "Hybrid");
  const remote = text("Remoto", "Remote");
  const job = (id, title, company, place, mode, ad) => ({ id, title, company, place, mode, ad });

  data.sampleJobs = [
    job("f1", text("Auxiliar financeiro", "Finance assistant"), "Comércio Ipê", "Perus", onSite,
      text("Somar despesas em planilhas, encaminhar e-mails a fornecedores e salvar recibos em PDF.",
        "Add up expenses in spreadsheets, forward emails to suppliers and save receipts as PDF.")),
    job("f2", text("Assistente de contas a pagar", "Accounts payable assistant"), "Oficina Jacarandá", "Lapa", hybrid,
      text("Setor financeiro. Filtrar faturas e somar totais em planilhas. Anexar comprovantes às mensagens.",
        "Finance team. Filter invoices and add up totals in spreadsheets. Attach receipts to messages.")),
    job("f3", text("Auxiliar financeiro — início imediato", "Finance assistant — start today"), "Vaga Rápida", "São Paulo", remote,
      text("Ganhe muito trabalhando em casa. Pague uma taxa de inscrição por Pix para garantir a vaga.",
        "Earn a lot working from home. Pay a registration fee by Pix to secure the job.")),
    job("f4", text("Auxiliar financeiro de vendas", "Sales finance assistant"), "Distribuidora Araucária", "Osasco", onSite,
      text("Localizar vendas no sistema de pedidos, filtrar e somar valores em planilhas e fazer o cadastro de clientes.",
        "Find sales in the order system, filter and add up amounts in spreadsheets and register customers.")),
    job("f5", text("Analista financeiro", "Finance analyst"), "Grupo Manacá", "Pinheiros", hybrid,
      text("Filtrar e somar dados em planilhas, usar o sistema de pedidos, dar acesso somente leitura a arquivos e participar de reuniões on-line.",
        "Filter and add up data in spreadsheets, use the order system, give view-only access to files and join online meetings.")),
    job("a1", text("Auxiliar administrativo", "Administrative assistant"), "Instituto Quaresmeira", "Pirituba", onSite,
      text("Encaminhar e-mails, anexar documentos e salvar arquivos em PDF.",
        "Forward emails, attach documents and save files as PDF.")),
    job("a2", text("Recepção e apoio administrativo", "Reception and administrative support"), "Clínica Aroeira", "Freguesia do Ó", onSite,
      text("Receber visitantes, encaminhar e-mails e organizar reuniões on-line.",
        "Welcome visitors, forward emails and host online meetings.")),
    job("a3", text("Apoio de escritório", "Office support"), "Editora Cambuci", "Barra Funda", hybrid,
      text("Cuidar de documentos administrativos e anexar arquivos às mensagens da equipe.",
        "Look after administrative documents and attach files to the team’s messages.")),
    job("a4", text("Assistente administrativo de projetos", "Project administrative assistant"), "Estúdio Embaúba", "Lapa", hybrid,
      text("Somar gastos em planilhas e dar acesso somente leitura aos arquivos do projeto.",
        "Add up spending in spreadsheets and give view-only access to project files.")),
    job("a5", text("Digitação em casa — administrativo", "Home typing — administrative"), "Renda Já", "São Paulo", remote,
      text("Sem entrevista. Envie a senha do seu banco para receber adiantado.",
        "No interview. Send your bank password to be paid in advance.")),
    job("s1", text("Atendente por chat", "Chat support agent"), "Loja Pitangueira", "Santana", hybrid,
      text("Atendimento pelo WhatsApp com respostas rápidas e cadastro de clientes.",
        "Customer service on WhatsApp with quick replies and customer registration.")),
    job("s2", text("Atendimento por e-mail", "Email support"), "Livraria Guabiroba", "Perdizes", remote,
      text("Encaminhar e-mails ao setor certo e anexar a segunda via de documentos.",
        "Forward emails to the right team and attach copies of documents.")),
    job("s3", text("Atendimento a alunos", "Student support"), "Escola Jatobá", "Casa Verde", remote,
      text("Responder alunos em reuniões on-line e manter o cadastro de clientes em dia.",
        "Help students in online meetings and keep customer records up to date.")),
    job("r1", text("Operação de caixa", "Cashier"), "Mercado Sapucaia", "Perus", onSite,
      text("Trabalhar no caixa da loja e conferir pagamentos por Pix.",
        "Work at the store checkout and verify Pix payments.")),
    job("r2", text("Auxiliar de estoque", "Stock assistant"), "Loja Canela", "Caieiras", onSite,
      text("Atualizar o estoque da loja e somar entradas em planilhas.",
        "Update the store’s stock and add up deliveries in spreadsheets.")),
    job("r3", text("Vendas pelo WhatsApp", "WhatsApp sales"), "Ateliê Mulungu", "Jaraguá", hybrid,
      text("Vendas da loja pelo WhatsApp com respostas rápidas. Conferir pagamentos por Pix.",
        "Store sales on WhatsApp with quick replies. Verify Pix payments.")),
    job("r4", text("Reposição de produtos", "Shelf stocker"), "Mercado Buriti", "Pirituba", onSite,
      text("Repor prateleiras da loja e atualizar o estoque.",
        "Refill the store’s shelves and update the stock.")),
  ];
  if (typeof module !== "undefined") module.exports = data;
})(typeof globalThis !== "undefined" ? globalThis : window);
