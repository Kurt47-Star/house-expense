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
// 2. THAI BANK SLIP PARSER (AMOUNT + DATE + TIME)
// ==========================================================================
const THAI_MONTHS = {
  "ม.ค": 1, "มค": 1, "มกราคม": 1, "jan": 1,
  "ก.พ": 2, "กพ": 2, "กุมภาพันธ์": 2, "feb": 2,
  "มี.ค": 3, "มีค": 3, "มีนาคม": 3, "mar": 3,
  "เม.ย": 4, "เมย": 4, "เมษายน": 4, "apr": 4,
  "พ.ค": 5, "พค": 5, "พฤษภาคม": 5, "may": 5,
  "มิ.ย": 6, "มิย": 6, "มิถุนายน": 6, "jun": 6,
  "ก.ค": 7, "กค": 7, "กรกฎาคม": 7, "jul": 7,
  "ส.ค": 8, "สค": 8, "สิงหาคม": 8, "aug": 8,
  "ก.ย": 9, "กย": 9, "กันยายน": 9, "sep": 9,
  "ต.ค": 10, "ตค": 10, "ตุลาคม": 10, "oct": 10,
  "พ.ย": 11, "พย": 11, "พฤศจิกายน": 11, "nov": 11,
  "ธ.ค": 12, "ธค": 12, "ธันวาคม": 12, "dec": 12
};

function normalizeThaiYear(yRaw) {
  let y = parseInt(yRaw, 10);
  if (!Number.isFinite(y)) return new Date().getFullYear() + 543;
  if (y < 100) y = y >= 60 ? 2500 + y : 2000 + y + 543;
  else if (y < 2400) y += 543;
  return y;
}

export function parseSlipText(rawText = "") {
  const text = String(rawText || "").replace(/\r/g, "\n");

  // 1) ดึงเวลาโอน (เช่น 15:04, 15:04 น., 15.04 น., 09:30:12)
  let time = "";
  const tMatch1 = text.match(/\b([01]?\d|2[0-3])\s*:\s*([0-5]\d)(?:\s*:\s*[0-5]\d)?\b/);
  if (tMatch1) {
    time = `${tMatch1[1].padStart(2, "0")}:${tMatch1[2]}`;
  } else {
    const tMatch2 = text.match(/\b([01]?\d|2[0-3])\.([0-5]\d)\s*(?:น\.?|น)\b/);
    if (tMatch2) time = `${tMatch2[1].padStart(2, "0")}:${tMatch2[2]}`;
  }

  // 2) ดึงวันที่โอน (เช่น 3 ธ.ค. 2569, 03 ธ.ค. 69, 03/12/2569, 3 Dec 2026)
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

  // 3) ดึงจำนวนเงิน (กรองค่าธรรมเนียม 0.00 ออก และเน้นตัวเลขที่มีทศนิยม 2 ตำแหน่ง)
  let amount = null;
  const keywordMatch = text.match(/(?:จำนวนเงิน|จำนวน|ยอดโอน|amount|thb|บาท)[^\d\n]{0,16}(\d{1,3}(?:,\d{3})*(?:\.\d{2}))/i);
  if (keywordMatch) {
    const val = parseFloat(keywordMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) amount = val;
  }
  if (!amount) {
    const allDecimals = [...text.matchAll(/\b(\d{1,3}(?:,\d{3})*\.\d{2})\b/g)]
      .map((m) => parseFloat(m[1].replace(/,/g, "")))
      .filter((v) => Number.isFinite(v) && v > 0 && v < 1000000);
    if (allDecimals.length > 0) amount = allDecimals[0];
  }

  return { amount, date, time, rawText: text };
}

// สแกนรอบเดียวได้ครบทั้ง amount + date + time (รองรับชื่อฟังก์ชันเดิม scanSlipAmount)
export async function scanSlipAmount(dataUrl, onProgress = null) {
  if (!window.Tesseract?.recognize) {
    return { amount: null, date: "", time: "", rawText: "" };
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
    return { amount: null, date: "", time: "", rawText: "" };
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
