// Lia, the help panel: typed questions, push-to-talk and spoken answers.
// Props: pageContext, onClose, demo. Without a server it answers from js/data/companion-help.js.
(function () {
  "use strict";
  const P = window.Pitaya;
  const { t, component, prefs } = P;

  let state = null;
  let request = 0;

  const greeting = () =>
    t(
      "Olá! Sou Lia, sua guia Pitaya. Posso explicar os botões, ajudar a encontrar lições e orientar você pelo aplicativo. Como posso ajudar?",
      "Hello! I’m Lia, your Pitaya guide. I can explain buttons, help you find lessons and guide you around the app. How can I help?",
    );

  function start() {
    request += 1; // Ignore answers to questions from a previous conversation.
    state = {
      language: prefs.language,
      messages: [{ from: "lia", text: greeting() }],
      input: "",
      muted: state ? state.muted : false,
      listening: false,
      askingVoice: false,
      pending: false,
      serviceNotice: false,
    };
  }
  function update() {
    P.updateLayout();
    const transcript = document.querySelector("[data-transcript]");
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }
  function say(from, text) {
    state.messages.push({ from, text });
  }

  async function send(event, { demo, pageContext }) {
    event.preventDefault();
    const message = state.input.trim();
    if (!message || state.pending) return;
    const version = request;
    const question = { message, pageContext, language: prefs.language };
    say("learner", message);
    Object.assign(state, { input: "", serviceNotice: false, pending: true });
    update();
    let answer;
    try {
      answer = await P.api(demo ? "askDemoCompanion" : "askCompanion", question, {
        anonymous: demo,
      });
    } catch {
      answer = { response: window.PitayaData.companionFallback(question), aiGenerated: false };
    }
    if (version !== request) return;
    state.pending = false;
    state.serviceNotice = !answer.aiGenerated;
    say("lia", answer.response);
    update();
    if (!state.muted) P.speak(answer.response);
  }

  function toggleListening() {
    if (state.listening) return P.voice.stop();
    if (!P.voice.supported) {
      say(
        "lia",
        t(
          "O reconhecimento de voz não está disponível neste navegador. Você pode escrever sua pergunta.",
          "Speech recognition is unavailable in this browser. You can type your question instead.",
        ),
      );
      return update();
    }
    if (!P.voice.allowed) {
      state.askingVoice = !state.askingVoice;
      return update();
    }
    P.voice.listen({
      onText: (text) => {
        if (state) state.input = text;
      },
      onStop: (reason) => {
        if (!state) return;
        state.listening = false;
        if (reason === "blocked" || reason === "failed")
          say(
            "lia",
            t(
              "Não foi possível usar o microfone agora. Você pode escrever sua pergunta.",
              "The microphone did not work this time. You can type your question instead.",
            ),
          );
        update();
      },
    });
    state.listening = true;
    update();
  }
  function answerConsent(allowed) {
    state.askingVoice = false;
    P.voice.allowed = allowed;
    if (allowed) toggleListening();
    else update();
  }

  function close(onClose) {
    request += 1;
    state = null; // Set first, so stopping the microphone changes nothing on the screen.
    P.voice.stop();
    onClose();
    P.stopSpeaking();
  }

  component("companion", {
    template: `
    <section class="fixed inset-x-3 bottom-24 z-50 flex max-h-[72vh] flex-col rounded-3xl border bg-card p-5 shadow-2xl sm:inset-x-auto sm:bottom-8 sm:right-8 sm:w-[420px]" aria-label="Companheiro Pitaya" data-en-aria-label="Pitaya companion">
      <div class="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 class="text-2xl text-primary">Pitaya</h2>
          <p class="text-sm text-muted-foreground" data-text="subtitle"></p>
        </div>
        <button class="button-secondary !min-h-11 !px-3" type="button" aria-label="Fechar companheiro" data-en-aria-label="Close companion" data-bind="onclick:close">
          <svg data-icon="x" class="size-5"></svg>
        </button>
      </div>
      <div class="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1" aria-live="polite" data-transcript>
        <div data-each="messages" class="rounded-2xl p-3 text-base" data-class="fromLia ? bg-secondary text-secondary-foreground : ml-8 bg-primary text-primary-foreground" data-text="text"></div>
        <p data-if="pending" class="text-sm text-muted-foreground" role="status" data-en="Preparing guidance…">Preparando uma orientação…</p>
      </div>
      <p data-if="serviceNotice" class="mt-3 text-sm text-muted-foreground" role="status" data-en="AI is unavailable right now. This guidance comes from Pitaya’s help guide; you can try again.">A IA está indisponível agora. Esta orientação vem do guia do Pitaya; você pode tentar novamente.</p>
      <form data-if="!askingVoice" class="mt-4" data-bind="onsubmit:send">
        <label class="mb-2 block text-sm font-semibold" for="companion-message" data-en="Type your question">Escreva sua pergunta</label>
        <p id="companion-privacy" class="mb-2 text-sm text-muted-foreground" data-en="Your message may be sent to an AI service. Do not type your name, phone number, documents, address or passwords.">Sua mensagem pode ser enviada a um serviço de IA. Não escreva seu nome, telefone, documentos, endereço ou senhas.</p>
        <div class="flex gap-2">
          <input id="companion-message" aria-describedby="companion-privacy" class="min-h-13 min-w-0 flex-1 rounded-2xl border bg-background px-4" placeholder="Como posso continuar?" data-en-placeholder="How can I continue?" maxlength="1000" data-bind="value:input oninput:setInput">
          <button class="button-main !min-h-13 !px-4" type="submit" aria-label="Enviar pergunta" data-en-aria-label="Send question" data-bind="disabled:cannotSend">
            <svg data-icon="send" class="size-5"></svg>
          </button>
        </div>
      </form>
      <div data-if="askingVoice" class="voice-panel" role="group" aria-labelledby="companion-voice">
        <p id="companion-voice"><strong data-en="Can we use your microphone?">Podemos usar seu microfone?</strong> <span data-en="Your browser turns your voice into text and may send the sound to its maker. Pitaya does not record it. You can stop at any time.">O navegador transforma sua voz em texto e pode enviar o som à empresa que o criou. O Pitaya não grava. Você pode parar quando quiser.</span></p>
        <div class="voice-actions">
          <button class="button-main" type="button" data-bind="onclick:allowVoice" data-en="Yes, use microphone">Sim, usar microfone</button>
          <button class="button-secondary" type="button" data-bind="onclick:refuseVoice" data-en="No, I will type">Não, vou escrever</button>
        </div>
      </div>
      <div data-if="!askingVoice" class="mt-3 flex flex-wrap gap-2">
        <button class="button-secondary !min-h-11 !px-3" type="button" data-bind="onclick:toggleListening aria-pressed:listeningState"><svg data-if="listening" data-icon="square" class="size-4"></svg><svg data-if="!listening" data-icon="mic" class="size-4"></svg><span data-text="listenLabel"></span></button>
        <button class="button-secondary !min-h-11 !px-3" type="button" data-bind="onclick:toggleMuted aria-pressed:mutedState"><svg data-if="muted" data-icon="volume-off" class="size-4"></svg><svg data-if="!muted" data-icon="volume" class="size-4"></svg><span data-text="muteLabel"></span></button>
        <span data-if="listening" class="inline-flex items-center gap-2 text-sm text-pitaya"><svg data-icon="mic" class="size-4"></svg><span data-en="Microphone on for this question only">Microfone ligado só para esta pergunta</span></span>
      </div>
    </section>`,
    data: (props) => {
      if (!state || state.language !== prefs.language) start();
      const { input, muted, listening, askingVoice, pending, serviceNotice } = state;
      return {
        subtitle: props.demo
          ? t("Lia · Ajuda por IA na demonstração", "Lia · AI help in the demo")
          : t("Orientação contextual por IA", "Contextual AI guidance"),
        messages: state.messages.map((message, key) => ({
          key,
          text: message.text,
          fromLia: message.from === "lia",
        })),
        input,
        muted,
        listening,
        askingVoice,
        allowVoice: () => answerConsent(true),
        refuseVoice: () => answerConsent(false),
        pending,
        serviceNotice,
        mutedState: String(muted),
        listeningState: String(listening),
        cannotSend: !input.trim() || pending,
        listenLabel: listening ? t("Parar de ouvir", "Stop listening") : t("Falar", "Speak"),
        muteLabel: muted ? t("Ativar voz", "Unmute") : t("Silenciar", "Mute"),
        setInput: (event) => {
          state.input = event.target.value;
          P.updateLayout();
        },
        send: (event) => send(event, props),
        toggleListening,
        toggleMuted: () => {
          state.muted = !state.muted;
          if (state.muted) P.stopSpeaking();
          update();
        },
        close: () => close(props.onClose),
      };
    },
  });
})();
