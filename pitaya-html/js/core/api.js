// Local browser-only authentication (localStorage, zero Supabase/backend auth) + Pitaya server API helper.
(function () {
  "use strict";
  const P = window.Pitaya;
  const config = window.PITAYA_CONFIG;
  const SESSION_KEY = "pitaya:session";
  const DEMO_KEY = "kare-demo-state";

  function offline(message) {
    return Object.assign(new Error(message), { code: "offline" });
  }

  function readSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed.name === "string" && parsed.name.trim() ? parsed : null;
    } catch {
      return null;
    }
  }

  function loginPagePath() {
    return location.pathname.includes("/demo/") ? "../entrar.html" : "entrar.html";
  }

  /** Calls a function of server/api.js, for example Pitaya.api("generateDemoResume", data, { anonymous: true }). */
  P.api = async function (name, data = {}) {
    const headers = { "content-type": "application/json" };
    let response;
    try {
      response = await fetch(`${config.apiUrl}/${name}`, {
        method: "POST",
        headers,
        body: JSON.stringify(data),
      });
    } catch {
      throw offline("The Pitaya server did not answer");
    }
    const type = response.headers.get("content-type") || "";
    if (!type.includes("application/json")) throw offline("The Pitaya server is not running here");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Request failed");
    return result;
  };

  P.auth = {
    getSession: readSession,

    /** Persists a local-only session in localStorage (no external server receives personal data). */
    signInLocal(name, { phoneVerified = false } = {}) {
      const cleanName = String(name || "").trim();
      if (cleanName.length < 2) {
        throw new Error(
          P.t("Informe seu nome com pelo menos 2 letras.", "Please enter your name (at least 2 letters)."),
        );
      }
      // Phone number is intentionally NOT stored after verification (LGPD data minimization).
      const session = {
        name: cleanName,
        phoneVerified: Boolean(phoneVerified),
        consentAt: new Date().toISOString(),
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      if (!localStorage.getItem(DEMO_KEY)) {
        localStorage.setItem(
          DEMO_KEY,
          JSON.stringify({
            profileId: "finance",
            completed: [
              "lesson-eml-forward",
              "lesson-xls-sum",
              "lesson-xls-filter",
              "lesson-wpp-replies",
            ],
          }),
        );
      }
      return session;
    },

    async requireUser() {
      const session = readSession();
      if (session) return session;
      location.replace(loginPagePath());
      return null;
    },

    /** Clears all local session and progress data from the browser and returns to the entry screen. */
    async signOut() {
      try {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(DEMO_KEY);
        sessionStorage.clear();
      } catch {
        /* no-op */
      }
      location.replace(loginPagePath());
    },

    pageUrl: (page) => new URL(page, location.href).href,

    async enter() {
      P.go("demo/inicio.html");
    },
  };
})();
