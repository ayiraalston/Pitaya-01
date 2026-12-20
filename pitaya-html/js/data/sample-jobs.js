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
      text("Conferir os totais de despesas em planilhas, enviar e-mails com dados de pagamento a fornecedores e digitalizar recibos em PDF pelo celular.",
        "Check expense totals in spreadsheets, send emails with payment details to suppliers and scan receipts to PDF with the phone.")),
    job("f2", text("Assistente de contas a pagar", "Accounts payable assistant"), "Oficina Jacarandá", "Lapa", hybrid,
      text("Setor financeiro. Filtrar faturas e conferir totais em planilhas. Relatar problemas nos pagamentos à gerência.",
        "Finance team. Filter invoices and check totals in spreadsheets. Report payment problems to the manager.")),
    job("f3", text("Auxiliar financeiro — início imediato", "Finance assistant — start today"), "Vaga Rápida", "São Paulo", remote,
      text("Ganhe muito trabalhando em casa. Pague uma taxa de inscrição por Pix para garantir a vaga.",
        "Earn a lot working from home. Pay a registration fee by Pix to secure the job.")),
    job("f4", text("Auxiliar financeiro de vendas", "Sales finance assistant"), "Distribuidora Araucária", "Osasco", onSite,
      text("Acompanhar pedidos de clientes, filtrar vendas e conferir totais em planilhas e manter o cadastro de clientes.",
        "Track customer orders, filter sales and check totals in spreadsheets and keep customer records.")),
    job("f5", text("Analista financeiro", "Finance analyst"), "Grupo Manacá", "Pinheiros", hybrid,
      text("Filtrar dados e conferir totais em planilhas, acompanhar pedidos e dar acesso somente leitura a arquivos. Entrevista por vídeo pelo celular.",
        "Filter data and check totals in spreadsheets, track orders and give view-only access to files. Video interview by phone.")),
    job("a1", text("Auxiliar administrativo", "Administrative assistant"), "Instituto Quaresmeira", "Pirituba", onSite,
      text("Enviar e-mails com dados de funcionários, relatar problemas à coordenação e digitalizar documentos em PDF.",
        "Send emails with staff details, report problems to the coordinator and scan documents to PDF.")),
    job("a2", text("Recepção e apoio administrativo", "Reception and administrative support"), "Clínica Aroeira", "Freguesia do Ó", onSite,
      text("Receber visitantes e enviar e-mails com dados de pacientes. Entrevista por vídeo pelo celular.",
        "Welcome visitors and send emails with patient details. Video interview by phone.")),
    job("a3", text("Apoio de escritório", "Office support"), "Editora Cambuci", "Barra Funda", hybrid,
      text("Cuidar de documentos administrativos e relatar problemas à gerência com clareza.",
        "Look after administrative documents and report problems to the manager clearly.")),
    job("a4", text("Assistente administrativo de projetos", "Project administrative assistant"), "Estúdio Embaúba", "Lapa", hybrid,
      text("Conferir totais de gastos em planilhas e dar acesso somente leitura aos arquivos do projeto.",
        "Check spending totals in spreadsheets and give view-only access to project files.")),
    job("a5", text("Digitação em casa — administrativo", "Home typing — administrative"), "Renda Já", "São Paulo", remote,
      text("Sem entrevista. Envie a senha do seu banco para receber adiantado.",
        "No interview. Send your bank password to be paid in advance.")),
    job("s1", text("Atendente por chat", "Chat support agent"), "Loja Pitangueira", "Santana", hybrid,
      text("Atendimento pelo WhatsApp, incluindo reclamações, e cadastro de clientes.",
        "Customer service on WhatsApp, including complaints, and customer records.")),
    job("s2", text("Atendimento por e-mail", "Email support"), "Livraria Guabiroba", "Perdizes", remote,
      text("Responder e-mails com dados de clientes e relatar problemas ao setor certo.",
        "Answer emails with customer details and report problems to the right team.")),
    job("s3", text("Atendimento a alunos", "Student support"), "Escola Jatobá", "Casa Verde", remote,
      text("Manter o cadastro de clientes em dia. Entrevista por vídeo pelo celular.",
        "Keep customer records up to date. Video interview by phone.")),
    job("r1", text("Operação de caixa", "Cashier"), "Mercado Sapucaia", "Perus", onSite,
      text("Trabalhar no caixa da loja e conferir pagamentos por Pix.",
        "Work at the store checkout and verify Pix payments.")),
    job("r2", text("Auxiliar de estoque", "Stock assistant"), "Loja Canela", "Caieiras", onSite,
      text("Atualizar o estoque da loja e conferir totais de entradas em planilhas.",
        "Update the store’s stock and check delivery totals in spreadsheets.")),
    job("r3", text("Vendas pelo WhatsApp", "WhatsApp sales"), "Ateliê Mulungu", "Jaraguá", hybrid,
      text("Vendas da loja pelo WhatsApp, incluindo reclamações. Conferir pagamentos por Pix.",
        "Store sales on WhatsApp, including complaints. Verify Pix payments.")),
    job("r4", text("Reposição de produtos", "Shelf stocker"), "Mercado Buriti", "Pirituba", onSite,
      text("Repor prateleiras da loja e atualizar o estoque.",
        "Refill the store’s shelves and update the stock.")),
  ];
  if (typeof module !== "undefined") module.exports = data;
})(typeof globalThis !== "undefined" ? globalThis : window);
