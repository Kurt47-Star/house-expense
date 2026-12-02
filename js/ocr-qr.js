// js/ocr-qr.js — Slip Compression, ImgBB Upload, Tesseract OCR, Duplicate Guard & PromptPay QR
import { IMGBB_API_KEY, HOUSE_PROMPTPAY_ID } from "./firebase.js";

// ==========================================================================
// 1. IMAGE COMPRESSION & IMGBB UPLOAD
// ==========================================================================
export function compressSlipImage(file, maxWidth = 1080, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        const base64 = dataUrl.split(",")[1] || "";
        resolve({ dataUrl, base64, width: canvas.width, height: canvas.height });
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function uploadSlipToImgBB(base64Image) {
  // Fallback cleanly to local preview if API key is not configured yet
  if (!IMGBB_API_KEY || IMGBB_API_KEY.startsWith("YOUR_")) {
    return {
      url: `data:image/jpeg;base64,${base64Image}`,
      isLocalFallback: true
    };
  }

  const formData = new FormData();
  formData.append("image", base64Image);

  const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`, {
    method: "POST",
    body: formData
  });
  const data = await res.json();
  if (!res.ok || !data?.success || !data?.data?.url) {
    throw new Error(data?.error?.message || "อัปโหลดรูปสลิปไม่สำเร็จ");
  }
  return { url: data.data.url, isLocalFallback: false };
}

// ==========================================================================
// 2. TESSERACT OCR AMOUNT EXTRACTION
// ==========================================================================
export async function scanSlipAmount(imageSource, onProgress) {
  if (!window.Tesseract) {
    return { amount: null, rawText: "", error: "Tesseract ยังไม่พร้อมใช้งาน" };
  }

  try {
    const result = await window.Tesseract.recognize(imageSource, "eng+tha", {
      logger: (m) => {
        if (typeof onProgress === "function" && m.status === "recognizing text") {
          onProgress(Math.round((m.progress || 0) * 100));
        }
      }
    });

    const rawText = result?.data?.text || "";
    // Match currency-like numbers such as 1,250.00 or 450.50 or 300
    const matches = rawText.match(/\b\d{1,3}(?:,\d{3})*(?:\.\d{2})\b|\b\d{2,5}\.\d{2}\b/g) || [];
    const parsedNumbers = matches
      .map((s) => parseFloat(s.replace(/,/g, "")))
      .filter((n) => Number.isFinite(n) && n > 0 && n < 200000);

    // Pick the most plausible payment total (largest reasonable decimal amount)
    const detectedAmount = parsedNumbers.length > 0 ? Math.max(...parsedNumbers) : null;

    return {
      amount: detectedAmount,
      candidates: parsedNumbers,
      rawText
    };
  } catch (err) {
    return { amount: null, rawText: "", error: err.message || "สแกนสลิปไม่สำเร็จ" };
  }
}

// ==========================================================================
// 3. DUPLICATE SLIP GUARD
// ==========================================================================
export function buildSlipFingerprint({ amount, dateStr = "", note = "" }) {
  const cleanAmt = Number(amount || 0).toFixed(2);
  const cleanDate = String(dateStr || "").trim().toLowerCase();
  const cleanNote = String(note || "").trim().toLowerCase().slice(0, 24);
  return `${cleanAmt}|${cleanDate}|${cleanNote}`;
}

export function isDuplicateSlip(slipHashes = [], fingerprint) {
  if (!fingerprint || !Array.isArray(slipHashes)) return false;
  return slipHashes.includes(fingerprint);
}

// ==========================================================================
// 4. PROMPTPAY EMVCo QR GENERATOR
// ==========================================================================
function tlv(tag, value) {
  const len = String(value.length).padStart(2, "0");
  return `${tag}${len}${value}`;
}

function crc16Ccitt(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function buildPromptPayPayload(rawId = HOUSE_PROMPTPAY_ID, amount = 0) {
  const digits = String(rawId || "").replace(/\D/g, "");
  if (!digits) return null;

  let targetValue = digits;
  let targetType = "01"; // 01 = phone (13 digits with 0066), 02 = national ID / e-wallet (13-15 digits)

  if (digits.length === 10 && digits.startsWith("0")) {
    targetValue = `0066${digits.slice(1)}`;
    targetType = "01";
  } else if (digits.length >= 13) {
    targetType = "02";
  }

  const merchantAccountInfo = tlv(
    "29",
    tlv("00", "A000000677010111") + tlv(targetType, targetValue)
  );

  const payloadFormat = tlv("00", "01");
  const pointOfInitiation = tlv("01", amount > 0 ? "12" : "11"); // 12 = dynamic amount, 11 = static
  const currencyCode = tlv("53", "764"); // THB
  const amountTag = amount > 0 ? tlv("54", Number(amount).toFixed(2)) : "";
  const countryCode = tlv("58", "TH");

  const withoutCrc = `${payloadFormat}${pointOfInitiation}${merchantAccountInfo}${currencyCode}${amountTag}${countryCode}6304`;
  const crc = crc16Ccitt(withoutCrc);
  return `${withoutCrc}${crc}`;
}

export function renderPromptPayQr(containerEl, amount = 0, rawId = HOUSE_PROMPTPAY_ID) {
  if (!containerEl) return { ok: false, payload: null };
  containerEl.innerHTML = "";

  const payload = buildPromptPayPayload(rawId, amount);
  if (!payload || !window.QRCode) {
    containerEl.innerHTML = `<div class="text-muted" style="font-size:12px;">ยังไม่ได้ตั้งค่าเบอร์พร้อมเพย์ใน js/firebase.js</div>`;
    return { ok: false, payload: null };
  }

  new window.QRCode(containerEl, {
    text: payload,
    width: 176,
    height: 176,
    correctLevel: window.QRCode.CorrectLevel.M
  });

  return { ok: true, payload };
}
