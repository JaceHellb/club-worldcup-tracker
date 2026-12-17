// Local admin server. No dependencies. Run: node server.js
// Binds to 127.0.0.1 only, so nobody else on your network can edit.
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = __dirname;
const SITE = path.join(ROOT, "site"), ADMIN = path.join(ROOT, "admin");
const PRIV = path.join(ROOT, "private"), BACKUPS = path.join(ROOT, "backups");
const DATA = path.join(SITE, "data.json"), LOG = path.join(PRIV, "log.json");
const PORT = process.env.PORT || 3000;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8" };

[PRIV, BACKUPS].forEach(d => fs.mkdirSync(d, { recursive: true }));

function safeWrite(file, text) {
  if (fs.existsSync(file)) {
    fs.copyFileSync(file, file + ".bak");                       // previous version
    if (file === DATA) {                                          // one dated backup per day
      const day = new Date().toISOString().slice(0, 10);
      const b = path.join(BACKUPS, `data-${day}.json`);
      if (!fs.existsSync(b)) fs.copyFileSync(file, b);
    }
  }
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);                                       // atomic replace
}
function body(req) {
  return new Promise((res, rej) => {
    let s = ""; req.on("data", c => { s += c; if (s.length > 5e6) req.destroy(); });
    req.on("end", () => res(s)); req.on("error", rej);
  });
}
function send(res, code, text, type = "application/json; charset=utf-8") {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" }); res.end(text);
}
function serveFile(res, file) {
  fs.readFile(file, (e, buf) => e ? send(res, 404, "Not found", "text/plain")
    : send(res, 200, buf, MIME[path.extname(file)] || "application/octet-stream"));
}
function api(req, res, file, fallback, check) {
  if (req.method === "GET")
    return fs.existsSync(file) ? serveFile(res, file) : send(res, 200, fallback);
  if (req.method === "POST")
    return body(req).then(t => {
      let j; try { j = JSON.parse(t); } catch { return send(res, 400, '{"error":"bad json"}'); }
      if (!check(j)) return send(res, 400, '{"error":"bad shape"}');
      safeWrite(file, JSON.stringify(j, null, 2)); send(res, 200, '{"ok":true}');
    }).catch(() => send(res, 500, '{"error":"write failed"}'));
  send(res, 405, "{}");
}

http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/api/data") return api(req, res, DATA, '{"clubs":{},"champions":{},"host":""}', j => j && (Array.isArray(j.cycles) || typeof j.clubs === "object"));
  if (p === "/api/log") return api(req, res, LOG, "[]", j => Array.isArray(j));
  if (p === "/admin" || p === "/admin/") return serveFile(res, path.join(ADMIN, "admin.html"));
  const f = path.join(SITE, p === "/" ? "index.html" : p);
  if (!f.startsWith(SITE)) return send(res, 403, "Forbidden", "text/plain");   // block path traversal
  serveFile(res, f);
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Public view : http://localhost:${PORT}/`);
  console.log(`Admin editor: http://localhost:${PORT}/admin   (local only)`);
});