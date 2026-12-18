const { DEFAULT_TARGET, getPost } = require("../lib/store");

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function guessImageType(url = "") {
  const lower = url.toLowerCase();
  if (lower.includes(".png")) return "image/png";
  if (lower.includes(".webp")) return "image/webp";
  if (lower.includes(".gif")) return "image/gif";
  return "image/jpeg";
}

function isSocialCrawler(ua = "") {
  return /facebookexternalhit|facebot|twitterbot|telegrambot|whatsapp|linkedinbot|pinterest|zalo|discordbot|slackbot/i.test(
    ua
  );
}

module.exports = async (req, res) => {
  const id = req.query && req.query.id ? String(req.query.id) : "";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000";
  const proto =
    req.headers["x-forwarded-proto"] ||
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const baseUrl = `${proto}://${host}`;
  const ua = req.headers["user-agent"] || "";
  const isBot = isSocialCrawler(ua);

  let post = null;
  if (id && id !== "go") {
    try {
      post = await getPost(id);
    } catch {}
  }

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
  const imgType = guessImageType(image);

  const imgWidth = (post && post.width) || 1200;
  const imgHeight = (post && post.height) || 1200;

  const imageMeta = image
    ? `
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(image)}" />
  <meta property="og:image:type" content="${imgType}" />
  <meta property="og:image:width" content="${imgWidth}" />
  <meta property="og:image:height" content="${imgHeight}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />`
    : "";

  const redirectScript = isBot
    ? ""
    : `<script>window.location.replace(${JSON.stringify(target)});</script>`;

  const hideTitle = Boolean(post && post.hideTitle);
  const ogTitleTag = hideTitle
    ? `<meta property="og:title" content="&#8203;" />`
    : `<meta property="og:title" content="${escapeHtml(title)}" />`;
  const ogDescTag = hideTitle
    ? ""
    : `\n  <meta property="og:description" content="${escapeHtml(description)}" />`;
  const pageTitleTag = hideTitle ? "&#8203;" : escapeHtml(title);

  const html = `<!DOCTYPE html>
<html lang="en" prefix="og: https://ogp.me/ns#">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitleTag}</title>
  ${ogTitleTag}${ogDescTag}
  <meta property="og:url" content="${escapeHtml(pageUrl)}" />
  <meta property="og:type" content="website" />${imageMeta}
  <meta name="twitter:card" content="summary_large_image" />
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
    img { max-width: 100%; max-height: 360px; border-radius: 12px; margin-bottom: 16px; }
    a { color: #2563eb; text-decoration: underline; font-weight: 600; }
  </style>
</head>
<body>
  ${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(title)}" />` : ""}
  <p>Redirecting...<br /><a href="${escapeHtml(target)}" rel="noopener noreferrer">Click here if not redirected</a></p>
  ${redirectScript}
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
  res.status(200).send(html);
};
