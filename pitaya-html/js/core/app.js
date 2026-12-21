// Shared by every page: language, accessibility preferences, narration, microphone and links.
(function () {
  "use strict";
  const STORE = "kare-ui-preferences";
  const defaults = {
    language: "pt",
    fontScale: 1,
    highContrast: false,
    reducedMotion: false,
    lowBandwidth: false,
    narrationRate: 1,
  };

  let prefs = { ...defaults };
  try {
    prefs = { ...prefs, ...JSON.parse(localStorage.getItem(STORE) || "{}") };
  } catch {
    /* A blocked store should not block learning. */
  }
  if (prefs.language !== "en") prefs.language = "pt";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) prefs.reducedMotion = true;

  const listeners = [];
  let narration = null; // What is being read aloud now: { text }.

  function applyPreferences() {
    const html = document.documentElement;
    html.lang = prefs.language === "pt" ? "pt-BR" : "en";
    html.style.fontSize = `${prefs.fontScale * 100}%`;
    html.classList.toggle("high-contrast", prefs.highContrast);
    html.classList.toggle("reduced-motion", prefs.reducedMotion);
    try {
      localStorage.setItem(STORE, JSON.stringify(prefs));
    } catch {
      /* no-op */
    }
  }

  const Pitaya = (window.Pitaya = {
    prefs,
    /** Pages inside /demo set data-root="../" on <body>. */
    root: document.currentScript.dataset.root || "",

    t: (pt, en) => (prefs.language === "pt" ? pt : en),
    /** Pick the current language from a { pt, en } object. */
    local: (text) => (text ? text[prefs.language] : ""),
    locale: () => (prefs.language === "pt" ? "pt-BR" : "en-US"),
    date: (value) => new Date(value).toLocaleDateString(Pitaya.locale()),

    setPreferences(patch) {
      Object.assign(prefs, patch);
      applyPreferences();
      Pitaya.refresh();
    },
    /** Draws the page and the menus again. */
    refresh: () => listeners.forEach((listener) => listener()),
    onPreferences: (listener) => listeners.push(listener),

    param: (name) => new URLSearchParams(location.search).get(name) || "",
    go(page, params) {
      location.href = Pitaya.url(page, params);
    },
    url(page, params) {
      const query = params ? `?${new URLSearchParams(params)}` : "";
      return `${page}${query}`;
    },

    canSpeak: "speechSynthesis" in window,
    isSpeaking: (text) => Boolean(narration) && (text === undefined || narration.text === text),
    speak(text) {
      if (!Pitaya.canSpeak) return;
      Pitaya.voice.stop(); // The microphone must not hear the narration.
      speechSynthesis.cancel();
      const current = (narration = { text });
      const finished = () => {
        if (narration !== current) return;
        narration = null;
        Pitaya.refresh();
      };
      // One sentence at a time: some browsers cut long texts in the middle.
      const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
      sentences.forEach((sentence, index) => {
        const utterance = new SpeechSynthesisUtterance(sentence);
        utterance.lang = Pitaya.locale();
        utterance.rate = prefs.narrationRate;
        if (index === sentences.length - 1) utterance.onend = finished;
        utterance.onerror = finished;
        speechSynthesis.speak(utterance);
      });
      Pitaya.refresh();
    },
    stopSpeaking() {
      if (!Pitaya.canSpeak) return;
      speechSynthesis.cancel();
      if (!narration) return;
      narration = null;
      Pitaya.refresh();
    },
  });

  // Microphone, only after the person agrees on this page. `allowed` is never saved: each page asks.
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let listening = null;
  const voice = (Pitaya.voice = {
    supported: Boolean(Recognition),
    allowed: false,
    /** Listens to one sentence. onStop gets "heard", "silent", "stopped", "blocked" or "failed". */
    listen({ onText, onStop }) {
      if (!voice.supported || !voice.allowed) return;
      voice.stop();
      Pitaya.stopSpeaking();
      const recognition = new Recognition();
      let reason = "silent";
      const finish = () => {
        if (listening !== session) return;
        listening = null;
        clearTimeout(limit);
        onStop(reason);
      };
      const session = (listening = {
        stop() {
          reason = "stopped";
          recognition.abort(); // Throws away what was being said.
          finish();
        },
      });
      const limit = setTimeout(() => session.stop(), 20000);
      recognition.lang = Pitaya.locale();
      recognition.interimResults = false;
      recognition.continuous = false;
      recognition.onresult = (event) => {
        if (listening !== session) return;
        reason = "heard";
        onText(event.results[0][0].transcript);
      };
      recognition.onerror = ({ error }) => {
        if (["not-allowed", "service-not-allowed", "audio-capture"].includes(error)) {
          reason = "blocked";
          voice.allowed = false;
        } else if (error !== "no-speech") reason = "failed";
        finish();
      };
      recognition.onend = finish;
      try {
        recognition.start();
      } catch {
        reason = "failed";
        setTimeout(finish);
      }
    },
    stop() {
      if (listening) listening.stop();
    },
  });
  // Leaving the page turns off the microphone and the narration.
  window.addEventListener("pagehide", () => {
    voice.stop();
    Pitaya.stopSpeaking();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) voice.stop();
  });

  // Names every page can use in its HTML without declaring them in its own script.
  Pitaya.globals = {
    get otherLanguage() {
      return prefs.language === "pt" ? "EN" : "PT";
    },
    toggleLanguage: () =>
      Pitaya.setPreferences({ language: prefs.language === "pt" ? "en" : "pt" }),
    get fontScale() { return prefs.fontScale; },
    setFontScale: event => Pitaya.setPreferences({ fontScale: Number(event.target.value) }),
    readPage(event) {
      if (Pitaya.isSpeaking()) return Pitaya.stopSpeaking(); // A second press stops it.
      const header = event.currentTarget.closest("header");
      const title = header.querySelector("h1").textContent;
      const description = header.querySelector("[data-description]");
      Pitaya.speak(`${title}. ${description ? description.textContent : ""}`);
    },
  };

  applyPreferences();
})();
