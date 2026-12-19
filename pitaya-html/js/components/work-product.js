// Field where the learner types a calculated result. Props: question, value, onChange, disabled.
(function () {
  "use strict";
  const { local, component } = window.Pitaya;

  component("work-product", {
    template: `
    <div class="mt-6 rounded-2xl border-2 border-primary/20 bg-background p-5">
      <label class="block font-semibold text-primary" data-bind="for:inputId"><span data-text="label"></span> <span data-text="unit"></span></label>
      <p class="mt-2 text-muted-foreground" data-bind="id:hintId" data-en="Besides choosing the formula, calculate the result using the sheet. Enter only the number, without thousands separators. If you chose ‘I don’t know yet’, you may leave this blank.">Além de escolher a fórmula, calcule o resultado usando a planilha. Digite apenas o número, sem separador de milhar. Se escolheu ‘Ainda não sei’, pode deixar em branco.</p>
      <input class="mt-4 min-h-14 w-full rounded-xl border bg-card px-4 text-xl sm:max-w-xs" inputmode="decimal" autocomplete="off" data-bind="id:inputId aria-describedby:hintId value:value oninput:change disabled:disabled">
    </div>`,
    data: ({ question, value, onChange, disabled }) => {
      const product = question && question.workProduct;
      if (!product) return null; // This question has no calculation.
      return {
        key: question.id,
        inputId: `work-${question.id}`,
        hintId: `work-hint-${question.id}`,
        label: local(product.label),
        unit: product.unit === "money" ? "(R$)" : "",
        value,
        disabled,
        change: (event) => onChange(event.target.value),
      };
    },
  });
})();
