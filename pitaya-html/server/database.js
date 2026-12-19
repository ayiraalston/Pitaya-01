// Supabase connections. The library is loaded only when an account function needs it.
"use strict";

function connect(key, token) {
  const { SUPABASE_URL } = process.env;
  if (!SUPABASE_URL || !key)
    throw Object.assign(new Error("Supabase is not configured in server/.env"), { status: 503 });
  const { createClient } = require("@supabase/supabase-js");
  return createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch(input, init = {}) {
        const headers = new Headers(init.headers);
        // New Supabase keys (sb_...) are not tokens and cannot be sent as Bearer.
        if (key.startsWith("sb_") && headers.get("authorization") === `Bearer ${key}`)
          headers.delete("authorization");
        if (token) headers.set("authorization", `Bearer ${token}`);
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

const admin = () => connect(process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Confirms the access token with Supabase and returns the learner's own connection. */
async function learner(token) {
  const supabase = connect(process.env.SUPABASE_PUBLISHABLE_KEY, token);
  const { data, error } = token ? await supabase.auth.getUser(token) : { error: true };
  if (error || !data.user)
    throw Object.assign(new Error("Entre na sua conta para continuar."), { status: 401 });
  return { supabase, userId: data.user.id };
}

module.exports = { admin, learner };
