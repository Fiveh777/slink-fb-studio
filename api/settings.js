const { getSettings, saveSettings } = require("../lib/store");

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 512 * 1024) reject(new Error("Dữ liệu quá lớn."));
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
      const settings = await getSettings();
      return res.status(200).json({ ok: true, settings });
    }

    if (req.method === "POST") {
      const body = await readJsonBody(req);
      const settings = await saveSettings(body);
      return res.status(200).json({ ok: true, settings });
    }

    return res.status(405).json({ ok: false, error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Lỗi máy chủ." });
  }
};
