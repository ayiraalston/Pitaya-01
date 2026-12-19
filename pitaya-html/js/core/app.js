// Shared by every page: language, accessibility preferences, narration and links.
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
      listeners.forEach((listener) => listener());
    },
    onPreferences: (listener) => listeners.push(listener),

    param: (name) => new URLSearchParams(location.search).get(name) || "",
    go(page, params) {
      location.href = Pitaya.url(page, params);
    },
    url(page, params) {
      const query = params ? `?${new URLSearchParams(params)}` : "";
      return `${page}${query}`;
    },

    speak(text) {
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = Pitaya.locale();
      utterance.rate = prefs.narrationRate;
      speechSynthesis.speak(utterance);
    },
    stopSpeaking() {
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    },
  });

  // Names every page can use in its HTML without declaring them in its own script.
  Pitaya.globals = {
    get otherLanguage() {
      return prefs.language === "pt" ? "EN" : "PT";
    },
    toggleLanguage: () =>
      Pitaya.setPreferences({ language: prefs.language === "pt" ? "en" : "pt" }),
    increaseText: () =>
      Pitaya.setPreferences({ fontScale: prefs.fontScale >= 1.25 ? 1 : prefs.fontScale + 0.125 }),
    readPage(event) {
      const header = event.currentTarget.closest("header");
      const title = header.querySelector("h1").textContent;
      const description = header.querySelector("[data-description]");
      Pitaya.speak(`${title}. ${description ? description.textContent : ""}`);
    },
  };

  applyPreferences();
})();
