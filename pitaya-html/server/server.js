// Serves the pages and answers POST /api/<function>. Start with: node server/server.js
"use strict";
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { publicFunctions, accountFunctions } = require("./api.js");
const database = require("./database.js");

const SITE = path.join(__dirname, "..");
const PUBLIC = /^(?:(?:demo\/)?[\w-]+\.html|(?:css|js|img)\/[\w./-]+)$/;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
};

// Addresses of the previous app, still present in old emails and printed QR codes.
const OLD_PAGES = [
  [/^\/verificar\/(.+)$/, "/verificar.html?codigo=$1"],
  [/^\/aprender\/(.+)$/, "/licao.html?id=$1"],
  [/^\/avaliacao\/(.+)$/, "/avaliacao.html?competencia=$1"],
  [/^\/credencial\/(.+)$/, "/credencial.html?id=$1"],
  [/^\/oportunidades\/(.+)$/, "/vaga.html?id=$1"],
  [/^\/auth\/callback$/, "/confirmar-conta.html"],
  [/^\/reset-password$/, "/redefinir-senha.html"],
  [/^\/demo$/, "/demo/"],
  [/^\/([a-z-]+)$/, "/$1.html"],
];

function sendJson(response, status, body) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 100_000) throw Object.assign(new Error("Request too large"), { status: 413 });
  }
  try {
    return JSON.parse(body || "{}") || {};
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}

async function answerApi(request, response, name) {
  try {
    if (request.method !== "POST") return sendJson(response, 405, { error: "Use POST" });
    const input = await readBody(request);
    const { admin } = database;
    if (Object.hasOwn(publicFunctions, name))
      return sendJson(response, 200, await publicFunctions[name](input, { admin }));
    const token = (request.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const local = database.local();
    if (local && Object.hasOwn(local.functions, name))
      return sendJson(response, 200, await local.functions[name](input, token));
    if (!Object.hasOwn(accountFunctions, name))
      return sendJson(response, 404, { error: "Unknown function" });
    const learner = await database.learner(token);
    sendJson(response, 200, await accountFunctions[name](input, { ...learner, admin }));
  } catch (error) {
    // Only messages written for the learner (with a status) leave the server.
    if (!error.status) console.error(`${name} failed:`, error);
    const message = error.status ? error.message : "Não foi possível concluir. Tente novamente.";
    sendJson(response, error.status || 500, { error: message });
  }
}

async function answerPage(response, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = "/?"; // Not a valid address: answered with the 404 page below.
  }
  const file = (pathname.endsWith("/") ? `${pathname}index.html` : pathname).slice(1);
  if (PUBLIC.test(file) && !file.includes("..")) {
    try {
      const content = await fs.readFile(path.join(SITE, file));
      const type = TYPES[path.extname(file)] || "application/octet-stream";
      response.writeHead(200, { "content-type": type, "cache-control": "no-cache" });
      return response.end(content);
    } catch (error) {
      if (!["ENOENT", "EISDIR"].includes(error.code)) throw error;
    }
  }
  const old = OLD_PAGES.find(([pattern]) => pattern.test(url.pathname));
  if (old) {
    const target = new URL(url.pathname.replace(...old), url);
    url.searchParams.forEach((value, key) => target.searchParams.set(key, value));
    const exists = await fs.stat(path.join(SITE, target.pathname)).catch(() => null);
    if (exists) {
      response.writeHead(302, { location: target.pathname + target.search });
      return response.end();
    }
  }
  response.writeHead(404, { "content-type": TYPES[".html"] });
  const page = await fs.readFile(path.join(SITE, "404.html"), "utf8");
  // The address may be inside folders that do not exist, so resolve files from the root.
  response.end(page.replace("<head>", '<head><base href="/">'));
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");
    if (url.pathname.startsWith("/api/"))
      await answerApi(request, response, url.pathname.slice("/api/".length));
    else await answerPage(response, url);
  } catch (error) {
    console.error(error);
    if (!response.headersSent) response.writeHead(500);
    response.end();
  }
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  server.listen(port, () => console.log(`Pitaya: http://localhost:${port}`));
}

module.exports = { server };
