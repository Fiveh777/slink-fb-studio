const {
  DEFAULT_TARGET,
  generateId,
  saveImageFromDataUrl,
  saveImageFromUrl,
  listPosts,
  savePost,
  deletePost,
  getStorageMode,
} = require("../lib/store");

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 10 * 1024 * 1024) {
        reject(new Error("Dữ liệu quá lớn (tối đa 10MB)."));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("JSON không hợp lệ."));
      }
    });
    req.on("error", reject);
  });
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  try {
    if (req.method === "GET") {
      const posts = await listPosts();
      return res.status(200).json({
        ok: true,
        storageMode: getStorageMode(),
        defaultTarget: DEFAULT_TARGET,
        hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY),
        posts,
      });
    }

    if (req.method === "POST") {
      const body = await readJsonBody(req);
      const title = String(body.title || "Style & Lookbook Spotlight").trim();
      const description = String(
        body.description || body.caption || "Explore the full lookbook gallery and styling highlights."
      )
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 180);
      const caption = String(body.caption || "").trim();
      const hashtags = String(body.hashtags || "").trim();
      const articleBody = String(body.articleBody || "").trim();
      const category = String(body.category || "Style & Lookbook").trim();
      const ctaLabel = String(body.ctaLabel || "Explore More Details & Partner Link →").trim();
      const commentPrefix = String(
        body.commentPrefix || "Full gallery & style notes here:"
      ).trim();
      const target = String(body.target || "").trim();

      if (target && !/^https?:\/\//i.test(target)) {
        return res
          .status(400)
          .json({ ok: false, error: "Link nút bấm phải bắt đầu bằng http:// hoặc https://" });
      }

      const id = generateId(body.slug || title);
      let image = String(body.imageUrl || "").trim();

      if (body.imageDataUrl) {
        image = await saveImageFromDataUrl(id, body.imageDataUrl);
      } else if (image && /^https?:\/\//i.test(image)) {
        try {
          image = await saveImageFromUrl(id, image);
        } catch {}
      }

      // Lưu thêm các ảnh riêng lẻ trong thư viện ảnh bài blog (tối đa 4 ảnh)
      const gallery = [];
      if (Array.isArray(body.galleryDataUrls)) {
        const items = body.galleryDataUrls.filter(Boolean).slice(0, 4);
        for (let i = 0; i < items.length; i++) {
          try {
            const savedUrl = await saveImageFromDataUrl(`${id}-g${i + 1}`, items[i]);
            gallery.push(savedUrl);
          } catch {}
        }
      }

      const post = {
        id,
        title,
        description,
        caption,
        hashtags,
        articleBody,
        category,
        ctaLabel,
        commentPrefix,
        target,
        image,
        gallery,
        width: Number(body.width) || 1200,
        height: Number(body.height) || 630,
        hideTitle: Boolean(body.hideTitle),
        createdAt: Date.now(),
      };

      await savePost(post);
      return res.status(201).json({ ok: true, post });
    }

    if (req.method === "DELETE") {
      const id = req.query && req.query.id;
      if (!id) {
        return res.status(400).json({ ok: false, error: "Thiếu id bài viết." });
      }
      await deletePost(id);
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ ok: false, error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message || "Lỗi máy chủ.",
    });
  }
};
