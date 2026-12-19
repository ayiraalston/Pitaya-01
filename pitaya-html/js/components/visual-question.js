// Question with answer buttons and, when available, a zoomable training screen.
// Props: question, selected, onSelect, disabled.
(function () {
  "use strict";
  const { t, local, speak, component, prefs } = window.Pitaya;

  // ---- Zoom: buttons, Ctrl/trackpad wheel, pinch and drag ----
  const MAX = 2.5;
  const views = new WeakMap();

  function viewOf(content) {
    if (!views.has(content)) views.set(content, { scale: 1, x: 0, y: 0 });
    return views.get(content);
  }
  function apply(content, change) {
    const view = Object.assign(viewOf(content), change);
    const frame = content.parentElement;
    view.scale = Math.max(1, Math.min(MAX, view.scale));
    // Keep the drawing inside its frame. On phones it is wider than the frame even at 100%.
    const width = content.scrollWidth * view.scale;
    const height = content.offsetHeight * view.scale;
    view.x = Math.min(0, Math.max(frame.clientWidth - width, view.x));
    view.y = Math.min(0, Math.max(frame.clientHeight - height, view.y));
    content.style.transformOrigin = "0 0";
    content.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
  }
  /** Zooms while keeping the point (px, py) of the frame in place. */
  function zoomAt(content, scale, px, py) {
    const view = viewOf(content);
    const next = Math.max(1, Math.min(MAX, scale));
    const ratio = next / view.scale;
    apply(content, { scale: next, x: px - (px - view.x) * ratio, y: py - (py - view.y) * ratio });
  }
  function zoomButton(step) {
    return (event) => {
      const content = event.currentTarget
        .closest("[data-question]")
        .querySelector("[data-zoom-content]");
      const frame = content.parentElement;
      if (!step) return apply(content, { scale: 1, x: 0, y: 0 });
      zoomAt(content, viewOf(content).scale + step, frame.clientWidth / 2, frame.clientHeight / 2);
    };
  }
  const contentAt = (target) => {
    const frame = target.closest && target.closest("[data-zoom] .touch-none");
    return frame && frame.querySelector("[data-zoom-content]");
  };

  document.addEventListener(
    "wheel",
    (event) => {
      const content = contentAt(event.target);
      if (!content || !event.ctrlKey) return; // A normal wheel keeps scrolling the page.
      event.preventDefault();
      const box = content.parentElement.getBoundingClientRect();
      const scale = viewOf(content).scale * Math.exp(-event.deltaY * 0.01);
      zoomAt(content, scale, event.clientX - box.left, event.clientY - box.top);
    },
    { passive: false },
  );

  const pointers = new Map();
  let dragged = false;
  document.addEventListener("pointerdown", (event) => {
    const content = contentAt(event.target);
    if (!content) return;
    if (pointers.size === 0) dragged = false;
    pointers.set(event.pointerId, { content, x: event.clientX, y: event.clientY });
  });
  document.addEventListener("pointermove", (event) => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    const { content } = pointer;
    const view = viewOf(content);
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    dragged = true;
    const other = [...pointers.values()].find((item) => item !== pointer);
    if (other) {
      const before = Math.hypot(pointer.x - other.x, pointer.y - other.y);
      const after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
      const box = content.parentElement.getBoundingClientRect();
      const scale = view.scale * (after / Math.max(1, before));
      const middleX = (event.clientX + other.x) / 2 - box.left;
      const middleY = (event.clientY + other.y) / 2 - box.top;
      zoomAt(content, scale, middleX, middleY);
    } else apply(content, { x: view.x + dx, y: view.y + dy });
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  for (const name of ["pointerup", "pointercancel"])
    document.addEventListener(name, (event) => pointers.delete(event.pointerId));
  // Dragging over a marker must not choose that answer.
  document.addEventListener(
    "click",
    (event) => {
      if (dragged && contentAt(event.target)) event.stopPropagation();
      dragged = false;
    },
    true,
  );

  const sampleCells = () => [
    "Item",
    t("Valor", "Amount"),
    "Total",
    t("Transporte", "Transport"),
    "R$ 24,00",
    "",
    t("Material", "Materials"),
    "R$ 80,00",
    "",
    t("Alimentação", "Food"),
    "R$ 45,00",
    "",
    "Internet",
    "R$ 60,00",
    "R$ 209,00",
  ];

  component("visual-question", {
    template: `
    <div class="space-y-5" data-question>
      <div class="flex items-start justify-between gap-3">
        <p class="max-w-3xl text-xl font-semibold leading-relaxed" data-text="prompt"></p>
        <button class="button-secondary shrink-0 !min-h-12 !px-3" type="button" aria-label="Ouvir pergunta e respostas" data-en-aria-label="Hear question and answers" data-bind="onclick:narrate">
          <svg data-icon="volume" class="size-5"></svg>
        </button>
      </div>
      <div data-if="hasVisual">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p class="text-sm text-muted-foreground" data-en="Training recreation with sample data">Recriação educacional com dados de exemplo</p>
          <div class="flex gap-2" aria-label="Controles de zoom" data-en-aria-label="Zoom controls">
            <button class="button-secondary !min-h-11 !px-3" type="button" aria-label="Redefinir zoom" data-en-aria-label="Reset zoom" data-bind="onclick:zoomReset">
              <svg data-icon="rotate-ccw" class="size-5"></svg>
            </button>
          </div>
        </div>
        <div data-zoom>
          <div>
            <div class="mb-3 flex justify-end gap-2">
              <button class="button-secondary !min-h-11 !px-3" type="button" aria-label="Diminuir zoom" data-en-aria-label="Zoom out" data-bind="onclick:zoomOut">
                <svg data-icon="minus" class="size-5"></svg>
              </button>
              <button class="button-secondary !min-h-11 !px-3" type="button" aria-label="Aumentar zoom" data-en-aria-label="Zoom in" data-bind="onclick:zoomIn">
                <svg data-icon="plus" class="size-5"></svg>
              </button>
              <button class="button-secondary !min-h-11 !px-3" type="button" data-bind="onclick:zoomReset" data-en="Fit">Ajustar</button>
            </div>
            <div class="touch-none overflow-hidden rounded-2xl border bg-card">
              <div data-zoom-content data-keep-style class="w-full">
                <div class="relative aspect-[16/9] w-full min-w-[540px]">
                  <div data-if="isEmail" class="absolute inset-0 bg-card text-left text-foreground">
                    <div class="flex h-[12%] items-center justify-between border-b bg-secondary px-[4%]">
                      <strong class="text-[clamp(10px,1.5vw,18px)]">Outlook · <span data-en="Inbox">Caixa de entrada</span></strong>
                      <span class="text-[clamp(8px,1.1vw,14px)]" data-en="Demo account">Conta de demonstração</span>
                    </div>
                    <div class="absolute left-[17%] right-[6%] top-[17%] flex h-[14%] items-center justify-between text-[clamp(8px,1.25vw,16px)] font-semibold"><span data-en="Reply">Responder</span><span data-en="Forward">Encaminhar</span><span data-en="Delete">Excluir</span><span data-en="Archive">Arquivar</span></div>
                    <div class="absolute left-[6%] right-[6%] top-[39%]">
                      <p class="text-[clamp(9px,1.5vw,18px)] font-bold" data-en="Weekly planning">Planejamento da semana</p>
                      <p class="mt-[2%] text-[clamp(8px,1.2vw,15px)] text-muted-foreground" data-en="From: Supervisor · To: Learner">De: Supervisor · Para: Pessoa aprendiz</p>
                      <p class="mt-[4%] text-[clamp(8px,1.25vw,16px)]" data-en="Hello! Here is the plan for our conversation. This is a training example.">Olá! Segue o planejamento para nossa conversa. Este é um exemplo educacional.</p>
                    </div>
                  </div>
                  <div data-if="isSpreadsheet" class="absolute inset-0 bg-card p-[4%] text-left text-[clamp(8px,1.3vw,16px)]">
                    <div class="mb-[3%] font-bold" data-en="Spreadsheets · Sample expenses">Planilhas · Exemplo de despesas</div>
                    <div class="grid grid-cols-3 border-l border-t text-center">
                      <span data-each="cells" class="border-b border-r p-[4%]" data-text="text"></span>
                    </div>
                    <div class="absolute bottom-[19%] left-[12%] right-[12%] flex justify-between font-mono text-[clamp(7px,1.15vw,14px)]"><span data-en="=SUM(B2:B5)">=SOMA(B2:B5)</span><span data-en="=AVERAGE(B2:B5)">=MÉDIA(B2:B5)</span><span data-en="=IF(B2:B5)">=SE(B2:B5)</span></div>
                  </div>
                  <div data-if="isDrive" class="absolute inset-0 bg-card p-[7%] text-left">
                    <p class="text-[clamp(10px,1.6vw,20px)] font-bold" data-en="Share “Sample résumé.pdf”">Compartilhar “Currículo de exemplo.pdf”</p>
                    <p class="mt-[2%] text-[clamp(8px,1.1vw,14px)] text-muted-foreground" data-en="Choose the access level">Escolha o nível de acesso</p>
                    <div class="absolute left-[12%] right-[12%] top-[39%] flex justify-between text-[clamp(8px,1.3vw,16px)] font-semibold"><span data-en="Viewer">Leitor</span><span data-en="Commenter">Comentador</span><span data-en="Editor">Editor</span></div>
                    <div class="absolute bottom-[10%] left-[30%] right-[30%] text-center text-[clamp(8px,1.2vw,15px)] text-muted-foreground" data-en="Cancel">Cancelar</div>
                  </div>
                  <button data-each="hotspots" class="absolute flex size-[8%] min-h-8 min-w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-card font-bold shadow-lg transition" data-class="active ? bg-primary text-primary-foreground ring-4 ring-pitaya : bg-pitaya text-primary-foreground hover:bg-primary" type="button" data-bind="disabled:disabled onclick:choose aria-label:label aria-pressed:pressed style:position" data-text="id"></button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <p class="mt-3 text-sm text-muted-foreground"><span data-text="visualDescription"></span> <span data-en="Action reference">Fonte das ações</span>: <a class="underline" target="_blank" rel="noreferrer" data-bind="href:sourceUrl" data-text="sourceName"></a>.</p>
      </div>
      <div class="grid gap-3 sm:grid-cols-2" role="group" aria-label="Opções de resposta" data-en-aria-label="Answer options">
        <button data-each="options" class="flex min-h-16 items-center gap-4 rounded-2xl border-2 p-4 text-left font-semibold transition" data-class="active ? border-pitaya bg-secondary text-primary : border-border bg-card hover:border-pitaya" type="button" data-bind="disabled:disabled onclick:choose aria-pressed:pressed"><span class="flex size-9 shrink-0 items-center justify-center rounded-full" data-class="active ? bg-primary text-primary-foreground : bg-secondary text-primary" data-text="id"></span><span data-text="label"></span></button>
      </div>
    </div>`,
    data: ({ question, selected, onSelect, disabled }) => {
      const { visual } = question;
      const option = (item) => ({
        key: item.id,
        id: item.id,
        label: local(item.label),
        active: selected === item.id,
        pressed: String(selected === item.id),
        choose: () => onSelect(item.id),
      });
      return {
        key: question.id,
        disabled: Boolean(disabled),
        prompt: local(question.prompt),
        options: question.options.map(option),
        narrate: () =>
          speak(
            `${local(question.prompt)} ${question.options
              .map((item) => `${item.id}. ${local(item.label)}`)
              .join(". ")}`,
          ),
        hasVisual: Boolean(visual),
        ...(visual && {
          isEmail: visual.kind === "email",
          isSpreadsheet: visual.kind === "spreadsheet",
          isDrive: visual.kind !== "email" && visual.kind !== "spreadsheet",
          cells: sampleCells().map((text, key) => ({ key, text })),
          visualDescription: local(visual.alt),
          sourceUrl: visual.sourceUrl,
          sourceName: prefs.language === "pt" ? visual.application : visual.applicationEn,
          hotspots: question.options
            .filter((item) => item.hotspot && item.label.pt !== "Ainda não sei")
            .map((item) => ({
              ...option(item),
              label: `${item.id}: ${local(item.label)}`,
              position: `left: ${item.hotspot.x}%; top: ${item.hotspot.y}%`,
            })),
          zoomIn: zoomButton(0.5),
          zoomOut: zoomButton(-0.5),
          zoomReset: zoomButton(0),
        }),
      };
    },
  });
})();
