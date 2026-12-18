const { DEFAULT_TARGET, getPost } = require("../lib/store");

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

module.exports = async (req, res) => {
  const id = req.query && req.query.id ? String(req.query.id) : "";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000";
  const proto =
    req.headers["x-forwarded-proto"] ||
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const baseUrl = `${proto}://${host}`;

  let post = null;
  if (id && id !== "go") {
    try {
      post = await getPost(id);
    } catch {}
  }

  // Hỗ trợ cả chế độ link không cần lưu DB: /p/go?t=Title&i=ImageURL&u=TargetURL
  const title =
    (post && post.title) ||
    (req.query && req.query.t) ||
    "Full Details & Link Right Here";
  const description =
    (post && post.description) ||
    (req.query && req.query.d) ||
    "Tap to view full details and link.";
  const target =
    (post && post.target) ||
    (req.query && req.query.u && /^https?:\/\//i.test(req.query.u) ? req.query.u : "") ||
    DEFAULT_TARGET;

  let image = (post && post.image) || (req.query && req.query.i) || "";
  if (image && image.startsWith("/")) {
    image = `${baseUrl}${image}`;
  }

  const pageUrl = id ? `${baseUrl}/p/${encodeURIComponent(id)}` : baseUrl;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(pageUrl)}" />
  <meta property="og:type" content="website" />
  ${image ? `<meta property="og:image" content="${escapeHtml(image)}" />` : ""}
  <meta name="twitter:card" content="summary_large_image" />
  <noscript>
    <meta http-equiv="refresh" content="0;url=${escapeHtml(target)}" />
  </noscript>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: #ffffff;
      color: #111827;
      text-align: center;
      padding: 20px;
    }
    a { color: #2563eb; text-decoration: underline; font-weight: 600; }
  </style>
</head>
<body>
  <p>Redirecting...<br /><a href="${escapeHtml(target)}" rel="noopener noreferrer">Click here if not redirected</a></p>
  <script>
    window.location.replace(${JSON.stringify(target)});
  </script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
  res.status(200).send(html);
};
