const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DEFAULT_TARGET = process.env.DEFAULT_TARGET_URL || "https://adsgateway.net/WRMP8";
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "posts.json");
const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

const DEFAULT_SETTINGS = {
  siteName: "Style Journal",
  siteTagline: "Curated fashion inspiration, classic stories, and visual galleries updated daily.",
  adHeadScript: "",
  adTop: "",
  adMid: "",
  adBottom: "",
};

function isBlobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function isVercelReadOnly() {
  return Boolean(process.env.VERCEL) && !isBlobEnabled();
}

function generateId(prefix = "") {
  const rand = crypto.randomBytes(3).toString("hex");
  const slug = String(prefix || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 18);
  return slug ? `${slug}-${rand}` : rand;
}

function ensureLocalDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "{}", "utf8");
}

function readLocalPosts() {
  try {
    if (!fs.existsSync(DATA_FILE)) return {};
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8") || "{}");
  } catch {
    return {};
  }
}

function writeLocalPosts(posts) {
  ensureLocalDirs();
  fs.writeFileSync(DATA_FILE, JSON.stringify(posts, null, 2), "utf8");
}

async function saveImageFromDataUrl(id, imageDataUrl) {
  const match = String(imageDataUrl || "").match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Định dạng ảnh không hợp lệ.");
  }
  const mimeType = match[1];
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, "base64");

  if (buffer.length > 4.2 * 1024 * 1024) {
    throw new Error("Ảnh quá lớn (tối đa 4MB). Hãy chọn ảnh nhẹ hơn.");
  }

  const extMap = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  const ext = extMap[mimeType] || "jpg";
  const filename = `${id}.${ext}`;

  if (isBlobEnabled()) {
    const { put } = require("@vercel/blob");
    const blob = await put(`uploads/${filename}`, buffer, {
      access: "public",
      contentType: mimeType,
      addRandomSuffix: false,
    });
    return blob.url;
  }

  if (isVercelReadOnly()) {
    throw new Error(
      "Chưa bật Vercel Blob Storage. Hãy vào Vercel Dashboard → Storage → Create Blob (miễn phí) để upload ảnh trực tiếp, hoặc dán link ảnh URL."
    );
  }

  ensureLocalDirs();
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

async function saveImageFromUrl(id, imageUrl) {
  const res = await fetch(imageUrl, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    },
  });
  if (!res.ok) {
    throw new Error(`Không tải được ảnh từ URL (${res.status}). Hãy tải ảnh về máy rồi upload trực tiếp.`);
  }
  const contentType = (res.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
  if (!contentType.startsWith("image/")) {
    throw new Error("URL không phải là file ảnh hợp lệ.");
  }
  const arrayBuf = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  if (buffer.length > 4.2 * 1024 * 1024) {
    throw new Error("Ảnh từ URL quá lớn (tối đa 4MB). Hãy chọn ảnh từ máy để tự động nén.");
  }

  const extMap = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  const ext = extMap[contentType] || "jpg";
  const filename = `${id}.${ext}`;

  if (isBlobEnabled()) {
    const { put } = require("@vercel/blob");
    const blob = await put(`uploads/${filename}`, buffer, {
      access: "public",
      contentType,
      addRandomSuffix: false,
    });
    return blob.url;
  }

  if (isVercelReadOnly()) {
    return imageUrl;
  }

  ensureLocalDirs();
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

async function listPosts() {
  if (isBlobEnabled()) {
    const { list } = require("@vercel/blob");
    const { blobs } = await list({ prefix: "posts/" });
    const items = await Promise.all(
      blobs.map(async (b) => {
        try {
          const r = await fetch(b.url);
          if (!r.ok) return null;
          return await r.json();
        } catch {
          return null;
        }
      })
    );
    return items
      .filter(Boolean)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  const map = readLocalPosts();
  return Object.values(map).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

async function getPost(id) {
  if (!id) return null;
  const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) return null;

  if (isBlobEnabled()) {
    const { list } = require("@vercel/blob");
    const { blobs } = await list({ prefix: `posts/${safeId}.json`, limit: 5 });
    const exact = blobs.find((b) => b.pathname === `posts/${safeId}.json`);
    if (!exact) return null;
    const r = await fetch(exact.url);
    if (!r.ok) return null;
    return await r.json();
  }

  const map = readLocalPosts();
  return map[safeId] || null;
}

async function savePost(post) {
  if (isBlobEnabled()) {
    const { put } = require("@vercel/blob");
    await put(`posts/${post.id}.json`, JSON.stringify(post), {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
    });
    return post;
  }

  if (isVercelReadOnly()) {
    throw new Error(
      "Chưa bật Vercel Blob Storage. Hãy kết nối Vercel Blob (miễn phí) trên Vercel Dashboard để lưu bài viết."
    );
  }

  const map = readLocalPosts();
  map[post.id] = post;
  writeLocalPosts(map);
  return post;
}

async function deletePost(id) {
  const safeId = String(id || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) return false;

  if (isBlobEnabled()) {
    const { list, del } = require("@vercel/blob");
    const post = await getPost(safeId);
    const toDelete = [];

    const { blobs } = await list({ prefix: `posts/${safeId}.json`, limit: 5 });
    for (const b of blobs) {
      if (b.pathname === `posts/${safeId}.json`) toDelete.push(b.url);
    }
    if (post && post.image && post.image.includes(".blob.vercel-storage.com")) {
      toDelete.push(post.image);
    }
    if (post && Array.isArray(post.gallery)) {
      for (const gUrl of post.gallery) {
        if (gUrl && gUrl.includes(".blob.vercel-storage.com")) {
          toDelete.push(gUrl);
        }
      }
    }
    if (toDelete.length) await del(toDelete);
    return true;
  }

  if (isVercelReadOnly()) return false;

  const map = readLocalPosts();
  const post = map[safeId];
  const localImgs = [];
  if (post && post.image && post.image.startsWith("/uploads/")) localImgs.push(post.image);
  if (post && Array.isArray(post.gallery)) {
    for (const gUrl of post.gallery) {
      if (gUrl && gUrl.startsWith("/uploads/")) localImgs.push(gUrl);
    }
  }
  for (const rel of localImgs) {
    const filePath = path.join(process.cwd(), "public", rel);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {}
    }
  }
  delete map[safeId];
  writeLocalPosts(map);
  return true;
}

function getStorageMode() {
  if (isBlobEnabled()) return "vercel-blob";
  if (isVercelReadOnly()) return "vercel-readonly";
  return "local";
}

async function getSettings() {
  if (isBlobEnabled()) {
    try {
      const { list } = require("@vercel/blob");
      const { blobs } = await list({ prefix: "config/settings.json", limit: 5 });
      const exact = blobs.find((b) => b.pathname === "config/settings.json");
      if (exact) {
        const r = await fetch(exact.url);
        if (r.ok) {
          return { ...DEFAULT_SETTINGS, ...(await r.json()) };
        }
      }
    } catch {}
    return { ...DEFAULT_SETTINGS };
  }

  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8") || "{}") };
    }
  } catch {}
  return { ...DEFAULT_SETTINGS };
}

async function saveSettings(newSettings) {
  const merged = {
    ...DEFAULT_SETTINGS,
    siteName: String(newSettings.siteName || DEFAULT_SETTINGS.siteName).trim() || DEFAULT_SETTINGS.siteName,
    siteTagline: String(newSettings.siteTagline || DEFAULT_SETTINGS.siteTagline).trim(),
    adHeadScript: String(newSettings.adHeadScript || "").trim(),
    adTop: String(newSettings.adTop || "").trim(),
    adMid: String(newSettings.adMid || "").trim(),
    adBottom: String(newSettings.adBottom || "").trim(),
  };

  if (isBlobEnabled()) {
    const { put } = require("@vercel/blob");
    await put("config/settings.json", JSON.stringify(merged), {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
    });
    return merged;
  }

  if (isVercelReadOnly()) {
    throw new Error("Chưa bật Vercel Blob Storage để lưu cấu hình.");
  }

  ensureLocalDirs();
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2), "utf8");
  return merged;
}

module.exports = {
  DEFAULT_TARGET,
  DEFAULT_SETTINGS,
  generateId,
  saveImageFromDataUrl,
  saveImageFromUrl,
  listPosts,
  getPost,
  savePost,
  deletePost,
  getSettings,
  saveSettings,
  getStorageMode,
};
