const { generateAICaption, generateLocalCaption } = require("../lib/caption");

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 8 * 1024 * 1024) {
        reject(new Error("Dữ liệu quá lớn."));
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

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  try {
    const body = await readJsonBody(req);
    const { imageDataUrl, keyword, style, lang, apiKey, useAI, badge } = body;

    let result;
    if (useAI && (apiKey || process.env.GEMINI_API_KEY)) {
      result = await generateAICaption({ imageDataUrl, keyword, style, lang, apiKey, badge });
    } else {
      result = generateLocalCaption({ keyword, style, lang, badge });
    }

    return res.status(200).json({ ok: true, ...result });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message || "Không thể sinh caption.",
    });
  }
};
