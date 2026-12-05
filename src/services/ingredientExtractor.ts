/**
 * Membersihkan karakter dan format hasil OCR.
 */
export function cleanOcrText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/[•●▪]/g, ",")
    .replace(/[™®©]/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/**
 * Memisahkan daftar ingredients.
 * Koma di dalam tanda kurung tidak dipisahkan.
 */
function splitIngredients(text: string): string[] {
  const results: string[] = [];

  let current = "";
  let depth = 0;

  for (const char of text) {
    if (char === "(") {
      depth++;
    }

    if (char === ")") {
      depth = Math.max(0, depth - 1);
    }

    if (depth === 0 && (char === "," || char === ";" || char === "\n")) {
      if (current.trim()) {
        results.push(current.trim());
      }

      current = "";
    } else {
      current += char;
    }
  }

  if (current.trim()) {
    results.push(current.trim());
  }

  return results;
}

/**
 * Mendeteksi informasi yang bukan nama ingredient.
 */
function isUnwantedText(text: string): boolean {
  const unwantedPatterns = [
    /\bmade\s+in\b/i,
    /\bmanufactured\b/i,
    /\bmanufacturer\b/i,
    /\bdistributed\b/i,
    /\bcorporation\b/i,
    /\bdermatologically\b/i,
    /\btested\b/i,
    /\bbarcode\b/i,
    /\bbatch\s*(no|number)?\b/i,
    /\bexpiry\b/i,
    /\bexpiration\b/i,
    /\bnet\s+weight\b/i,
    /\bwarning\b/i,
    /\birritation\s+occurs?\b/i,
    /\bconsult\s+(a\s+)?doctor\b/i,
    /\bfor\s+external\s+use\b/i,
    /\bnot\s+for\s+sale\b/i,
    /\bsunscreen\s+mist\b/i,
    /\bskin\s+care\s+product\b/i,
    /\bcopyright\b/i,
    /https?:\/\//i,
    /www\./i,
  ];

  if (unwantedPatterns.some((pattern) => pattern.test(text))) {
    return true;
  }

  // Kode plastik dan kemasan.
  if (/^(PET|PP|PE|HDPE|LDPE|PVC|OTHER)$/i.test(text)) {
    return true;
  }

  // Nomor batch dan kode produksi yang panjang.
  const numbers = text.match(/\d/g)?.length ?? 0;
  const letters = text.match(/[a-z]/gi)?.length ?? 0;

  if (numbers >= 6 && numbers > letters) {
    return true;
  }

  return false;
}

/**
 * Mengambil kandidat ingredients dari hasil OCR.
 */
export function extractIngredients(text: string): string[] {
  let cleaned = cleanOcrText(text);

  if (!cleaned) return [];

  // Cari awal daftar komposisi.
  const heading = /\b(?:ingredients?|composition|komposisi)\b\s*[:：]?\s*/i;

  const headingMatch = heading.exec(cleaned);

  if (headingMatch) {
    cleaned = cleaned.slice(headingMatch.index + headingMatch[0].length);
  }

  // Hentikan ekstraksi ketika memasuki informasi lain.
  const endMarker =
    /\b(?:made\s+in|manufactured\s+by|distributed\s+by|directions(?:\s+for\s+use)?|how\s+to\s+use|warnings?|caution|storage|net\s+weight|expiry\s+date|cara\s+penggunaan|peringatan)\b/i;

  const endMatch = endMarker.exec(cleaned);

  if (endMatch) {
    cleaned = cleaned.slice(0, endMatch.index);
  }

  // Jika tidak ada indikasi daftar komposisi,
  // hindari menganggap seluruh nama produk sebagai bahan.
  if (!headingMatch && !/[,;]/.test(cleaned)) {
    return [];
  }

  // Perbaiki pemisahan kata akibat perpindahan baris.
  cleaned = cleaned.replace(/([a-zA-Z])-\n([a-zA-Z])/g, "$1-$2");

  // Jika daftar menggunakan koma, baris baru dianggap
  // sebagai kelanjutan teks, bukan ingredient baru.
  if (/[,;]/.test(cleaned)) {
    cleaned = cleaned.replace(/\n+/g, " ");
  }

  const candidates = splitIngredients(cleaned)
    .map((item) =>
      item
        .replace(/^\s*[-–—•]+\s*/, "")
        .replace(/[.:]+$/, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((item) => {
      if (item.length < 2 || item.length > 100) {
        return false;
      }

      if (!/[a-zA-Z]/.test(item)) {
        return false;
      }

      if (!/^[a-zA-Z0-9]/.test(item)) {
        return false;
      }

      if (isUnwantedText(item)) {
        return false;
      }

      return true;
    });

  // Menghilangkan duplikat tanpa mengubah nama asli.
  const unique = new Map<string, string>();

  for (const item of candidates) {
    const key = item.toLowerCase();

    if (!unique.has(key)) {
      unique.set(key, item);
    }
  }

  return Array.from(unique.values()).slice(0, 40);
}
