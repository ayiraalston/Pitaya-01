// Account pages only: sign-in (Supabase Auth) and calls to the Pitaya server.
(function () {
  "use strict";
  const P = window.Pitaya;
  const config = window.PITAYA_CONFIG;

  function offline(message) {
    return Object.assign(new Error(message), { code: "offline" });
  }

  let client;
  function supabase() {
    if (client) return client;
    if (!config.supabaseUrl || !config.supabaseKey)
      throw offline("Fill in supabaseUrl and supabaseKey in js/config.js");
    if (!window.supabase) throw offline("The Supabase library did not load");
    client = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
    return client;
  }

  async function token() {
    const { data } = await supabase().auth.getSession();
    return data.session ? data.session.access_token : "";
  }

  /** Calls a function of server/api.js, for example Pitaya.api("saveJob", { jobId }). */
  P.api = async function (name, data = {}, { anonymous = false } = {}) {
    const headers = { "content-type": "application/json" };
    if (!anonymous) headers.authorization = `Bearer ${await token()}`;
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
    get client() {
      return supabase().auth;
    },
    async requireUser() {
      const { data } = await supabase().auth.getUser();
      if (data.user) return data.user;
      location.replace("entrar.html");
      return null;
    },
    async signOut() {
      await supabase().auth.signOut();
      location.replace("entrar.html");
    },
    /** Google and Lovable sign-in go through Lovable's broker, as in the original app. */
    async social(provider) {
      const { createLovableAuth } = await import(
        "https://esm.sh/@lovable.dev/cloud-auth-js@1.3.0"
      );
      const result = await createLovableAuth().signInWithOAuth(provider, {
        redirect_uri: P.auth.pageUrl("confirmar-conta.html"),
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      const { error } = await supabase().auth.setSession(result.tokens);
      if (error) throw error;
      P.go("confirmar-conta.html");
    },
    pageUrl: (page) => new URL(page, location.href).href,
    /** After signing in: continue learning, or start with the questionnaire. */
    async enter() {
      const { profile } = await P.api("getBootstrap");
      P.go(profile && profile.onboardingStep === "learning" ? "inicio.html" : "questionario.html");
    },
  };
})();
