const ARABIC_WORD_MAP: Record<string, string> = {
  عباية: "abaya",
  عبايه: "abaya",
  خليجي: "khaliji",
  قميص: "shirt",
  بنطلون: "pants",
  تيشيرت: "tshirt",
  بولو: "polo",
  فستان: "dress",
  دريس: "dress",
  بلوزة: "blouse",
  بلوزه: "blouse",
  حذاء: "shoes",
  سنيكرز: "sneakers",
  كوتشي: "sneakers",
  مفرش: "bedding",
  لحاف: "duvet",
  فوط: "towels",
  فوطة: "towel",
  فوطه: "towel",
  طقم: "set",
  قطن: "cotton",
  كريب: "crepe",
  كتان: "linen",
  شيفون: "chiffon",
  جبردين: "gabardine",
  حرير: "silk",
  أطفال: "kids",
  اطفال: "kids",
  رجالي: "mens",
  حريمي: "womens",
  بناتي: "girls",
  ولادي: "boys",
  فاخر: "luxury",
  فاخرة: "luxury",
  فاخره: "luxury",
  كلاسيك: "classic",
  كاجوال: "casual",
  رياضي: "sport",
  شتوي: "winter",
  صيفي: "summer",
  أبيض: "white",
  ابيض: "white",
  أسود: "black",
  اسود: "black",
  كحلي: "navy",
  بيج: "beige",
  رمادي: "gray",
  أزرق: "blue",
  ازرق: "blue",
};

const ARABIC_CHAR_MAP: Record<string, string> = {
  ا: "a",
  أ: "a",
  إ: "e",
  آ: "a",
  ب: "b",
  ت: "t",
  ة: "a",
  ث: "th",
  ج: "g",
  ح: "h",
  خ: "kh",
  د: "d",
  ذ: "dh",
  ر: "r",
  ز: "z",
  س: "s",
  ش: "sh",
  ص: "s",
  ض: "d",
  ط: "t",
  ظ: "z",
  ع: "a",
  غ: "gh",
  ف: "f",
  ق: "q",
  ك: "k",
  ل: "l",
  م: "m",
  ن: "n",
  ه: "h",
  و: "w",
  ؤ: "w",
  ي: "y",
  ى: "a",
  ئ: "y",
  ء: "",
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

/**
 * Converts an Arabic or mixed-language product title into a clean lowercase English ASCII slug base.
 */
export function toEnglishSlugBase(title: string): string {
  // Strip Arabic diacritics and tatweel
  const cleaned = title
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .trim();

  if (!cleaned) return "";

  const tokens = cleaned.split(/\s+/);
  const mappedTokens = tokens.map((token) => {
    const cleanWord = token.replace(/[^\u0600-\u06FFa-zA-Z0-9-]/g, "");
    if (!cleanWord) return "";
    if (ARABIC_WORD_MAP[cleanWord]) {
      return ARABIC_WORD_MAP[cleanWord];
    }

    let out = "";
    for (const ch of cleanWord) {
      if (ch in ARABIC_CHAR_MAP) {
        out += ARABIC_CHAR_MAP[ch];
      } else {
        out += ch;
      }
    }
    return out;
  });

  return mappedTokens
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48)
    .replace(/-$/, "");
}
