// Public learning and employment resources.
const resources = [
  {
    name: "Escola do Trabalhador 4.0",
    pt: "Cursos gratuitos oferecidos pelo Governo do Estado de São Paulo. Consulte disponibilidade e regras no site oficial.",
    en: "Free courses offered by the São Paulo State Government. Check availability and rules on the official website.",
    url: "https://escoladotrabalhador40.com.br/",
  },
  {
    name: "Fundação Bradesco — Escola Virtual",
    pt: "Cursos on-line gratuitos de tecnologia e desenvolvimento profissional.",
    en: "Free online courses in technology and professional development.",
    url: "https://www.ev.org.br/",
  },
  {
    name: "CATE",
    pt: "Centro de Apoio ao Trabalho e Empreendedorismo da Prefeitura de São Paulo. Consulte unidades e serviços atualizados.",
    en: "The São Paulo City Government’s Work and Entrepreneurship Support Center. Check current locations and services.",
    url: "https://prefeitura.sp.gov.br/web/trabalho_emprego/w/cate",
  },
  {
    name: "CEU Perus",
    pt: "Equipamento público da região de Perus. Consulte diretamente a programação e a disponibilidade de atividades digitais.",
    en: "A public facility in the Perus area. Check its program and digital activity availability directly.",
    url: "https://prefeitura.sp.gov.br/web/cultura/w/ceu/279452",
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
