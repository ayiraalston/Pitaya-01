// Manager's assignment with the expense sheet. Props: competencyId. Draws nothing for other topics.
(function () {
  "use strict";
  const { t, local, locale, component } = window.Pitaya;

  component("assignment", {
    template: `
    <section class="card-botanical my-6 p-5 sm:p-7" aria-label="Tarefa da gerente" data-en-aria-label="Manager’s assignment">
      <p class="text-sm font-bold uppercase tracking-widest text-pitaya" data-en="Manager’s assignment · Sample data">Tarefa da gerente · Dados de exemplo</p>
      <h2 class="mt-3 text-3xl text-primary" data-text="title"></h2>
      <p class="mt-4 leading-relaxed" data-text="brief"></p>
      <p class="mt-4 rounded-xl bg-secondary p-4 font-semibold" data-text="deliverable"></p>
      <div class="mt-5 overflow-x-auto rounded-xl border" role="region" aria-label="Planilha de despesas, role para ver todas as colunas" data-en-aria-label="Expense sheet, scroll to see all columns" tabindex="0">
        <table class="w-full min-w-[700px] text-left text-base">
          <caption class="p-3 text-left font-semibold" data-en="Original sheet · H2: R$ 1,000 · H3: 5%">Planilha original · H2: R$ 1.000 · H3: 5%</caption>
          <thead class="bg-secondary">
            <tr>
              <th data-each="headers" class="p-3" scope="col" data-text="text"></th>
            </tr>
          </thead>
          <tbody>
            <tr data-each="rows" class="border-t">
              <th class="p-3" scope="row" data-text="row"></th>
              <td class="p-3" data-text="id"></td>
              <td class="p-3" data-text="department"></td>
              <td class="p-3" data-text="status"></td>
              <td class="p-3" data-text="amount"></td>
              <td class="whitespace-nowrap p-3" data-text="date"></td>
              <td class="p-3" data-text="receipt"></td>
            </tr>
          </tbody>
        </table>
      </div>
      <details class="mt-5 rounded-xl border p-4">
        <summary class="cursor-pointer py-1 font-semibold text-primary" data-en="Background knowledge · Review before practicing">Conhecimentos necessários · Consulte antes de praticar</summary>
        <ul class="mt-4 list-disc space-y-4 pl-5 leading-relaxed">
          <li data-each="background" data-text="text"></li>
        </ul>
        <p class="mt-4 text-sm text-muted-foreground" data-en="Function names and separators follow the practice language. In Excel, they depend on language and regional settings.">Os nomes das funções e separadores seguem o idioma da prática. No Excel, eles dependem do idioma e das configurações regionais.</p>
      </details>
    </section>`,
    data: ({ competencyId }) => {
      const { spreadsheetAssignments, expenseSheet } = window.PitayaData;
      const assignment = spreadsheetAssignments[competencyId];
      if (!assignment) return null;
      return {
        title: local(assignment.title),
        brief: local(assignment.brief),
        deliverable: local(assignment.deliverable),
        headers: [
          t("Linha", "Row"),
          "A · ID",
          t("B · Área", "B · Department"),
          "C · Status",
          t("D · Valor (R$)", "D · Amount (R$)"),
          t("E · Data", "E · Date"),
          t("F · Comprovante", "F · Receipt"),
        ].map((text, key) => ({ key, text })),
        rows: expenseSheet.map((row) => ({
          key: row.row,
          row: row.row,
          id: row.id,
          department:
            row.department === "Finance" ? t("Financeiro", "Finance") : t("Operações", "Operations"),
          status: row.status === "Approved" ? t("Aprovada", "Approved") : t("Pendente", "Pending"),
          amount: row.amount.toLocaleString(locale(), { minimumFractionDigits: 2 }),
          date: row.date,
          receipt: row.receipt === "Yes" ? t("Sim", "Yes") : t("Não", "No"),
        })),
        background: assignment.background.map((item, key) => ({ key, text: local(item) })),
      };
    },
  });
})();
