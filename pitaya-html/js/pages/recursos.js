// Public learning and employment resources.
const resources = [
  {
    name: "Escola do Trabalhador 4.0",
    pt: "Cursos on-line gratuitos de tecnologia do Ministério do Trabalho e Emprego, em parceria com a Microsoft.",
    en: "Free online technology courses from Brazil’s Ministry of Labor and Employment, in partnership with Microsoft.",
    url: "https://www.gov.br/trabalho-e-emprego/pt-br/servicos/trabalhador/qualificacao-profissional/caminho-digital",
  },
  {
    name: "Fundação Bradesco — Escola Virtual",
    pt: "Cursos on-line gratuitos de tecnologia e desenvolvimento profissional.",
    en: "Free online courses in technology and professional development.",
    url: "https://www.ev.org.br/",
  },
  {
    name: "CATE",
    pt: "Centro de Apoio ao Trabalho e Empreendedorismo da Prefeitura de São Paulo. Veja os endereços, incluindo a unidade de Perus.",
    en: "The São Paulo City Government’s Work and Entrepreneurship Support Center. See the addresses, including the Perus location.",
    url: "https://prefeitura.sp.gov.br/web/desenvolvimento/w/espaco_do_trabalhador/220255",
  },
  {
    name: "CEU Perus",
    pt: "Centro público em Perus com cursos e atividades. Veja a programação no site.",
    en: "A public center in Perus with courses and activities. See the schedule on its website.",
    url: "https://ceu.sme.prefeitura.sp.gov.br/unidade/ceu-perus/",
  },
];

Pitaya.page({
  setup: () => () => ({
    resources: resources.map((item) => ({
      key: item.url,
      name: item.name,
      url: item.url,
      description: Pitaya.t(item.pt, item.en),
    })),
  }),
});
