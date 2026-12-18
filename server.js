const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const postsHandler = require("./api/posts");
const redirectHandler = require("./api/p");
const captionHandler = require("./api/caption");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function enhanceRes(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (obj) => {
    if (!res.getHeader("Content-Type")) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    res.end(JSON.stringify(obj));
  };
  res.send = (body) => {
    res.end(body);
  };
  return res;
}

const server = http.createServer(async (req, res) => {
  enhanceRes(res);
  const parsed = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = parsed.pathname;
  req.query = Object.fromEntries(parsed.searchParams.entries());

  if (pathname === "/api/posts") {
    return postsHandler(req, res);
  }
  if (pathname === "/api/caption") {
    return captionHandler(req, res);
  }
  if (pathname === "/api/p") {
    return redirectHandler(req, res);
  }
  if (pathname.startsWith("/p/")) {
    req.query.id = decodeURIComponent(pathname.slice(3));
    return redirectHandler(req, res);
  }

  // Serve static files from /public
  let filePath = path.join(PUBLIC_DIR, pathname === "/" ? "index.html" : pathname);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.statusCode = 403;
    return res.end("Forbidden");
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.statusCode = 404;
    return res.end("Not found");
  }

  const ext = path.extname(filePath).toLowerCase();
  res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Slink FB Studio đang chạy tại: http://localhost:${PORT}`);
});
