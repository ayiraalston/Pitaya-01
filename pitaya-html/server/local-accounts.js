// Accounts with email and password, used only while Supabase is not configured.
// Passwords are never saved: only a scrypt hash with its own random salt. The same goes for session tokens.
"use strict";
const crypto = require("node:crypto");
const { promisify } = require("node:util");
const check = require("./check.js");
const { openDatabase } = require("./local-database.js");

const scrypt = promisify(crypto.scrypt);
const DAY = 24 * 60 * 60 * 1000;
const SESSION = 30 * DAY;
const MAX_FAILURES = 10;
const PAUSE = 15 * 60 * 1000;

const problem = (status, message) => Object.assign(new Error(message), { status });
const fingerprint = (token) => crypto.createHash("sha256").update(token).digest("hex");
const publicUser = ({ id, email }) => ({ id, email });

function email(value) {
  const clean = check.text(value, "email", { min: 3, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(clean)) throw check.invalid("email");
  return clean;
}
function password(value) {
  if (typeof value !== "string" || value.length < 6 || value.length > 200)
    throw check.invalid("password");
  return value; // Not trimmed: spaces are part of a password.
}
async function hash(text, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: (await scrypt(text.normalize("NFC"), salt, 64)).toString("hex") };
}

function openAccounts(file) {
  const database = openDatabase(file);
  const { data, save } = database;
  const failures = new Map(); // email → { count, until }

  function startSession(user) {
    const token = crypto.randomBytes(32).toString("base64url");
    data.sessions = data.sessions.filter((item) => item.expires > Date.now());
    data.sessions.push({ token: fingerprint(token), userId: user.id, expires: Date.now() + SESSION });
    save();
    return { token, user: publicUser(user) };
  }
  function findUser(token) {
    const wanted = token && fingerprint(token);
    const session = data.sessions.find((item) => item.token === wanted && item.expires > Date.now());
    return session && data.users.find((user) => user.id === session.userId);
  }

  return {
    functions: {
      async accountSignUp(input) {
        const address = email(input.email);
        const secret = await hash(password(input.password));
        // Checked after the slow hash, so two requests at once cannot both create it.
        if (data.users.some((user) => user.email === address))
          throw problem(409, "Já existe uma conta com este e-mail.");
        const user = { id: crypto.randomUUID(), email: address, ...secret };
        data.users.push(user);
        return startSession(user);
      },
      async accountSignIn(input) {
        const address = email(input.email);
        const failed = failures.get(address);
        if (failed && failed.until < Date.now()) failures.delete(address);
        else if (failed && failed.count >= MAX_FAILURES)
          throw problem(429, "Muitas tentativas. Espere 15 minutos.");
        // Counted before the slow check, so many requests at once cannot pass the limit.
        failures.set(address, {
          count: (failures.get(address)?.count || 0) + 1,
          until: Date.now() + PAUSE,
        });
        const user = data.users.find((item) => item.email === address);
        // Unknown emails take the same time and get the same answer as a wrong password.
        const tried = await hash(password(input.password), user?.salt);
        const same =
          user && crypto.timingSafeEqual(Buffer.from(tried.hash, "hex"), Buffer.from(user.hash, "hex"));
        if (!same) throw problem(401, "E-mail ou senha incorretos.");
        failures.delete(address);
        return startSession(user);
      },
      async accountUser(input, token) {
        const user = findUser(token);
        return { user: user ? publicUser(user) : null };
      },
      async accountSignOut(input, token) {
        const wanted = fingerprint(token);
        data.sessions = data.sessions.filter((item) => item.token !== wanted);
        save();
        return { success: true };
      },
    },
    learner(token) {
      const user = findUser(token);
      if (!user) throw problem(401, "Entre na sua conta para continuar.");
      return { supabase: database.connect(user.id), userId: user.id };
    },
    admin: () => ({
      ...database.connect(),
      auth: {
        admin: {
          /** Removes the account and everything saved by that person. */
          async deleteUser(userId) {
            data.users = data.users.filter((user) => user.id !== userId);
            data.sessions = data.sessions.filter((item) => item.userId !== userId);
            for (const table in data.tables)
              data.tables[table] = data.tables[table].filter((row) => row.user_id !== userId);
            save();
            return { error: null };
          },
        },
      },
    }),
  };
}

module.exports = { openAccounts };
