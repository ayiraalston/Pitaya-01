// "Listen" and "Answer by voice" buttons used next to every question.
(function () {
  "use strict";
  const P = window.Pitaya;
  const { t, component, voice } = P;

  // ---- Listen. Props: text (what to read) ----
  component("listen-button", {
    template: `
    <button class="button-secondary listen-button" type="button" data-bind="onclick:toggle" data-class="speaking ? is-on"><svg data-if="speaking" data-icon="square" class="size-5"></svg><svg data-if="!speaking" data-icon="volume" class="size-5"></svg><span data-text="label"></span></button>`,
    data: ({ text }) => {
      if (!P.canSpeak) return null;
      const speaking = P.isSpeaking(text);
      return {
        speaking,
        label: speaking ? t("Parar", "Stop") : t("Ouvir", "Listen"),
        toggle: () => (speaking ? P.stopSpeaking() : P.speak(text)),
      };
    },
  });

  // ---- Answer by voice ----
  // One state is enough: only one question can use the microphone at a time.
  let state = { name: null, asking: false, listening: false, message: "" };

  function change(patch, focus) {
    Object.assign(state, patch);
    P.refresh();
    // The button that had the focus may be gone, so move the focus to what replaced it.
    const target = focus && document.querySelector(`[data-voice-focus="${focus}"]`);
    if (target) target.focus();
  }

  function listen({ name, options, multiple, onPick }) {
    voice.listen({
      onText(text) {
        if (state.name !== name) return; // The question changed while we were listening.
        const ids = window.PitayaData.matchSpokenAnswer(text, options, multiple);
        if (ids.length) onPick(ids);
        const chosen = options.filter((option) => ids.includes(option.id));
        const labels = chosen.map((option) => `“${option.label}”`).join(", ");
        state.message = chosen.length
          ? t(
              `Ouvi: “${text}”. Marcamos ${labels}. Você pode mudar antes de continuar.`,
              `We heard: “${text}”. We selected ${labels}. You can change it before you continue.`,
            )
          : t(
              `Ouvi: “${text}”. Não encontramos uma resposta igual. Fale de novo ou toque na resposta.`,
              `We heard: “${text}”. We found no matching answer. Speak again or tap an answer.`,
            );
      },
      onStop(reason) {
        if (state.name !== name) return;
        const messages = {
          blocked: t(
            "O navegador não liberou o microfone. Toque na resposta.",
            "The browser did not allow the microphone. Please tap an answer.",
          ),
          failed: t(
            "A resposta por voz não funcionou agora. Toque na resposta.",
            "Voice answers did not work this time. Please tap an answer.",
          ),
          silent: t(
            "Não ouvimos nada. Fale de novo ou toque na resposta.",
            "We did not hear anything. Speak again or tap an answer.",
          ),
          stopped: t("Microfone desligado.", "Microphone off."),
        };
        change({ listening: false, message: messages[reason] || state.message }, "start");
      },
    });
    change({ asking: false, listening: true, message: "" }, "stop");
  }

  // Props: name (question id), options [{ id, label, letter }], multiple, onPick(ids), disabled.
  component("voice-answer", {
    template: `
    <div class="voice-answer">
      <button data-if="idle" class="button-secondary" type="button" data-voice-focus="start" data-bind="onclick:start"><svg data-icon="mic" class="size-5"></svg><span data-en="Answer by voice (optional)">Responder por voz (opcional)</span></button>
      <div data-if="asking" class="voice-panel" role="group" aria-labelledby="voice-consent">
        <p id="voice-consent"><strong data-en="Can we use your microphone?">Podemos usar seu microfone?</strong></p>
        <p data-en="Your browser turns your voice into text. It may send the sound to its maker, such as Google or Apple, and it uses internet data.">O navegador transforma sua voz em texto. Ele pode enviar o som à empresa que o criou, como Google ou Apple, e usa dados de internet.</p>
        <p data-en="Pitaya does not record or keep your voice. The microphone turns on for one answer at a time. You can stop it at any time, or tap your answer instead.">O Pitaya não grava nem guarda sua voz. O microfone liga para uma resposta por vez. Você pode parar quando quiser ou tocar na resposta.</p>
        <div class="voice-actions">
          <button class="button-main" type="button" data-voice-focus="allow" data-bind="onclick:allow" data-en="Yes, use microphone">Sim, usar microfone</button>
          <button class="button-secondary" type="button" data-bind="onclick:refuse" data-en="No, I will tap">Não, vou tocar</button>
        </div>
      </div>
      <div data-if="listening" class="voice-panel is-listening">
        <p role="status"><svg data-icon="mic"></svg><strong data-en="Microphone on. Say your answer.">Microfone ligado. Fale sua resposta.</strong></p>
        <button class="button-main" type="button" data-voice-focus="stop" data-bind="onclick:stop"><svg data-icon="square" class="size-5"></svg><span data-en="Stop microphone">Desligar microfone</span></button>
      </div>
      <p class="voice-message" role="status" data-text="message"></p>
      <button data-if="canRevoke" class="voice-revoke" type="button" data-bind="onclick:revoke" data-en="Do not use my microphone anymore">Não usar mais meu microfone</button>
    </div>`,
    data: (props) => {
      if (!voice.supported || props.disabled) {
        if (state.listening && state.name === props.name) voice.stop();
        return null;
      }
      if (state.name !== props.name) {
        // A new question always starts with the microphone off.
        state = { name: props.name, asking: false, listening: false, message: "" };
        voice.stop();
      }
      const { asking, listening, message } = state;
      return {
        key: props.name,
        idle: !asking && !listening,
        asking,
        listening,
        message,
        canRevoke: voice.allowed && !asking && !listening,
        start: () => (voice.allowed ? listen(props) : change({ asking: true, message: "" }, "allow")),
        allow: () => {
          voice.allowed = true;
          listen(props);
        },
        refuse: () => change({ asking: false }, "start"),
        stop: () => voice.stop(),
        revoke: () => {
          voice.allowed = false;
          change(
            { message: t("Pronto. Vamos perguntar antes de usar o microfone.", "Done. We will ask before using the microphone.") },
            "start",
          );
        },
      };
    },
  });
})();
