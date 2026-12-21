const { getPost, listPosts } = require("../lib/store");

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

function formatDate(ts) {
  try {
    return new Date(ts || Date.now()).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

function renderParagraphs(text = "") {
  return String(text || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br />")}</p>`)
    .join("\n");
}

module.exports = async (req, res) => {
  const id = req.query && req.query.id ? String(req.query.id) : "";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000";
  const proto =
    req.headers["x-forwarded-proto"] ||
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const baseUrl = `${proto}://${host}`;

  let post = null;
  let related = [];
  try {
    if (id && id !== "go") {
      post = await getPost(id);
    }
    const all = await listPosts();
    related = all.filter((p) => p && p.id !== id).slice(0, 4);
  } catch {}

  if (!post) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(404).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Article Not Found — Style Journal</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; background:#fafafa; color:#111827; text-align:center; padding:24px; }
    a { display:inline-block; margin-top:16px; padding:10px 20px; background:#111827; color:#fff; text-decoration:none; border-radius:999px; font-weight:600; }
  </style>
</head>
<body>
  <div>
    <h1>Article Not Found</h1>
    <p>The lookbook article you are looking for may have been moved or removed.</p>
    <a href="/">← Back to Style Journal</a>
  </div>
</body>
</html>`);
  }

  const title = post.title || "Style & Lookbook Spotlight";
  const description =
    post.description ||
    post.caption ||
    "Explore the full lookbook gallery and editorial style notes.";
  const category = post.category || "Style & Lookbook";
  const target = post.target && /^https?:\/\//i.test(post.target) ? post.target : "";
  const ctaLabel = post.ctaLabel || "Explore More Details & Partner Link →";

  let coverImage = post.image || "";
  if (coverImage && coverImage.startsWith("/")) {
    coverImage = `${baseUrl}${coverImage}`;
  }

  const gallery = (Array.isArray(post.gallery) && post.gallery.length ? post.gallery : [post.image])
    .filter(Boolean)
    .map((u) => (u.startsWith("/") ? `${baseUrl}${u}` : u));

  const pageUrl = `${baseUrl}/p/${encodeURIComponent(post.id)}`;
  const imgType = guessImageType(coverImage);
  const imgWidth = post.width || 1200;
  const imgHeight = post.height || 630;

  const defaultBody =
    post.articleBody ||
    [
      post.caption || `Take a closer look at "${title}" — curated for our daily fashion and celebrity style lookbook.`,
      "From silhouette details to color balance and styling inspiration, this gallery highlights the standout angles that make this look timeless and effortless to wear.",
    ].join("\n\n");

  const midCtaHtml = target
    ? `
      <div class="mid-cta">
        <div class="mid-cta-text">
          <span class="mid-badge">Editor's Pick • Partner</span>
          <strong>Love this style? Explore full details &amp; matching looks.</strong>
        </div>
        <a class="mid-btn" href="${escapeHtml(target)}" target="_blank" rel="noopener noreferrer sponsored">
          ${escapeHtml(ctaLabel)}
        </a>
      </div>`
    : "";

  const galleryHtml = gallery
    .map(
      (imgUrl, idx) => `
      <figure class="gallery-item">
        <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(title)} — Look ${idx + 1}" loading="${idx === 0 ? "eager" : "lazy"}" />
        <figcaption>Look #${idx + 1} — ${escapeHtml(title)}</figcaption>
      </figure>${idx === 0 && gallery.length > 1 ? midCtaHtml : ""}`
    )
    .join("\n");

  const ctaHtml = target
    ? `
      <div class="partner-box">
        <div class="partner-tag">✨ Editor's Pick • Sponsored Partner</div>
        <h3 class="partner-heading">Want the Full Details Behind This Look?</h3>
        <p class="partner-note">Discover curated matching pieces, extended gallery highlights, and today's featured partner offers.</p>
        <a class="cta-btn" href="${escapeHtml(target)}" target="_blank" rel="noopener noreferrer sponsored">
          ${escapeHtml(ctaLabel)}
        </a>
        <div class="disclosure">Opens in a new tab • Sponsored partner link</div>
      </div>`
    : "";

  const stickyBarHtml = target
    ? `
      <div class="sticky-cta" id="stickyCta">
        <div class="sticky-cta-inner">
          <div class="sticky-info">
            <span class="sticky-sub">Editor's Pick • Partner</span>
            <div class="sticky-title">${escapeHtml(title)}</div>
          </div>
          <a class="sticky-btn" href="${escapeHtml(target)}" target="_blank" rel="noopener noreferrer sponsored">Open →</a>
          <button type="button" class="sticky-close" onclick="document.getElementById('stickyCta').remove()" aria-label="Close">✕</button>
        </div>
      </div>`
    : "";

  const relatedHtml = related.length
    ? `
      <section class="related">
        <h2>More from Style Journal</h2>
        <div class="related-grid">
          ${related
            .map(
              (r) => `
            <a class="rel-card" href="/p/${encodeURIComponent(r.id)}">
              <img src="${escapeHtml(r.image || "")}" alt="${escapeHtml(r.title)}" loading="lazy" />
              <div class="rel-body">
                <span class="rel-cat">${escapeHtml(r.category || "Style")}</span>
                <h3>${escapeHtml(r.title)}</h3>
              </div>
            </a>`
            )
            .join("")}
        </div>
      </section>`
    : "";

  const tagsHtml = post.hashtags
    ? `<div class="tags">${post.hashtags
        .split(/\s+/)
        .filter(Boolean)
        .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
        .join("")}</div>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en" prefix="og: https://ogp.me/ns#">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — Style Journal</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(pageUrl)}" />
  <meta property="og:type" content="article" />
  ${
    coverImage
      ? `<meta property="og:image" content="${escapeHtml(coverImage)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(coverImage)}" />
  <meta property="og:image:type" content="${imgType}" />
  <meta property="og:image:width" content="${imgWidth}" />
  <meta property="og:image:height" content="${imgHeight}" />
  <meta name="twitter:image" content="${escapeHtml(coverImage)}" />`
      : ""
  }
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <style>
    :root {
      --bg: #ffffff;
      --surface: #f8fafc;
      --text: #0f172a;
      --muted: #64748b;
      --border: #e2e8f0;
      --accent: #111827;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.7;
    }
    .nav {
      border-bottom: 1px solid var(--border);
      background: rgba(255,255,255,0.95);
      backdrop-filter: blur(8px);
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .nav-inner {
      max-width: 960px;
      margin: 0 auto;
      padding: 14px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .logo {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 20px;
      font-weight: 700;
      color: var(--text);
      text-decoration: none;
      letter-spacing: -0.02em;
    }
    .nav-links { display: flex; gap: 16px; font-size: 14px; }
    .nav-links a { color: var(--muted); text-decoration: none; font-weight: 500; }
    .nav-links a:hover { color: var(--text); }

    main {
      max-width: 780px;
      margin: 28px auto 56px;
      padding: 0 18px;
    }
    .meta-top {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 13px;
      color: var(--muted);
      margin-bottom: 10px;
      flex-wrap: wrap;
    }
    .cat-pill {
      background: #f1f5f9;
      color: #0f172a;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    h1 {
      font-family: Georgia, "Times New Roman", serif;
      font-size: clamp(26px, 4.5vw, 38px);
      line-height: 1.25;
      margin: 0 0 18px;
      letter-spacing: -0.02em;
    }
    .editorial {
      font-size: 16.5px;
      color: #1e293b;
      margin-bottom: 24px;
    }
    .editorial p { margin: 0 0 16px; }

    .gallery {
      display: flex;
      flex-direction: column;
      gap: 22px;
      margin: 24px 0 30px;
    }
    .gallery-item {
      margin: 0;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      overflow: hidden;
    }
    .gallery-item img {
      width: 100%;
      height: auto;
      display: block;
    }
    .gallery-item figcaption {
      padding: 10px 14px;
      font-size: 13px;
      color: var(--muted);
      text-align: center;
    }

    .mid-cta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 16px 18px;
      background: linear-gradient(135deg, #fff1f2 0%, #eff6ff 100%);
      border: 1px solid #fecdd3;
      border-radius: 14px;
      flex-wrap: wrap;
    }
    .mid-cta-text { flex: 1; min-width: 200px; }
    .mid-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #be123c;
      margin-bottom: 3px;
    }
    .mid-cta-text strong { display: block; font-size: 15px; color: #0f172a; line-height: 1.35; }
    .mid-btn {
      display: inline-block;
      background: #e11d48;
      color: #fff;
      padding: 11px 18px;
      border-radius: 999px;
      text-decoration: none;
      font-weight: 700;
      font-size: 14px;
      white-space: nowrap;
      box-shadow: 0 4px 12px rgba(225, 29, 72, 0.25);
    }
    .mid-btn:hover { background: #be123c; }

    .partner-box {
      background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%);
      color: #ffffff;
      border-radius: 18px;
      padding: 28px 22px;
      text-align: center;
      margin: 28px 0;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.16);
    }
    .partner-tag {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #fda4af;
      background: rgba(255, 255, 255, 0.08);
      padding: 4px 12px;
      border-radius: 999px;
      margin-bottom: 10px;
    }
    .partner-heading {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 22px;
      line-height: 1.3;
      margin: 0 0 8px;
      color: #ffffff;
    }
    .partner-note { margin: 0 0 18px; font-size: 14.5px; color: #cbd5e1; max-width: 520px; margin-left: auto; margin-right: auto; }
    .cta-btn {
      display: inline-block;
      background: linear-gradient(135deg, #f43f5e 0%, #e11d48 100%);
      color: #ffffff;
      padding: 14px 28px;
      border-radius: 999px;
      text-decoration: none;
      font-weight: 700;
      font-size: 15.5px;
      box-shadow: 0 6px 18px rgba(244, 63, 94, 0.35);
      transition: transform 0.15s, opacity 0.15s;
    }
    .cta-btn:hover { transform: translateY(-1px); opacity: 0.95; }
    .disclosure {
      margin-top: 12px;
      font-size: 12px;
      color: #94a3b8;
    }

    .sticky-cta {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(15, 23, 42, 0.96);
      backdrop-filter: blur(8px);
      color: #fff;
      padding: 10px 14px;
      z-index: 50;
      box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.18);
    }
    .sticky-cta-inner {
      max-width: 780px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .sticky-info { flex: 1; min-width: 0; }
    .sticky-sub { display: block; font-size: 10.5px; color: #fda4af; text-transform: uppercase; font-weight: 700; }
    .sticky-title { font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sticky-btn {
      background: #f43f5e;
      color: #fff;
      padding: 8px 16px;
      border-radius: 999px;
      text-decoration: none;
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
    }
    .sticky-close {
      background: transparent;
      border: none;
      color: #94a3b8;
      font-size: 16px;
      cursor: pointer;
      padding: 4px 6px;
    }
    body { padding-bottom: 64px; }

    .tags { display: flex; flex-wrap: wrap; gap: 8px; margin: 20px 0; }
    .tag {
      font-size: 12.5px;
      color: #475569;
      background: #f1f5f9;
      padding: 4px 10px;
      border-radius: 999px;
    }

    .related {
      margin-top: 44px;
      padding-top: 28px;
      border-top: 1px solid var(--border);
    }
    .related h2 {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 22px;
      margin: 0 0 16px;
    }
    .related-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
    }
    @media (max-width: 600px) {
      .related-grid { grid-template-columns: 1fr; }
    }
    .rel-card {
      text-decoration: none;
      color: inherit;
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      background: #fff;
      display: block;
      transition: transform 0.15s;
    }
    .rel-card:hover { transform: translateY(-2px); }
    .rel-card img {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      display: block;
      background: #e2e8f0;
    }
    .rel-body { padding: 12px; }
    .rel-cat { font-size: 11px; font-weight: 700; color: var(--muted); text-transform: uppercase; }
    .rel-body h3 { margin: 4px 0 0; font-size: 15px; line-height: 1.35; }

    footer {
      border-top: 1px solid var(--border);
      background: var(--surface);
      padding: 28px 18px;
      text-align: center;
      font-size: 13px;
      color: var(--muted);
    }
    .footer-links {
      display: flex;
      justify-content: center;
      gap: 18px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .footer-links a { color: #475569; text-decoration: none; }
    .footer-links a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <header class="nav">
    <div class="nav-inner">
      <a class="logo" href="/">Style Journal</a>
      <nav class="nav-links">
        <a href="/">Home</a>
        <a href="/about">About</a>
        <a href="/privacy">Privacy</a>
        <a href="/contact">Contact</a>
      </nav>
    </div>
  </header>

  <main>
    <article>
      <div class="meta-top">
        <span class="cat-pill">${escapeHtml(category)}</span>
        <span>${escapeHtml(formatDate(post.createdAt))}</span>
        <span>• ${gallery.length} ${gallery.length > 1 ? "Photos" : "Photo"}</span>
      </div>

      <h1>${escapeHtml(title)}</h1>

      <div class="editorial">
        ${renderParagraphs(defaultBody)}
      </div>

      <div class="gallery">
        ${galleryHtml}
      </div>

      ${ctaHtml}
      ${tagsHtml}
    </article>

    ${relatedHtml}
  </main>

  <footer>
    <div class="footer-links">
      <a href="/">Home</a>
      <a href="/about">About Us</a>
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Use</a>
      <a href="/contact">Contact</a>
    </div>
    <div>© ${new Date().getFullYear()} Style Journal. All editorial photos and lookbook stories are curated for fashion inspiration.</div>
  </footer>
  ${stickyBarHtml}
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
  res.status(200).send(html);
};
