// Welcome page.
Pitaya.page({
  setup: () => () => {
    const { t } = Pitaya;
    return {
      benefits: [
        {
          key: "experience",
          icon: "heart",
          title: t("Sua experiência conta", "Your experience counts"),
          body: t(
            "Trabalho formal, informal, comunitário e empreendedorismo são reconhecidos como conhecimento profissional.",
            "Formal, informal, community and entrepreneurial work all count as professional experience.",
          ),
        },
        {
          key: "learn",
          icon: "sparkles",
          title: t("Aprenda o que faz sentido", "Learn what matters"),
          body: t(
            "Um diagnóstico visual encontra seus pontos fortes. A IA personaliza explicações usando lições revisadas.",
            "A visual diagnostic finds your strengths. AI personalizes explanations using reviewed lessons.",
          ),
        },
        {
          key: "privacy",
          icon: "shield-check",
          title: t("Privacidade desde o início", "Privacy from the start"),
          body: t(
            "Sem endereço exato, dados bancários ou decisões automáticas de contratação. Você controla suas credenciais.",
            "No exact address, banking data or automated hiring decisions. You control your credentials.",
          ),
        },
      ],
    };
  },
});
