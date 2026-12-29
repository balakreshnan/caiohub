// Loopback review. The built preview serves static pages only, without secrets.
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const preview = process.argv.includes("--preview");
const port = preview ? 4186 : 4191;
const host = preview ? "127.0.0.1:4186" : "localhost:4191";
if (!preview && fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
process.env.CAIO_SITE_URL = "http://localhost:4191";
const api = new Map(preview ? [] : [["/api/network",require("../api/network")],["/api/auth",require("../api/auth")]]);
const root = path.join(__dirname,"..",preview ? "dist" : "public");
const types = {".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript; charset=utf-8",
  ".webp":"image/webp",".svg":"image/svg+xml",".woff2":"font/woff2",
  ".txt":"text/plain; charset=utf-8",".xml":"application/xml; charset=utf-8"};
const files = new Map([["/","index.html"]]);
for (const file of fs.readdirSync(root,{recursive:true})) {
  if (types[path.extname(file)]) files.set("/" + file.replaceAll("\\","/"),file);
  if (preview && file.endsWith(".html")) files.set("/" + file.slice(0,-5).replaceAll("\\","/"),file);
}
const server = http.createServer(async (req,res) => {
  res.setHeader("Cache-Control","private, no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  const route = req.url.split("?")[0];
  if (req.headers.host !== host) return res.writeHead(403).end();
  const file = files.get(route);
  if (file && ["GET","HEAD"].includes(req.method)) {
    res.setHeader("Content-Type",types[path.extname(file)]);
    return fs.createReadStream(path.join(root,file)).on("error",()=>res.destroy()).pipe(res);
  }
  if (!api.has(route)) return res.writeHead(404).end();
  res.status = code => {res.statusCode = code; return res;};
  res.json = data => {
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.end(JSON.stringify(data));
  };
  try {
    if (req.method === "POST") {
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) return res.writeHead(413).end();
      }
      req.body = JSON.parse(body);
    }
    await api.get(route)(req,res);
  } catch {
    if (!res.headersSent) res.status(400).json({error:"Request could not be processed."});
  }
});
server.listen(port,"127.0.0.1",()=>console.log("CAIO Hub at http://" + host + (preview ? "/" : "/#network")));
