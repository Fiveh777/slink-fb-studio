const { getPost, listPosts, getSettings } = require("../lib/store");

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

function renderAdSlot(code = "", slotClass = "") {
  const clean = String(code || "").trim();
  if (!clean) return "";
  return `
    <div class="ad-slot ${slotClass}">
      <div class="ad-label">Advertisement</div>
      <div class="ad-inner">${clean}</div>
    </div>`;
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
  let settings = { siteName: "Style Journal", adHeadScript: "", adTop: "", adMid: "", adBottom: "" };

  try {
    const [fetchedPost, allPosts, fetchedSettings] = await Promise.all([
      id && id !== "go" ? getPost(id) : Promise.resolve(null),
      listPosts(),
      getSettings(),
    ]);
    post = fetchedPost;
    related = (allPosts || []).filter((p) => p && p.id !== id).slice(0, 4);
    if (fetchedSettings) settings = fetchedSettings;
  } catch {}

  const siteName = settings.siteName || "Style Journal";

  if (!post) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(404).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Article Not Found — ${escapeHtml(siteName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; background:#fafafa; color:#111827; text-align:center; padding:24px; }
    a { display:inline-block; margin-top:16px; padding:10px 20px; background:#111827; color:#fff; text-decoration:none; border-radius:999px; font-weight:600; }
  </style>
</head>
<body>
  <div>
    <h1>Article Not Found</h1>
    <p>The article you are looking for may have been moved or removed.</p>
    <a href="/">← Back to ${escapeHtml(siteName)}</a>
  </div>
</body>
</html>`);
  }

  const title = post.title || "Editorial Spotlight";
  const description =
    post.description ||
    post.caption ||
    "Explore the full photo gallery and editorial highlights.";
  const category = post.category || "Style & Lookbook";
  const target = post.target && /^https?:\/\//i.test(post.target) ? post.target : "";
  const ctaLabel = post.ctaLabel || "Explore More Details →";

  let coverImage = post.image || "";
  if (coverImage && coverImage.startsWith("/")) {
    coverImage = `${baseUrl}${coverImage}`;
  }

  const gallery = (Array.isArray(post.gallery) && post.gallery.length ? post.gallery : [post.image])
    .filter(Boolean)
    .map((u) => (u.startsWith("/") ? `${baseUrl}${u}` : u));

  const totalPages = Math.max(1, gallery.length);
  const requestedPage = parseInt((req.query && req.query.page) || "1", 10);
  const currentPage = Number.isFinite(requestedPage)
    ? Math.min(Math.max(requestedPage, 1), totalPages)
    : 1;
  const currentImg = gallery[currentPage - 1] || coverImage;

  const pageUrl = `${baseUrl}/p/${encodeURIComponent(post.id)}`;
  const imgType = guessImageType(coverImage);
  const imgWidth = post.width || 1200;
  const imgHeight = post.height || 630;

  const defaultBody =
    post.articleBody ||
    [
      post.caption || `Take a closer look at "${title}" — curated for our daily editorial gallery.`,
      "Browse through every photo in this showcase using the gallery controls below to see each angle and styling detail up close.",
    ].join("\n\n");

  const nextPost = related[0] || null;
  let pagerHtml = "";
  if (totalPages > 1) {
    const prevHref = currentPage > 1 ? `/p/${encodeURIComponent(post.id)}?page=${currentPage - 1}` : "";
    const nextHref =
      currentPage < totalPages
        ? `/p/${encodeURIComponent(post.id)}?page=${currentPage + 1}`
        : nextPost
          ? `/p/${encodeURIComponent(nextPost.id)}`
          : "";
    const nextText =
      currentPage < totalPages
        ? `Next Photo (${currentPage + 1}/${totalPages}) →`
        : nextPost
          ? `Next Story →`
          : "";

    const dots = Array.from({ length: totalPages }, (_, i) => {
      const pNum = i + 1;
      return `<a class="dot ${pNum === currentPage ? "active" : ""}" href="/p/${encodeURIComponent(post.id)}?page=${pNum}">${pNum}</a>`;
    }).join("");

    pagerHtml = `
      <div class="pager">
        <div class="pager-top">
          <span class="pager-count">Photo ${currentPage} of ${totalPages}</span>
          <div class="pager-dots">${dots}</div>
        </div>
        <div class="pager-btns">
          ${prevHref ? `<a class="pg-btn pg-prev" href="${prevHref}">← Previous</a>` : `<span class="pg-btn pg-disabled">← Previous</span>`}
          ${nextHref ? `<a class="pg-btn pg-next" href="${nextHref}">${nextText}</a>` : ""}
        </div>
      </div>`;
  }

  const partnerHtml = target
    ? `
      <div class="partner-box">
        <div class="partner-tag">Featured Partner</div>
        <p class="partner-note">Discover additional details and curated partner offers related to this story.</p>
        <a class="cta-btn" href="${escapeHtml(target)}" target="_blank" rel="noopener noreferrer sponsored">
          ${escapeHtml(ctaLabel)}
        </a>
        <div class="disclosure">Sponsored partner link • Opens in a new tab</div>
      </div>`
    : "";

  const relatedHtml = related.length
    ? `
      <section class="related">
        <h2>More from ${escapeHtml(siteName)}</h2>
        <div class="related-grid">
          ${related
            .map(
              (r) => `
            <a class="rel-card" href="/p/${encodeURIComponent(r.id)}">
              <img src="${escapeHtml(r.image || "")}" alt="${escapeHtml(r.title)}" loading="lazy" />
              <div class="rel-body">
                <span class="rel-cat">${escapeHtml(r.category || "Editorial")}</span>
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
  <title>${escapeHtml(title)}${totalPages > 1 ? ` (${currentPage}/${totalPages})` : ""} — ${escapeHtml(siteName)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(pageUrl)}" />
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
  ${settings.adHeadScript || ""}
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
      background: rgba(255,255,255,0.96);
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
      margin: 24px auto 56px;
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
      font-size: clamp(25px, 4.5vw, 36px);
      line-height: 1.25;
      margin: 0 0 16px;
      letter-spacing: -0.02em;
    }
    .editorial {
      font-size: 16.5px;
      color: #1e293b;
      margin: 18px 0 22px;
    }
    .editorial p { margin: 0 0 14px; }

    /* Banner slots với khoảng đệm thoáng chuẩn AdSense/Meta */
    .ad-slot {
      margin: 26px 0;
      padding: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      text-align: center;
      overflow: hidden;
    }
    .ad-label {
      font-size: 10.5px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #94a3b8;
      margin-bottom: 8px;
    }
    .ad-inner {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 50px;
    }

    .gallery-stage {
      margin: 18px 0 20px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      overflow: hidden;
    }
    .gallery-stage img {
      width: 100%;
      height: auto;
      display: block;
    }
    .gallery-stage figcaption {
      padding: 10px 14px;
      font-size: 13px;
      color: var(--muted);
      text-align: center;
    }

    /* Slideshow Pagination */
    .pager {
      margin: 20px 0 28px;
      padding: 16px;
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 14px;
    }
    .pager-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }
    .pager-count { font-size: 13px; font-weight: 700; color: #334155; }
    .pager-dots { display: flex; gap: 6px; }
    .dot {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 12.5px;
      font-weight: 700;
      text-decoration: none;
      background: #e2e8f0;
      color: #334155;
    }
    .dot.active { background: #0f172a; color: #fff; }
    .pager-btns {
      display: grid;
      grid-template-columns: 1fr 1.4fr;
      gap: 10px;
    }
    .pg-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 13px 16px;
      border-radius: 10px;
      font-size: 15px;
      font-weight: 700;
      text-decoration: none;
      text-align: center;
    }
    .pg-prev { background: #e2e8f0; color: #0f172a; }
    .pg-next { background: #2563eb; color: #ffffff; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25); }
    .pg-next:hover { background: #1d4ed8; }
    .pg-disabled { background: #f1f5f9; color: #cbd5e1; cursor: default; }

    .partner-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 20px;
      text-align: center;
      margin: 26px 0;
    }
    .partner-tag {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .partner-note { margin: 0 0 14px; font-size: 14.5px; color: #334155; }
    .cta-btn {
      display: inline-block;
      background: #0f172a;
      color: #ffffff;
      padding: 12px 24px;
      border-radius: 999px;
      text-decoration: none;
      font-weight: 700;
      font-size: 14.5px;
    }
    .disclosure { margin-top: 8px; font-size: 12px; color: #94a3b8; }

    .tags { display: flex; flex-wrap: wrap; gap: 8px; margin: 20px 0; }
    .tag { font-size: 12.5px; color: #475569; background: #f1f5f9; padding: 4px 10px; border-radius: 999px; }

    .related {
      margin-top: 40px;
      padding-top: 26px;
      border-top: 1px solid var(--border);
    }
    .related h2 { font-family: Georgia, "Times New Roman", serif; font-size: 22px; margin: 0 0 16px; }
    .related-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
    @media (max-width: 600px) { .related-grid { grid-template-columns: 1fr; } }
    .rel-card {
      text-decoration: none;
      color: inherit;
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      background: #fff;
      display: block;
    }
    .rel-card img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; background: #e2e8f0; }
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
    .footer-links { display: flex; justify-content: center; gap: 18px; flex-wrap: wrap; margin-bottom: 10px; }
    .footer-links a { color: #475569; text-decoration: none; }
  </style>
</head>
<body>
  <header class="nav">
    <div class="nav-inner">
      <a class="logo" href="/">${escapeHtml(siteName)}</a>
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
        <span>• ${totalPages} ${totalPages > 1 ? "Photos" : "Photo"}</span>
      </div>

      <h1>${escapeHtml(title)}</h1>

      ${renderAdSlot(settings.adTop, "ad-top")}

      <figure class="gallery-stage">
        <img src="${escapeHtml(currentImg)}" alt="${escapeHtml(title)} — Photo ${currentPage}" />
        <figcaption>Photo ${currentPage} of ${totalPages} — ${escapeHtml(title)}</figcaption>
      </figure>

      ${pagerHtml}

      ${renderAdSlot(settings.adMid, "ad-mid")}

      <div class="editorial">
        ${renderParagraphs(defaultBody)}
      </div>

      ${partnerHtml}
      ${tagsHtml}

      ${renderAdSlot(settings.adBottom, "ad-bottom")}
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
    <div>© ${new Date().getFullYear()} ${escapeHtml(siteName)}. Curated editorial stories and visual galleries.</div>
  </footer>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
  res.status(200).send(html);
};
