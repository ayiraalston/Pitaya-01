// Familiarity with digital tools, before the diagnostic.
const areas = [
  { id: "documents", pt: "Documentos e e-mail", en: "Documents and email" },
  { id: "spreadsheets", pt: "Planilhas", en: "Spreadsheets" },
  { id: "files", pt: "Arquivos e downloads", en: "Files and downloads" },
  { id: "meetings", pt: "Reuniões on-line", en: "Online meetings" },
];
const levels = [
  { id: "new", pt: "Ainda não usei", en: "Not yet" },
  { id: "some", pt: "Já usei um pouco", en: "A little" },
  { id: "confident", pt: "Uso com confiança", en: "Confident" },
];

Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    const { t } = Pitaya;
    const familiarity = {};

    async function submit() {
      const answers = {
        ...data.questionnaire,
        familiarity: Object.entries(familiarity).map(([area, level]) => `${area}:${level}`),
      };
      const worked = await Pitaya.run(ctx, () =>
        Pitaya.api("saveQuestionnaire", { answers, completed: true }),
      );
      if (worked) Pitaya.go("diagnostico.html");
    }

    return () => ({
      areas: areas.map((area) => ({
        key: area.id,
        name: t(area.pt, area.en),
        levels: levels.map((level) => ({
          key: `${area.id}-${level.id}`,
          area: area.id,
          id: level.id,
          label: t(level.pt, level.en),
          active: familiarity[area.id] === level.id,
          choose: () => {
            familiarity[area.id] = level.id;
            ctx.update();
          },
        })),
      })),
      cannotContinue: Object.keys(familiarity).length < areas.length || ctx.busy,
      submit,
      buttonLabel: ctx.busy
        ? t("Salvando…", "Saving…")
        : t("Começar diagnóstico", "Start diagnostic"),
    });
  },
});
