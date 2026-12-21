const TEMPLATES = {
  en: {
    glam: [
      (kw) => `Which ${kw} look steals the spotlight—1, 2, 3, or 4? 🔥🖤 Drop your favorite below! 👇`,
      (kw) => `Too stunning to pick just one 😍 Which ${kw} vibe is your #1? 🔥👇`,
      (kw) => `Bold, confident, and totally unforgettable ✨ Rate these ${kw} looks 1–10! 🔥👇`,
      (kw) => `Can't take our eyes off look #4 👀🔥 Which ${kw} style wins for you? 👇`,
    ],
    ab: [
      (kw) => `Obsessed with this ${kw} look—bold or dreamy? 🖤🌸 Drop your pick below! 👇`,
      (kw) => `Which vibe wins for this ${kw}—1 or 2? ✨ Tell us your favorite in the comments! 👇`,
      (kw) => `Left or right for this ${kw} aesthetic? 😍 Vote below! 👇`,
      (kw) => `Can't decide on this ${kw} look—classic or soft glam? 💫 Drop your choice! 👇`,
    ],
    aesthetic: [
      (kw) => `Completely obsessed with this ${kw} energy ✨ Elegant, effortless, and unforgettable.`,
      (kw) => `Main character energy in this ${kw} look 🖤 Would you wear this? 👇`,
      (kw) => `Timeless beauty meets modern style in this ${kw} moment 🌸 Rate this look 1–10! 👇`,
      (kw) => `Serving pure elegance with this ${kw} vibe ✨ Don't miss the full look! 👇`,
    ],
    curious: [
      (kw) => `Everyone is talking about this ${kw} look right now 👀 Full details below! 👇`,
      (kw) => `Wait until you see the full details of this ${kw} ✨ Would you rock it? 👇`,
      (kw) => `This ${kw} look is breaking the internet today 🔥 Check the full gallery below! 👇`,
    ],
    minimal: [
      (kw) => `${kw} perfection. 🖤✨`,
      (kw) => `Effortless ${kw} vibes. 🌸👇`,
      (kw) => `Obsessed with this ${kw}. 💫`,
    ],
  },
  vi: {
    glam: [
      (kw) => `Bộ ${kw} nào cuốn hút nhất—1, 2, 3 hay 4? 🔥🖤 Bình luận chọn ngay bên dưới! 👇`,
      (kw) => `Quá nóng bỏng và sang chảnh 😍 Bạn chấm gu ${kw} này mấy điểm? 🔥👇`,
      (kw) => `Không thể rời mắt khỏi ảnh số 4 👀🔥 Bạn chọn mẫu ${kw} nào? 👇`,
    ],
    ab: [
      (kw) => `Mê mẩn với phong cách ${kw} này quá—bạn chọn gu cá tính hay dịu dàng? 🖤🌸 Bình luận bên dưới nhé! 👇`,
      (kw) => `Giữa 2 vibe ${kw} này bạn chấm điểm mấy? ✨ Chọn ngay bên dưới! 👇`,
    ],
    aesthetic: [
      (kw) => `Quá cuốn với phong cách ${kw} ✨ Thanh lịch, nổi bật và cực kỳ thu hút.`,
      (kw) => `Visual đỉnh cao cùng ${kw} 🌸 Bạn chấm bộ này mấy điểm trên 10? 👇`,
    ],
    curious: [
      (kw) => `Ai cũng đang tìm bộ ${kw} này 👀 Xem trọn bộ chi tiết bên dưới nhé! 👇`,
      (kw) => `Chi tiết của mẫu ${kw} này đúng là không thể rời mắt 🔥`,
    ],
    minimal: [
      (kw) => `Quá xinh với ${kw}. 🖤✨`,
      (kw) => `Visual ${kw} cực cuốn. 🌸👇`,
    ],
  },
};

const HASHTAG_SETS = {
  en: {
    fashion: "#Fashion #StyleInspo #OOTD #Lookbook #Aesthetic #TrendingStyle #Fashionista",
    celebrity: "#CelebrityStyle #Beauty #Glamour #StyleIcon #RedCarpet #TrendingNow #Fashion",
    lingerie: "#LaceStyle #CorsetLook #VintageVibes #AestheticFashion #GlamLook #StyleInspo",
    default: "#Style #Fashion #Aesthetic #Lookbook #Trending #Beauty #OOTD",
  },
  vi: {
    fashion: "#ThoiTrang #Style #OOTD #Lookbook #XinhDep #XuHuong",
    celebrity: "#PhongCach #Beauty #ThoiTrang #Trending #Visual",
    lingerie: "#VintageStyle #Aesthetic #PhongCach #ThoiTrang #Lookbook",
    default: "#Style #ThoiTrang #Trending #Lookbook #Aesthetic",
  },
};

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildHashtags(keyword = "", lang = "en") {
  const lower = keyword.toLowerCase();
  const sets = HASHTAG_SETS[lang] || HASHTAG_SETS.en;
  let base = sets.default;
  if (/corset|lace|lingerie|ren|pink|black/.test(lower)) base = sets.lingerie;
  else if (/celeb|star|actress|model|singer/.test(lower)) base = sets.celebrity;
  else if (/dress|outfit|gown|vintage|satin|fashion/.test(lower)) base = sets.fashion;

  const customTags = keyword
    .split(/[\s,]+/)
    .map((w) => w.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF]/g, ""))
    .filter((w) => w.length >= 3)
    .slice(0, 3)
    .map((w) => `#${w.charAt(0).toUpperCase()}${w.slice(1)}`);

  return [...new Set([...customTags, ...base.split(" ")])].slice(0, 8).join(" ");
}

const TITLE_TEMPLATES = {
  en: [
    (kw, n) => `See All ${n} Unseen ${kw} Photos Here 🔥`,
    (kw) => `Wait Until You See Photo #4 of This ${kw} Look 👀`,
    (kw) => `The ${kw} Look Everyone Is Talking About Today 🔥`,
    (kw, n) => `Tap to Open the Full ${kw} Gallery (${n} Photos) 📸`,
    (kw) => `You Won't Believe How Good This ${kw} Look Is 😍`,
    (kw) => `See Why This ${kw} Look Is Breaking the Internet 💥`,
    (kw) => `Full Details & Every Angle of This ${kw} Look 👇✨`,
    (kw, n) => `Open the Full ${kw} Album (${n} More Inside) 👀`,
    (kw) => `Bold or Dreamy? See All Photos of This ${kw} Look 🖤🌸`,
  ],
  vi: [
    (kw, n) => `Xem trọn bộ ${n} ảnh ${kw} cực cuốn tại đây 🔥`,
    (kw) => `Ảnh số 4 của bộ ${kw} này mới thật sự bất ngờ 👀`,
    (kw) => `Bộ ảnh ${kw} đang gây sốt hôm nay — xem ngay ✨`,
    (kw, n) => `Bấm xem full album ${kw} (${n} ảnh chi tiết) 📸`,
    (kw) => `Ai cũng đang tìm bộ ${kw} này — xem ngay 👇`,
    (kw) => `Xem trọn bộ góc chụp cực đẹp của ${kw} 😍`,
  ],
};

function generateClickbaitTitle({ keyword = "", lang = "en", badge = "+30" }) {
  const cleanKw =
    keyword.trim() || (lang === "vi" ? "thời trang cổ điển" : "Vintage Lace");
  const titledKw = cleanKw
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
  const count = (badge || "+30").trim() || "+30";
  const pool = TITLE_TEMPLATES[lang] || TITLE_TEMPLATES.en;
  return pickRandom(pool)(titledKw, count);
}

function generateLocalCaption({ keyword = "", style = "glam", lang = "en", badge = "+30" }) {
  const cleanKw =
    keyword.trim() || (lang === "vi" ? "thời trang cổ điển" : "vintage-inspired");
  const langGroup = TEMPLATES[lang] || TEMPLATES.en;
  const pool = langGroup[style] || langGroup.glam || langGroup.ab;
  const caption = pickRandom(pool)(cleanKw);
  const hashtags = buildHashtags(cleanKw, lang);
  const title = generateClickbaitTitle({ keyword: cleanKw, lang, badge });
  const articleBody =
    lang === "vi"
      ? `Cùng khám phá bộ ảnh ${cleanKw} nổi bật với những đường nét tinh tế và cách phối màu đầy thu hút. Mỗi góc chụp trong bộ sưu tập này mang đến một cảm hứng thời trang khác biệt.\n\nHãy cuộn xuống để xem chi tiết từng bức ảnh trong bộ sưu tập và chọn ra phong cách bạn yêu thích nhất.`
      : `Step inside this curated ${cleanKw} lookbook featuring standout silhouettes, refined textures, and effortless styling inspiration. Every frame highlights a distinct mood—from timeless elegance to modern statement glamour.\n\nScroll through the full photo gallery below to explore every angle and pick your favorite look.`;

  return {
    title,
    caption,
    hashtags,
    articleBody,
    fullPost: `${caption}\n\n${hashtags}`,
    source: "template",
  };
}

async function callGeminiModel(modelName, key, parts) {
  const cleanModel = modelName.replace(/^models\//, "");
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.9,
          responseMimeType: "application/json",
        },
      }),
    }
  );
}

async function discoverFlashModel(key) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`
  );
  if (!res.ok) return null;
  const data = await res.json();
  const models = (data.models || []).filter(
    (m) =>
      Array.isArray(m.supportedGenerationMethods) &&
      m.supportedGenerationMethods.includes("generateContent")
  );
  const preferred =
    models.find((m) => /gemini-2\.5-flash/i.test(m.name) && !/lite|preview|thinking|image/i.test(m.name)) ||
    models.find((m) => /gemini-2\.0-flash/i.test(m.name) && !/lite|exp|image/i.test(m.name)) ||
    models.find((m) => /flash/i.test(m.name) && !/image|audio|tts|thinking/i.test(m.name)) ||
    models[0];
  return preferred ? preferred.name : null;
}

async function generateAICaption({ imageDataUrl, keyword = "", style = "glam", lang = "en", apiKey, badge = "+30" }) {
  const key = (apiKey || process.env.GEMINI_API_KEY || "").trim();
  if (!key) {
    return generateLocalCaption({ keyword, style, lang, badge });
  }

  const styleDesc = {
    glam: "a bold, glamorous, alluring, high-engagement Facebook caption describing the exact outfits, lace/colors, and beauty in the photo (tasteful and Facebook-safe)",
    ab: "an engaging A/B or 1-4 poll question asking followers to pick their favorite look from the photo in the comments",
    aesthetic: "an aesthetic, admiring fashion lookbook caption with emojis describing the exact colors and details in the image",
    curious: "a curiosity-driven viral Facebook caption encouraging people to tap to see the full gallery",
    minimal: "a short, chic 1-line caption with 2 emojis",
  }[style] || "an engaging Facebook fashion caption";

  const langInstruction =
    lang === "vi"
      ? "Write in natural, catchy Vietnamese."
      : "Write in natural, catchy, high-engagement English.";

  const prompt = `Look carefully at the uploaded photo(s) (outfit style, colors, lace/fabric details, mood, pose) and generate a clean, policy-safe fashion editorial blog post + Facebook caption.
- Style: ${styleDesc}
- Extra hint/keywords (optional): ${keyword || "none"}
- ${langInstruction}
- Keep it tasteful, fashion/editorial focused, and completely safe for Facebook and Meta Ads guidelines.
- Return ONLY valid JSON with keys:
  - "title": an engaging editorial headline referencing what is in the photo (6-10 words, e.g. "Timeless Lace & Satin: Inside This Elegant Style Lookbook ✨")
  - "caption": 1-2 catchy Facebook post sentences with emojis describing the look
  - "articleBody": 2 short, well-written editorial paragraphs (about 70-100 words total, separated by \\n\\n) describing the styling, colors, and fashion details for a real blog article
  - "hashtags": 5-7 relevant hashtags separated by spaces.`;

  const parts = [{ text: prompt }];
  if (imageDataUrl) {
    const match = String(imageDataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      parts.push({
        inline_data: {
          mime_type: match[1],
          data: match[2],
        },
      });
    }
  }

  const candidates = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-flash-latest",
  ];
  let res = null;
  let lastStatus = 0;
  let lastErr = "";

  for (const model of candidates) {
    res = await callGeminiModel(model, key, parts);
    if (res.ok) break;
    lastStatus = res.status;
    lastErr = await res.text().catch(() => "");
    // Nếu lỗi key không hợp lệ (400/401/403) thì không cần thử model khác
    if (res.status === 400 || res.status === 401 || res.status === 403) break;
  }

  if (res && !res.ok && lastStatus === 404) {
    const discovered = await discoverFlashModel(key);
    if (discovered) {
      res = await callGeminiModel(discovered, key, parts);
      if (!res.ok) {
        lastStatus = res.status;
        lastErr = await res.text().catch(() => "");
      }
    }
  }

  if (!res || !res.ok) {
    const fallback = generateLocalCaption({ keyword, style, lang, badge });
    let reason = `Gemini lỗi (${lastStatus || "network"})`;
    if (lastStatus === 429) reason = "Gemini API key đang chạm giới hạn miễn phí (429), chờ 1 phút thử lại";
    else if (lastStatus === 400 || lastStatus === 401 || lastStatus === 403)
      reason = "Gemini API key chưa đúng hoặc chưa bật quyền (kiểm tra lại trong ⚙️ Cài đặt)";
    else if (lastStatus === 503) reason = "Gemini server đang quá tải tạm thời (503)";
    return {
      ...fallback,
      aiWarning: `${reason} — đã tự dùng mẫu sẵn để không gián đoạn.`,
      aiDebug: lastErr.slice(0, 140),
    };
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  if (!rawText.trim()) {
    return generateLocalCaption({ keyword, style, lang, badge });
  }

  let parsed = {};
  try {
    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    parsed = JSON.parse(cleaned);
  } catch {
    return generateLocalCaption({ keyword, style, lang, badge });
  }

  const fallback = generateLocalCaption({ keyword, style, lang, badge });
  const title = parsed.title || fallback.title;
  const caption = parsed.caption || fallback.caption;
  const hashtags = parsed.hashtags || fallback.hashtags;
  const articleBody = parsed.articleBody || fallback.articleBody;

  return {
    title,
    caption,
    hashtags,
    articleBody,
    fullPost: `${caption}\n\n${hashtags}`,
    source: "gemini",
  };
}

module.exports = {
  generateLocalCaption,
  generateAICaption,
};
