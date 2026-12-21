// Question with answer buttons and, when available, a zoomable training screen.
// Props: question, selected, onSelect, disabled.
(function () {
  "use strict";
  const { t, local, component, prefs } = window.Pitaya;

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
        <div>
          <p data-if="context" class="question-context" data-text="context"></p>
          <p class="max-w-3xl text-xl font-semibold leading-relaxed" data-text="prompt"></p>
        </div>
        <div data-component="listen-button" data-props="text:spoken"></div>
      </div>
      <div data-if="chat" class="rounded-2xl bg-secondary p-4">
        <p class="font-bold text-primary" data-text="sender"></p>
        <p data-each="messages" class="mt-3 rounded-xl bg-card p-3" data-text="text"></p>
      </div>
      <div data-if="hasVisual">
        <div data-zoom>
          <div>
            <div class="mb-3 flex justify-end gap-2" role="group" aria-label="Zoom da imagem" data-en-aria-label="Image zoom">
              <button class="button-secondary !min-h-11 !px-3" type="button" aria-label="Diminuir zoom" data-en-aria-label="Zoom out" data-bind="onclick:zoomOut">
                <svg data-icon="minus" class="size-5"></svg>
              </button>
              <button class="button-secondary !min-h-11 !px-3" type="button" aria-label="Aumentar zoom" data-en-aria-label="Zoom in" data-bind="onclick:zoomIn">
                <svg data-icon="plus" class="size-5"></svg>
              </button>
              <button class="button-secondary !min-h-11 !px-3" type="button" data-bind="onclick:zoomReset" data-en="Fit">Ajustar</button>
            </div>
            <div class="touch-none overflow-hidden rounded-2xl border bg-card" role="group" data-bind="aria-label:visualDescription">
              <div data-zoom-content data-keep-style class="w-full">
                <div class="relative aspect-[16/9] w-full min-w-[540px]">
                  <div data-if="isEmail" class="absolute inset-0 bg-card text-left text-foreground">
                    <div class="flex h-[12%] items-center justify-between border-b bg-secondary px-[4%]">
                      <strong class="training-text">Outlook · <span data-en="Inbox">Caixa de entrada</span></strong>
                      <span class="training-text" data-en="Demo account">Conta de demonstração</span>
                    </div>
                    <div class="absolute left-[17%] right-[6%] top-[17%] flex h-[14%] items-center justify-between training-text font-semibold"><span data-en="Reply">Responder</span><span data-en="Forward">Encaminhar</span><span data-en="Delete">Excluir</span><span data-en="Archive">Arquivar</span></div>
                    <div class="absolute left-[6%] right-[6%]" style="top: 47%">
                      <p class="training-text font-bold" data-en="Weekly planning">Planejamento da semana</p>
                      <p class="mt-[2%] training-text text-muted-foreground" data-en="From: Supervisor · To: Learner">De: Supervisor · Para: Pessoa aprendiz</p>
                      <p class="mt-[4%] training-text" data-en="Hello! Here is the plan for our conversation. This is a training example.">Olá! Segue o planejamento para nossa conversa. Este é um exemplo educacional.</p>
                    </div>
                  </div>
                  <div data-if="isSpreadsheet" class="absolute inset-0 bg-card p-[4%] text-left training-text">
                    <div class="font-bold" data-en="Spreadsheets · Expenses">Planilhas · Despesas</div>
                    <div class="grid grid-cols-3 border-l border-t text-center">
                      <span data-each="cells" class="border-b border-r sheet-cell" data-text="text"></span>
                    </div>
                    <div class="absolute bottom-[19%] left-[12%] right-[12%] flex justify-between font-mono training-text"><span data-en="=SUM(B2:B5)">=SOMA(B2:B5)</span><span data-en="=AVERAGE(B2:B5)">=MÉDIA(B2:B5)</span><span data-en="=IF(B2:B5)">=SE(B2:B5)</span></div>
                  </div>
                  <div data-if="isDrive" class="absolute inset-0 bg-card p-[7%] text-left">
                    <p class="training-text font-bold" data-en="Share “Sample résumé.pdf”">Compartilhar “Currículo de exemplo.pdf”</p>
                    <p class="mt-[2%] training-text text-muted-foreground" data-en="Choose the access level">Escolha o nível de acesso</p>
                    <div class="absolute left-[12%] right-[12%] top-[39%] flex justify-between training-text font-semibold"><span data-en="Viewer">Leitor</span><span data-en="Commenter">Comentador</span><span data-en="Editor">Editor</span></div>
                    <div class="absolute bottom-[10%] left-[30%] right-[30%] text-center training-text text-muted-foreground" data-en="Cancel">Cancelar</div>
                  </div>
                  <div data-if="isPicture" class="training-picture">
                    <div data-each="pictureItems" class="training-item" data-bind="class:className style:place"><svg data-each="icons" data-bind="data-icon:icon" data-icon="check"></svg><span data-text="label"></span></div>
                  </div>
                  <button data-each="hotspots" class="absolute flex size-[8%] training-marker -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-card font-bold shadow-lg transition" data-class="active ? bg-primary text-primary-foreground ring-4 ring-pitaya : bg-pitaya text-primary-foreground hover:bg-primary" type="button" data-bind="disabled:disabled onclick:choose aria-label:label aria-pressed:pressed style:position" data-text="id"></button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <p class="mt-3 text-sm text-muted-foreground"><span data-if="sourceUrl"><span data-en="Action reference">Fonte das ações</span>: <a class="underline" target="_blank" rel="noreferrer" data-bind="href:sourceUrl" data-text="sourceName"></a>.</span></p>
      </div>
      <div class="grid gap-3 sm:grid-cols-2" role="group" aria-label="Opções de resposta" data-en-aria-label="Answer options">
        <button data-each="options" class="flex min-h-16 items-center gap-4 rounded-2xl border-2 p-4 text-left font-semibold transition" data-class="active ? border-pitaya bg-secondary text-primary : border-border bg-card hover:border-pitaya" type="button" data-bind="disabled:disabled onclick:choose aria-pressed:pressed"><span class="flex size-9 shrink-0 items-center justify-center rounded-full" data-class="active ? bg-primary text-primary-foreground : bg-secondary text-primary" data-text="id"></span><span data-text="label"></span></button>
      </div>
      <div data-component="voice-answer" data-props="name:key options:spokenOptions onPick:pick disabled:disabled"></div>
    </div>`,
    data: ({ question, selected, onSelect, disabled }) => {
      const chat = question.id === "SEC-01-Q001";
      const visual = question.type === "visual_hotspot" ? question.visual : null;
      const messages = chat ? question.visual.items.slice(1).map((item, key) => ({ key, text: local(item.text) })) : [];
      const prompt = chat ? t("Como você responde a esta mensagem?", "How would you respond to this message?") : local(question.prompt);
      const context = chat ? "" : local(question.context);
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
        chat, messages, prompt,
        sender: t("Recrutamento · Logo da empresa", "Recruitment · Company logo"),
        options: question.options.map(option),
        context,
        // Read aloud: situation, question, picture description and answers.
        spoken: [
          context, prompt, ...messages.map(message => message.text),
          visual ? `${t("Imagem:", "Picture:")} ${local(visual.alt)}` : "",
          ...question.options.map((item) => `${item.id}: ${local(item.label).replace(/\.?$/, ".")}`),
        ]
          .filter(Boolean)
          .join(" "),
        spokenOptions: question.options.map((item) => ({
          id: item.id,
          letter: item.id,
          label: local(item.label),
        })),
        pick: ([id]) => onSelect(id),
        hasVisual: Boolean(visual),
        ...(visual && {
          isEmail: visual.kind === "email",
          isSpreadsheet: visual.kind === "spreadsheet",
          isDrive: visual.kind === "drive",
          isPicture: visual.kind === "picture",
          pictureItems: (visual.items || []).map((item, key) => ({
            key,
            className: `training-item tone-${item.tone}`,
            place: `left: ${item.x}%; top: ${item.y}%; width: ${item.w}%`,
            icons: item.icon ? [{ icon: item.icon }] : [],
            label: local(item.text),
          })),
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
