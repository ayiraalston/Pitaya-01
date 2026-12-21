// Garden categories and the rule that decides how grown each plant is.
// Plain script: in the browser everything is added to window.PitayaData; the server loads it with require().
(function (root) {
  "use strict";
  const data = (root.PitayaData = root.PitayaData || {});
  // One plant per small group of closely related skills. Each skill is in exactly one group.
  const gardenAreas = [
    { id: "safety", name: { pt: "Segurança on-line", en: "Staying safe online" }, competencyIds: ["DIG-02", "SEC-01", "SEC-05"] },
    { id: "ai", name: { pt: "Inteligência artificial", en: "Using AI" }, competencyIds: ["DIG-03"] },
    { id: "email", name: { pt: "E-mail no trabalho", en: "Email at work" }, competencyIds: ["EML-03", "EML-04"] },
    { id: "customers", name: { pt: "Atendimento ao cliente", en: "Customer care" }, competencyIds: ["WPP-03", "CRM-01"] },
    { id: "spreadsheets", name: { pt: "Planilhas", en: "Spreadsheets" }, competencyIds: ["XLS-03", "XLS-05"] },
    { id: "files", name: { pt: "Documentos e arquivos", en: "Documents and files" }, competencyIds: ["DOC-05", "CLD-04"] },
    { id: "shop", name: { pt: "Caixa, pedidos e estoque", en: "Checkout, orders and stock" }, competencyIds: ["POS-03", "ERP-01", "INV-02"] },
    { id: "job-search", name: { pt: "Busca de emprego", en: "Job hunting" }, competencyIds: ["JOB-04", "VDO-02"] },
  ];

  // Category plants summarize existing evidence, without awarding new competencies.
  function gardenAreaProgress(
    area,
    evidence,
    credentials,
    completedCompetencyIds,
  ) {
    const belongs = (id) => area.competencyIds.includes(id);
    const credential = credentials.some((item) => belongs(item.competencyId));
    const demonstrated = evidence.some((item) => belongs(item.competencyId) && item.status === "demonstrated");
    const growing = evidence.some((item) => belongs(item.competencyId)) || completedCompetencyIds.some(belongs);
    const completed = completedCompetencyIds.some(belongs);
    const stage = credential ? 4 : demonstrated || completed ? 3 : growing ? 2 : 1;
    return { stage, credential, growing };
  }

  Object.assign(data, { gardenAreas, gardenAreaProgress });
  if (typeof module !== "undefined") module.exports = data;
})(typeof globalThis !== "undefined" ? globalThis : window);
