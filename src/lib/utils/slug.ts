const AR_MAP: Record<string, string> = {
  ا: "a", أ: "a", إ: "e", آ: "a", ء: "", ؤ: "o", ئ: "e", ب: "b", ت: "t", ث: "th", ج: "j", ح: "h", خ: "kh",
  د: "d", ذ: "th", ر: "r", ز: "z", س: "s", ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh",
  ف: "f", ق: "q", ك: "k", ل: "l", م: "m", ن: "n", ه: "h", ة: "a", و: "w", ى: "a", ي: "y",
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

/** URL-safe ASCII slug. Arabic is transliterated so links stay short and readable. */
export function slugify(input: string, maxLength = 80): string {
  const transliterated = Array.from(input ?? "")
    .map((ch) => (ch in AR_MAP ? AR_MAP[ch] : ch))
    .join("");
  return transliterated
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
}

export function randomSuffix(length = 5): string {
  let out = "";
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/** Prefers the English title, then the Arabic one, then a random fallback. */
export function slugFromTitles(title: { ar?: string; en?: string }, fallbackPrefix = "item"): string {
  return slugify(title.en || "") || slugify(title.ar || "") || `${fallbackPrefix}-${randomSuffix()}`;
}
