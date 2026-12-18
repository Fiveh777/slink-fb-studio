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
      if (raw.length > 8 * 1024 * 1024) {
        reject(new Error("Dữ liệu quá lớn (tối đa 8MB)."));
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
      const title = String(body.title || "Full Details & Link Right Here").trim();
      const description = String(
        body.description || "Tap to view full details and link."
      ).trim();
      const caption = String(body.caption || "").trim();
      const hashtags = String(body.hashtags || "").trim();
      const commentPrefix = String(
        body.commentPrefix || "Full details & link right here:"
      ).trim();
      const target = String(body.target || DEFAULT_TARGET).trim() || DEFAULT_TARGET;

      if (!/^https?:\/\//i.test(target)) {
        return res.status(400).json({ ok: false, error: "Link đích phải bắt đầu bằng http:// hoặc https://" });
      }

      const id = generateId(body.slug || title);
      let image = String(body.imageUrl || "").trim();

      if (body.imageDataUrl) {
        image = await saveImageFromDataUrl(id, body.imageDataUrl);
      } else if (image && /^https?:\/\//i.test(image)) {
        // Tự động tải ảnh từ URL (đặc biệt là fbcdn.net) về lưu trên Vercel Blob để Facebook hiển thị được og:image
        try {
          image = await saveImageFromUrl(id, image);
        } catch {
          // Nếu không tải được thì giữ nguyên URL gốc
        }
      }

      const post = {
        id,
        title,
        description,
        caption,
        hashtags,
        commentPrefix,
        target,
        image,
        width: Number(body.width) || 1200,
        height: Number(body.height) || 1200,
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
