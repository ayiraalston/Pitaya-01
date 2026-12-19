// The five stages of the journey. Props: current (0-4), compact.
(function () {
  "use strict";
  const { t, component } = window.Pitaya;
  const stages = [
    { icon: "sprout", name: ["Semente", "Seed"], action: ["Descobrir", "Discover"] },
    { icon: "leaf", name: ["Cuidado", "Care"], action: ["Compreender", "Understand"] },
    { icon: "flower", name: ["Botão", "Bud"], action: ["Personalizar", "Personalize"] },
    { icon: "flower", name: ["Flor", "Flower"], action: ["Desenvolver", "Develop"] },
    { icon: "apple", name: ["Fruto", "Fruit"], action: ["Oportunidade", "Opportunity"] },
  ];

  component("lifecycle", {
    template: `
    <nav class="overflow-x-auto pb-2" aria-label="Etapas da sua jornada" data-en-aria-label="Your journey stages">
      <ol class="flex min-w-[620px] items-center gap-0">
        <li data-each="stages" class="flex flex-1 items-center last:flex-none">
          <div class="flex min-w-24 flex-col items-center text-center" data-bind="aria-current:current">
            <span class="mb-2 flex size-11 items-center justify-center rounded-full border-2" data-class="active ? border-pitaya bg-secondary text-primary ; complete ? border-leaf bg-accent text-success-foreground ; pending ? border-border bg-card text-muted-foreground">
              <svg data-each="icons" data-bind="data-icon:icon" data-icon="leaf" class="size-5"></svg>
            </span>
            <span class="text-sm font-bold" data-class="active ? text-primary : text-foreground" data-text="name"></span>
            <span data-if="showAction" class="text-xs text-muted-foreground" data-text="action"></span>
          </div>
          <span data-if="hasNext" class="mb-10 h-0.5 flex-1" data-class="complete ? bg-leaf : bg-border" aria-hidden="true"></span>
        </li>
      </ol>
    </nav>`,
    data: (props) => {
      const current = Number(props.current || 0);
      return {
        stages: stages.map((stage, index) => ({
          key: index,
          complete: index < current,
          active: index === current,
          pending: index > current,
          current: index === current ? "step" : null,
          icons: [{ icon: index < current ? "check" : stage.icon }],
          name: t(...stage.name),
          action: t(...stage.action),
          showAction: !props.compact,
          hasNext: index < stages.length - 1,
        })),
      };
    },
  });
})();
