// Full-screen instructions shown before a quiz. Props: onStart, continueLabel.
(function () {
  "use strict";
  const { t, component } = window.Pitaya;

  component("quiz-instructions", {
    template: `
    <dialog data-modal aria-labelledby="quiz-title" aria-describedby="quiz-instruction-description" class="fixed inset-0 z-50 overflow-y-auto bg-background px-5 py-6 sm:px-8 sm:py-10">
      <div class="mx-auto max-w-2xl">
        <div class="flex items-center justify-between gap-4">
          <p class="font-semibold text-pitaya" data-en="Step 2 · Understand">Etapa 2 · Compreender</p>
          <button class="button-secondary !min-h-12 !px-4" type="button" aria-label="Mudar para inglês" data-en-aria-label="Switch to Portuguese" data-bind="onclick:toggleLanguage" data-text="otherLanguage"></button>
        </div>
        <h1 id="quiz-title" class="mt-10 text-4xl leading-tight text-primary outline-hidden sm:text-5xl" tabindex="-1" data-focus data-en="Before you begin">Antes de começar</h1>
        <p id="quiz-instruction-description" class="mt-4 text-xl leading-relaxed text-foreground" data-en="This quiz helps discover what you already know and what you can practise. It is not a pass-or-fail test.">Este quiz ajuda a descobrir o que você já sabe e o que pode praticar. Não é uma prova de aprovação ou reprovação.</p>
        <ol class="mt-8 space-y-6">
          <li data-each="steps" class="flex items-start gap-4 text-lg leading-relaxed">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-bold text-primary" aria-hidden="true" data-text="number"></span>
            <p data-text="text"></p>
          </li>
        </ol>
        <p class="mt-8 text-lg font-semibold text-primary" data-en="There is no timer. Take your time and start when you are ready.">Sem cronômetro. Leia com calma e comece quando estiver pronto.</p>
        <button class="button-main mt-8 w-full sm:w-auto" type="button" data-bind="onclick:start"><span data-en="I understand, start quiz">Entendi, começar quiz</span><svg data-icon="arrow-right" class="size-5"></svg></button>
      </div>
    </dialog>`,
    data: ({ onStart, continueLabel }) => ({
      start: onStart,
      steps: [
        t(
          "Leia a pergunta e observe a imagem, quando houver. Você pode usar o botão de áudio para ouvir a pergunta e as respostas.",
          "Read the question and look at the picture, if there is one. You can use the audio button to hear the question and answers.",
        ),
        t(
          "Toque ou clique em uma resposta. Sua escolha ficará destacada. Você pode mudar de ideia antes de continuar.",
          "Tap or click one answer. Your choice will be highlighted. You can change your mind before continuing.",
        ),
        t(
          `Pressione “${continueLabel}” para ir à próxima pergunta. Se não souber, escolha “Ainda não sei”.`,
          `Press “${continueLabel}” to move to the next question. If you are unsure, choose “I don’t know yet”.`,
        ),
      ].map((text, index) => ({ key: index, number: index + 1, text })),
    }),
  });
})();
