// js/ocr-qr.js — Unified Thai Bank Slip OCR (Amount + Date + Time), Compression, ImgBB Upload & PromptPay QR
import { IMGBB_API_KEY, HOUSE_PROMPTPAY_ID } from "./firebase.js";

// ==========================================================================
// 1. IMAGE COMPRESSION & IMGBB UPLOAD
// ==========================================================================
export function compressSlipImage(file, maxWidth = 1080, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height, 1));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        const base64 = dataUrl.split(",")[1] || "";
        resolve({ dataUrl, base64, width: w, height: h });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadSlipToImgBB(base64) {
  if (!IMGBB_API_KEY || !base64) throw new Error("Missing ImgBB key or image");
  const form = new FormData();
  form.append("image", base64);
  const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`, {
    method: "POST",
    body: form
  });
  const json = await res.json();
  if (!json?.success || !json?.data?.url) throw new Error("ImgBB upload failed");
  return { url: json.data.url, deleteUrl: json.data.delete_url || "" };
}

// ==========================================================================
// 2. THAI BANK SLIP & RECEIPT PARSER (AMOUNT + DATE + TIME + DETAIL + GROUP)
// ==========================================================================
const THAI_MONTHS = {
  "ม.ค": 1, "มค": 1, "มกราคม": 1, "jan": 1, "january": 1,
  "ก.พ": 2, "กพ": 2, "กุมภาพันธ์": 2, "feb": 2, "february": 2,
  "มี.ค": 3, "มีค": 3, "มีนาคม": 3, "mar": 3, "march": 3,
  "เม.ย": 4, "เมย": 4, "เมษายน": 4, "apr": 4, "april": 4,
  "พ.ค": 5, "พค": 5, "พฤษภาคม": 5, "may": 5,
  "มิ.ย": 6, "มิย": 6, "มิถุนายน": 6, "jun": 6, "june": 6,
  "ก.ค": 7, "กค": 7, "กรกฎาคม": 7, "jul": 7, "july": 7,
  "ส.ค": 8, "สค": 8, "สิงหาคม": 8, "aug": 8, "august": 8,
  "ก.ย": 9, "กย": 9, "กันยายน": 9, "sep": 9, "sept": 9, "september": 9,
  "ต.ค": 10, "ตค": 10, "ตุลาคม": 10, "oct": 10, "october": 10,
  "พ.ย": 11, "พย": 11, "พฤศจิกายน": 11, "nov": 11, "november": 11,
  "ธ.ค": 12, "ธค": 12, "ธันวาคม": 12, "dec": 12, "december": 12
};

export const WITHDRAW_CATEGORY_KEYWORDS = {
  clean: [
    "ทำความสะอาด", "ล้างจาน", "น้ำยาล้างจาน", "ซันไลต์", "sunlight", "ฟองน้ำ", "สก๊อตช์ไบรต์",
    "ถุงขยะ", "ขยะ", "ไม้กวาด", "ไม้ถูพื้น", "น้ำยาถูพื้น", "ผงซักฟอก", "ซักผ้า", "ปรับผ้านุ่ม",
    "ล้างห้องน้ำ", "น้ำยาล้างห้องน้ำ", "เป็ดโปร", "วิกซอล", "เดทตอล", "ไฮเตอร์", "แปรงขัด",
    "ผ้าเช็ด", "detergent", "dishwash", "bleach", "trash", "clean", "mop", "broom"
  ],
  drink: [
    "น้ำดื่ม", "น้ำเปล่า", "น้ำแร่", "น้ำแข็ง", "กดน้ำ", "ตู้น้ำ", "สิงห์", "คริสตัล", "เนสท์เล่",
    "ออร่า", "น้ำอัดลม", "โค้ก", "เป๊ปซี่", "กาแฟ", "ชาเย็น", "ชานม", "นมสด", "เครื่องดื่ม",
    "โออิชิ", "อิชิตัน", "อเมซอน", "amazon", "cafe", "coffee", "water", "ice", "drink", "beverage", "milk", "soda", "tea"
  ],
  food: [
    "อาหาร", "กับข้าว", "ข้าวสาร", "ข้าว", "หมู", "ไก่", "ไข่", "ปลา", "ผัก", "ผลไม้", "ตลาด",
    "น้ำมันพืช", "น้ำปลา", "ซีอิ๊ว", "ซอส", "น้ำตาล", "เกลือ", "พริก", "กระเทียม", "เครื่องปรุง",
    "มาม่า", "บะหมี่", "ขนม", "ขนมปัง", "ก๋วยเตี๋ยว", "ส้มตำ", "หมูกระทะ", "ชาบู", "แก๊สหุงต้ม",
    "food", "rice", "egg", "pork", "chicken", "grocery", "market", "grabfood", "lineman", "kfc", "pizza", "restaurant", "bakery"
  ],
  electric: [
    "อุปกรณ์ไฟฟ้า", "ปลั๊ก", "รางปลั๊ก", "ปลั๊กพ่วง", "หลอดไฟ", "ไฟฉาย", "ถ่าน", "แบตเตอรี่",
    "สายไฟ", "สายชาร์จ", "อะแดปเตอร์", "พัดลม", "กาต้มน้ำ", "หม้อหุงข้าว", "ไมโครเวฟ", "รีโมท",
    "สวิตช์", "เบรกเกอร์", "แอร์", "led", "bulb", "plug", "cable", "charger", "battery", "electric", "adapter"
  ],
  repair: [
    "ซ่อม", "ช่าง", "ก๊อกน้ำ", "ท่อน้ำ", "ท่อ", "pvc", "พีวีซี", "กาว", "เทปพันเกลียว", "น็อต",
    "สกรู", "ตะปู", "ประแจ", "ไขควง", "สีทาบ้าน", "ลูกบิด", "กุญแจ", "กลอน", "ซิลิโคน", "ยาแนว",
    "ปั๊มน้ำ", "ฮาร์ดแวร์", "โฮมโปร", "ไทวัสดุ", "homepro", "thaiwatsadu", "global house",
    "mr.diy", "mr diy", "diy", "hardware", "repair", "fix", "plumber"
  ],
  supplies: [
    "ของใช้", "ของใช้ในบ้าน", "ทิชชู่", "กระดาษชำระ", "กระดาษทิชชู่", "สบู่", "แชมพู", "ยาสีฟัน",
    "ยาสระผม", "โฟมล้างหน้า", "ไม้แขวนเสื้อ", "กะละมัง", "ถังน้ำ", "กล่อง", "ตะกร้า", "ผ้าเช็ดตัว",
    "จาน", "ชาม", "ช้อน", "ส้อม", "มีด", "เขียง", "ยากันยุง", "สเปรย์",
    "7-eleven", "7 eleven", "เซเว่น", "cp all", "lotus", "โลตัส", "big c", "บิ๊กซี",
    "makro", "แม็คโคร", "cj", "tops", "ท็อปส์", "maxvalu", "familymart", "lawson", "tissue", "soap", "shampoo", "household"
  ]
};

const KNOWN_MERCHANT_PATTERNS = [
  { re: /7[\s-]*eleven|เซเว่น|cp\s*all/i, label: "7-Eleven" },
  { re: /lotus['’]?s|โลตัส|ek-chai/i, label: "Lotus's" },
  { re: /big\s*c|บิ๊กซี/i, label: "Big C" },
  { re: /makro|แม็คโคร|siam\s*makro/i, label: "Makro" },
  { re: /cj\s*(?:express|more|supermarket)?|ซีเจ/i, label: "CJ MORE" },
  { re: /tops|ท็อปส์|central\s*food/i, label: "Tops" },
  { re: /homepro|โฮมโปร/i, label: "HomePro" },
  { re: /mr\.?\s*diy|มิสเตอร์ดีไอวาย/i, label: "MR.DIY" },
  { re: /ไทวัสดุ|thai\s*watsadu/i, label: "ไทวัสดุ" },
  { re: /global\s*house|โกลบอลเฮ้าส์/i, label: "Global House" },
  { re: /cafe\s*amazon|คาเฟ่\s*อเมซอน/i, label: "Cafe Amazon" },
  { re: /all\s*cafe/i, label: "All Cafe" },
  { re: /grab\s*food|grab/i, label: "Grab" },
  { re: /line\s*man/i, label: "LINE MAN" },
  { re: /shopee/i, label: "Shopee" },
  { re: /lazada/i, label: "Lazada" },
  { re: /maxvalu/i, label: "MaxValu" }
];

export function classifyWithdrawCategory(rawText = "") {
  const txt = String(rawText || "").toLowerCase();
  if (!txt.trim()) return { category: "other", matchedKeyword: "", confidence: "low" };

  // Priority tie-break order: more specific categories before broad store/supplies
  const priority = ["clean", "drink", "electric", "repair", "food", "supplies"];
  let bestCat = "other";
  let bestScore = 0;
  let bestKeyword = "";

  for (const cat of priority) {
    const words = WITHDRAW_CATEGORY_KEYWORDS[cat] || [];
    let score = 0;
    let matched = "";
    for (const kw of words) {
      if (txt.includes(kw.toLowerCase())) {
        // Specific non-store keywords weigh higher than generic store names
        const isGenericStore = cat === "supplies" && /7-eleven|7 eleven|เซเว่น|cp all|lotus|โลตัส|big c|บิ๊กซี|makro|แม็คโคร|cj|tops|ท็อปส์|maxvalu/.test(kw);
        score += isGenericStore ? 1 : 3;
        if (!matched) matched = kw;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCat = cat;
      bestKeyword = matched;
    }
  }

  return {
    category: bestCat,
    matchedKeyword: bestKeyword,
    confidence: bestScore >= 3 ? "high" : bestScore > 0 ? "medium" : "low"
  };
}

function cleanSlipDetailSnippet(str = "") {
  return String(str || "")
    .replace(/^(?:บันทึก\s*ช่วยจำ|ช่วยจำ|บันทึก\s*เพิ่มเติม|หมายเหตุ|รายละเอียด)\s*[:\-–—]?\s*/i, "")
    .replace(/\b(?:xxx|x{2,})[\dx\-]+/gi, "")
    .replace(/\b\d{10,}\b/g, "")
    .replace(/^(?:[:\-–—•|>]+|\s+)+/, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, 80);
}

function isBoilerplateSlipLine(line = "") {
  const s = String(line || "").trim();
  if (!s || s.length < 2) return true;
  if (/^(?:โอนเงินสำเร็จ|ทำรายการสำเร็จ|ชำระเงินสำเร็จ|สำเร็จ|successful|completed|verified|promptpay|พร้อมเพย์|สแกนตรวจสอบ|ตรวจสอบสลิป|รหัสอ้างอิง|เลขที่รายการ|ref\.?|ค่าธรรมเนียม|fee|จำนวนเงิน|จำนวน|amount|ยอดโอน|บาท|thb|จาก|from|ไปยัง|to|บัญชี|กสิกรไทย|ไทยพาณิชย์|กรุงไทย|กรุงเทพ|กรุงศรี|ทหารไทยธนชาต|ออมสิน|kbank|scb|ktb|bbl|bay|ttb|gsb|k\+|krungthai\s*next|scb\s*easy)$/i.test(s)) {
    return true;
  }
  if (/^[\d\s,.:\/\-]+(?:บาท|thb|น\.?)?$/i.test(s)) return true;
  return false;
}

function normalizeThaiYear(yRaw) {
  let y = parseInt(yRaw, 10);
  if (!Number.isFinite(y)) return new Date().getFullYear() + 543;
  if (y < 100) y = y >= 60 ? 2500 + y : 2000 + y + 543;
  else if (y < 2400) y += 543;
  return y;
}

export function parseSlipText(rawText = "") {
  const text = String(rawText || "").replace(/\r/g, "\n");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  // 1) ดึงเวลาที่เกิด transaction (เช่น 15:04, 15:04 น., 15.04 น., เวลา 09:30:12)
  let time = "";
  const tMatch1 = text.match(/(?:เวลา\s*)?\b([01]?\d|2[0-3])\s*:\s*([0-5]\d)(?:\s*:\s*[0-5]\d)?(?:\s*น\.?)?(?!\d)/);
  if (tMatch1) {
    time = `${tMatch1[1].padStart(2, "0")}:${tMatch1[2]}`;
  } else {
    const tMatch2 = text.match(/(?:เวลา\s*)?\b([01]?\d|2[0-3])\.([0-5]\d)\s*น\.?(?!\d)/);
    if (tMatch2) time = `${tMatch2[1].padStart(2, "0")}:${tMatch2[2]}`;
  }

  // 2) ดึงวันที่ที่เกิด transaction (เช่น 3 ธ.ค. 2569, 03 ธ.ค. 69, 03/12/2569, 3 Dec 2026)
  let date = "";
  const monthKeys = Object.keys(THAI_MONTHS).sort((a, b) => b.length - a.length).map((k) => k.replace(".", "\\.?")).join("|");
  const dMatchThai = text.match(new RegExp(`\\b([0-3]?\\d)\\s*(${monthKeys})\\.?\\s*(\\d{2,4})\\b`, "i"));
  if (dMatchThai) {
    const day = parseInt(dMatchThai[1], 10);
    const mKey = dMatchThai[2].toLowerCase().replace(/\.$/, "");
    const month = THAI_MONTHS[mKey] || THAI_MONTHS[mKey.replace(/\./g, "")];
    const year = normalizeThaiYear(dMatchThai[3]);
    if (day >= 1 && day <= 31 && month) date = `${day}/${month}/${year}`;
  }
  if (!date) {
    const dMatchNum = text.match(/\b([0-3]?\d)[\/\-]([01]?\d)[\/\-](\d{2,4})\b/);
    if (dMatchNum) {
      const day = parseInt(dMatchNum[1], 10);
      const month = parseInt(dMatchNum[2], 10);
      const year = normalizeThaiYear(dMatchNum[3]);
      if (day >= 1 && day <= 31 && month >= 1 && month <= 12) date = `${day}/${month}/${year}`;
    }
  }
  const dateTime = [date, time].filter(Boolean).join(" ");

  // 3) ดึงจำนวนเงิน (กรองค่าธรรมเนียม / เงินทอน / ส่วนลด ออก)
  let amount = null;
  const ignoreAmtLineRe = /ค่าธรรมเนียม|fee|เงินทอน|change|ส่วนลด|discount|ยอดคงเหลือ|balance/i;
  const preferAmtLineRe = /จำนวนเงิน|จำนวน|ยอดโอน|ยอดชำระ|ยอดรวมสุทธิ|รวมทั้งสิ้น|ยอดสุทธิ|ยอดรวม|total|net\s*total|amount|thb|บาท/i;

  for (const line of lines) {
    if (ignoreAmtLineRe.test(line)) continue;
    if (preferAmtLineRe.test(line)) {
      const mDec = line.match(/(\d{1,3}(?:,\d{3})*\.\d{2})/);
      if (mDec) {
        const val = parseFloat(mDec[1].replace(/,/g, ""));
        if (Number.isFinite(val) && val > 0 && val < 1000000) { amount = val; break; }
      }
      const mInt = line.match(/(?:จำนวนเงิน|จำนวน|ยอดโอน|ยอดชำระ|ยอดรวม|amount|total)\s*[:\-]?\s*(\d{1,3}(?:,\d{3})*)\s*(?:บาท|thb)?/i);
      if (mInt) {
        const val = parseFloat(mInt[1].replace(/,/g, ""));
        if (Number.isFinite(val) && val > 0 && val < 1000000) { amount = val; break; }
      }
    }
  }
  if (!amount) {
    const keywordMatch = text.match(/(?:จำนวนเงิน|จำนวน|ยอดโอน|ยอดชำระ|ยอดรวม|amount|total|thb|บาท)[^\d\n]{0,16}(\d{1,3}(?:,\d{3})*(?:\.\d{2}))/i);
    if (keywordMatch) {
      const val = parseFloat(keywordMatch[1].replace(/,/g, ""));
      if (Number.isFinite(val) && val > 0 && val < 1000000) amount = val;
    }
  }
  if (!amount) {
    const candidates = [];
    for (const line of lines) {
      if (ignoreAmtLineRe.test(line)) continue;
      for (const m of line.matchAll(/\b(\d{1,3}(?:,\d{3})*\.\d{2})\b/g)) {
        const val = parseFloat(m[1].replace(/,/g, ""));
        if (Number.isFinite(val) && val > 0 && val < 1000000) candidates.push(val);
      }
    }
    if (candidates.length > 0) amount = candidates[0];
  }

  // 4) ดึงรายละเอียด / บันทึกช่วยจำ / ร้านค้า
  let memo = "";
  const memoRe = /^(?:บันทึก\s*ช่วยจำ|ช่วยจำ|บันทึก\s*เพิ่มเติม|หมายเหตุ|รายละเอียด|บันทึก|ข้อความ|memo|note|remark|description)\s*[:\-–—]?\s*(.*)$/i;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(memoRe);
    if (m) {
      const inlineVal = cleanSlipDetailSnippet(m[1] || "");
      if (inlineVal && !isBoilerplateSlipLine(inlineVal)) {
        memo = inlineVal;
        break;
      }
      if (i + 1 < lines.length) {
        const nextVal = cleanSlipDetailSnippet(lines[i + 1]);
        if (nextVal && !isBoilerplateSlipLine(nextVal)) {
          memo = nextVal;
          break;
        }
      }
    }
  }

  let merchant = "";
  for (const p of KNOWN_MERCHANT_PATTERNS) {
    if (p.re.test(text)) {
      merchant = p.label;
      break;
    }
  }
  if (!merchant) {
    const toRe = /^(?:ไปยัง|ไปยังบัญชี|ผู้รับเงิน|ชำระเงินให้|ชื่อร้าน|ร้านค้า|biller|merchant|paid\s*to)\s*[:\-–—]?\s*(.*)$/i;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(toRe);
      if (m) {
        const inlineVal = cleanSlipDetailSnippet(m[1] || "");
        if (inlineVal && !isBoilerplateSlipLine(inlineVal)) {
          merchant = inlineVal;
          break;
        }
        if (i + 1 < lines.length) {
          const nextVal = cleanSlipDetailSnippet(lines[i + 1]);
          if (nextVal && !isBoilerplateSlipLine(nextVal)) {
            merchant = nextVal;
            break;
          }
        }
      }
    }
  }

  // 5) จัดกลุ่มหมวดหมู่สำหรับเบิกกองกลาง (อิงจากรายละเอียด + ร้านค้า + ข้อความทั้งหมดในสลิป)
  const cls = classifyWithdrawCategory([memo, merchant, text].filter(Boolean).join(" "));

  let detail = "";
  if (memo && merchant && !memo.toLowerCase().includes(merchant.toLowerCase())) {
    detail = `${merchant} • ${memo}`.slice(0, 80);
  } else if (memo) {
    detail = memo;
  } else if (merchant) {
    detail = cls.matchedKeyword && !merchant.toLowerCase().includes(cls.matchedKeyword.toLowerCase())
      ? `${merchant} (${cls.matchedKeyword})`.slice(0, 80)
      : merchant;
  } else if (cls.matchedKeyword) {
    detail = cls.matchedKeyword;
  }

  return {
    amount,
    date,
    time,
    dateTime,
    memo,
    merchant,
    detail,
    category: cls.category,
    categoryConfidence: cls.confidence,
    matchedKeyword: cls.matchedKeyword,
    rawText: text
  };
}

// สแกนรอบเดียวได้ครบทั้ง amount + date + time + detail + category
export async function scanSlipAmount(dataUrl, onProgress = null) {
  const empty = {
    amount: null,
    date: "",
    time: "",
    dateTime: "",
    memo: "",
    merchant: "",
    detail: "",
    category: "other",
    categoryConfidence: "low",
    matchedKeyword: "",
    rawText: ""
  };
  if (!window.Tesseract?.recognize) {
    return empty;
  }
  try {
    const res = await window.Tesseract.recognize(dataUrl, "tha+eng", {
      logger: (m) => {
        if (onProgress && m.status === "recognizing text" && typeof m.progress === "number") {
          onProgress(Math.round(m.progress * 100));
        }
      }
    });
    return parseSlipText(res?.data?.text || "");
  } catch (_) {
    return empty;
  }
}

export const scanSlipDetails = scanSlipAmount;

// ==========================================================================
// 3. DUPLICATE SLIP FINGERPRINT (CONTENT HASH + METADATA)
// ==========================================================================
export function computeImageHash(base64 = "") {
  const str = String(base64 || "");
  if (!str) return "";
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  const step = Math.max(1, Math.floor(str.length / 4096));
  for (let i = 0; i < str.length; i += step) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 255);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `img_${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}_${str.length}`;
}

export function buildSlipFingerprint({ amount, dateStr = "", timeStr = "", note = "", imageHash = "" }) {
  if (imageHash) return `fp_${imageHash}`;
  const a = Number(amount || 0).toFixed(2);
  const d = String(dateStr).trim();
  const t = String(timeStr).trim();
  const n = String(note).trim().toLowerCase().slice(0, 40);
  return `fp_${a}_${d}_${t}_${n}`;
}

export function isDuplicateSlip(existingHashes = [], fp = "") {
  return Array.isArray(existingHashes) && Boolean(fp) && existingHashes.includes(fp);
}

// ==========================================================================
// 4. PROMPTPAY EMVCo QR GENERATOR
// ==========================================================================
function crc16Ccitt(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function tlv(tag, val) {
  return `${tag}${String(val.length).padStart(2, "0")}${val}`;
}

export function buildPromptPayPayload(promptPayId = HOUSE_PROMPTPAY_ID, amount = 0) {
  const clean = String(promptPayId || "").replace(/[^0-9]/g, "");
  let target = clean;
  if (clean.length === 10 && clean.startsWith("0")) {
    target = `0066${clean.slice(1)}`;
  }
  const accTag = target.length >= 15 ? "03" : target.length === 13 ? "02" : "01";
  const merchantInfo = tlv("00", "A000000677010111") + tlv(accTag, target);
  const amtNum = Number(amount);
  let payload =
    tlv("00", "01") +
    tlv("01", amtNum > 0 ? "12" : "11") +
    tlv("29", merchantInfo) +
    tlv("58", "TH") +
    tlv("53", "764");
  if (Number.isFinite(amtNum) && amtNum > 0) {
    payload += tlv("54", amtNum.toFixed(2));
  }
  payload += "6304";
  return payload + crc16Ccitt(payload);
}

export function renderPromptPayQr(containerEl, amount = 0, promptPayId = HOUSE_PROMPTPAY_ID) {
  if (!containerEl) return;
  containerEl.innerHTML = "";
  const payload = buildPromptPayPayload(promptPayId, amount);
  if (typeof window.QRCode === "function") {
    new window.QRCode(containerEl, {
      text: payload,
      width: 112,
      height: 112,
      correctLevel: window.QRCode.CorrectLevel.M
    });
  } else {
    containerEl.innerHTML = `<div class="text-[10px] text-slate-600 p-2">QR ไม่พร้อมใช้งาน</div>`;
  }
}
