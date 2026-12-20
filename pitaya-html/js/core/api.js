// Account pages only: sign-in and calls to the Pitaya server.
// Accounts are in Supabase when js/config.js has its address, or in the Pitaya server itself.
(function () {
  "use strict";
  const P = window.Pitaya;
  const config = window.PITAYA_CONFIG;

  function offline(message) {
    return Object.assign(new Error(message), { code: "offline" });
  }

  // The Supabase Auth calls used by the pages, answered by server/local-accounts.js.
  const SESSION = "pitaya-session";
  const attempt = async (action) => {
    try {
      return { data: await action(), error: null };
    } catch (error) {
      const texts = {
        offline: P.t(
          "O servidor do Pitaya está desligado. As contas só funcionam com ele ligado.",
          "The Pitaya server is off. Accounts only work while it is running.",
        ),
        401: P.t("E-mail ou senha incorretos.", "Incorrect email or password."),
        409: P.t(
          "Já existe uma conta com este e-mail. Use “Entrar”.",
          "An account with this email already exists. Use “Sign in”.",
        ),
        429: P.t(
          "Muitas tentativas. Espere 15 minutos e tente de novo.",
          "Too many attempts. Wait 15 minutes and try again.",
        ),
      };
      const text = texts[error.code || error.status];
      const other = P.t(
        "Confira o e-mail e a senha (6 caracteres ou mais).",
        "Check the email and the password (6 characters or more).",
      );
      return { data: {}, error: new Error(text || other) };
    }
  };
  const unavailable = async () => ({
    data: {},
    error: new Error(
      P.t(
        "Isto ainda não está disponível. Use seu e-mail e sua senha.",
        "This is not available yet. Please use your email and password.",
      ),
    ),
  });
  const start = (name) => ({ email, password }) =>
    attempt(async () => {
      const { token: access_token, user } = await P.api(name, { email, password }, { anonymous: true });
      localStorage.setItem(SESSION, access_token);
      return { user, session: { access_token } };
    });
  const localAuth = {
    signUp: start("accountSignUp"),
    signInWithPassword: start("accountSignIn"),
    async getSession() {
      const access_token = localStorage.getItem(SESSION);
      return { data: { session: access_token ? { access_token } : null }, error: null };
    },
    async getUser() {
      const signedOut = { data: { user: null }, error: new Error("Signed out") };
      if (!localStorage.getItem(SESSION)) return signedOut;
      const { user } = await P.api("accountUser");
      if (user) return { data: { user }, error: null };
      localStorage.removeItem(SESSION); // Expired, or the account was deleted.
      return signedOut;
    },
    async signOut() {
      try {
        if (localStorage.getItem(SESSION)) await P.api("accountSignOut");
      } catch (error) {
        console.warn(error); // This browser still forgets the session.
      }
      localStorage.removeItem(SESSION);
      return { error: null };
    },
    // These need an email service, or Google.
    resetPasswordForEmail: unavailable,
    updateUser: unavailable,
    signInWithOtp: unavailable,
    signInWithOAuth: unavailable,
    signInAnonymously: unavailable,
  };

  let client;
  function supabase() {
    if (client) return client;
    if (!config.supabaseUrl) return (client = { auth: localAuth });
    if (!config.supabaseKey) throw offline("Fill in supabaseKey in js/config.js");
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
    if (!response.ok) throw Object.assign(new Error(result.error || "Request failed"), { status: response.status });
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
      if (!config.supabaseUrl) throw (await unavailable()).error;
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
    /** Skips the sign-in pages for someone already signed in. Returns true when it did. */
    async resume() {
      try {
        const { data } = await supabase().auth.getUser();
        if (!data.user) return false;
        await P.auth.enter();
        return true;
      } catch {
        return false; // The page still opens and shows the problem when the form is sent.
      }
    },
    /** After signing in: continue learning, or start with the questionnaire. */
    async enter() {
      const { profile } = await P.api("getBootstrap");
      P.go(profile && profile.onboardingStep === "learning" ? "inicio.html" : "questionario.html");
    },
  };
})();
