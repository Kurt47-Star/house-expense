// js/electric.js — Dynamic Electricity Cost Engine (Shared Base + Weight/Multiplier + Exact Satang Rounding)

export const DEFAULT_ELECTRIC_BASE_MODE = "percent"; // "percent" | "amount"
export const DEFAULT_ELECTRIC_BASE_PERCENT = 20;
export const DEFAULT_ELECTRIC_BASE_AMOUNT = 0;
export const DEFAULT_ELECTRIC_WEIGHT = 1;

export const ELECTRIC_WEIGHT_PRESETS = [
  { value: 0, label: "ไม่อยู่ (×0)", short: "×0", desc: "จ่ายเฉพาะฐานส่วนกลาง" },
  { value: 0.5, label: "ใช้น้อย (×0.5)", short: "×0.5", desc: "พัดลม / กลับบ้านบ่อย" },
  { value: 1, label: "ปกติ (×1)", short: "×1", desc: "ใช้งานมาตรฐาน" },
  { value: 1.5, label: "ใช้มาก (×1.5)", short: "×1.5", desc: "เปิดแอร์บ่อย" },
  { value: 2, label: "ใช้หนัก (×2)", short: "×2", desc: "เปิดแอร์ตลอดวัน" }
];

function round2(num) {
  const safe = Number.isFinite(Number(num)) ? Number(num) : 0;
  return Math.round(safe * 100) / 100;
}

function clamp(num, min, max) {
  return Math.min(max, Math.max(min, num));
}

function sanitizeWeight(raw) {
  if (raw === "" || raw === null || raw === undefined) return DEFAULT_ELECTRIC_WEIGHT;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return DEFAULT_ELECTRIC_WEIGHT;
  return Math.round(n * 100) / 100;
}

/**
 * Format a multiplier/weight cleanly, e.g. 1 -> "×1", 1.5 -> "×1.5", 0.25 -> "×0.25"
 */
export function formatWeight(weight) {
  const safe = sanitizeWeight(weight);
  const text = Number.isInteger(safe) ? String(safe) : String(Number(safe.toFixed(2)));
  return `×${text}`;
}

/**
 * Compute previous month key (YYYY-MM) from a given YYYY-MM string.
 */
export function getPrevMonthKey(monthKey = "") {
  const m = String(monthKey).match(/^(\d{4})-(\d{2})$/);
  if (!m) return "";
  let year = Number(m[1]);
  let month = Number(m[2]) - 1;
  if (month < 1) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * Create a clean default monthly electricity config stored per YYYY-MM.
 */
export function createDefaultElectricConfig(members = [], monthKey = "") {
  const weights = {};
  const notes = {};
  members.forEach((m) => {
    weights[m.id] = DEFAULT_ELECTRIC_WEIGHT;
    notes[m.id] = "";
  });

  return {
    monthKey: String(monthKey || ""),
    enabled: false,
    baseMode: DEFAULT_ELECTRIC_BASE_MODE,
    basePercent: DEFAULT_ELECTRIC_BASE_PERCENT,
    baseAmount: DEFAULT_ELECTRIC_BASE_AMOUNT,
    weights,
    notes,
    updatedAt: ""
  };
}

/**
 * Normalize raw config (from Firebase or UI) into a safe, complete monthly config.
 */
export function normalizeElectricConfig(rawConfig, members = [], monthKey = "") {
  const defaults = createDefaultElectricConfig(members, monthKey);
  const src = rawConfig && typeof rawConfig === "object" ? rawConfig : {};

  const baseMode = src.baseMode === "amount" ? "amount" : "percent";
  const rawPct = src.basePercent === undefined || src.basePercent === null || src.basePercent === ""
    ? defaults.basePercent
    : Number(src.basePercent);
  const basePercent = Number.isFinite(rawPct) ? round2(clamp(rawPct, 0, 100)) : defaults.basePercent;

  const rawAmt = Number(src.baseAmount);
  const baseAmount = Number.isFinite(rawAmt) ? round2(Math.max(0, rawAmt)) : defaults.baseAmount;

  const weights = {};
  const notes = {};
  members.forEach((m) => {
    const rawW = src.weights && Object.prototype.hasOwnProperty.call(src.weights, m.id)
      ? src.weights[m.id]
      : DEFAULT_ELECTRIC_WEIGHT;
    weights[m.id] = sanitizeWeight(rawW);
    notes[m.id] = typeof src.notes?.[m.id] === "string" ? src.notes[m.id].trim() : "";
  });

  return {
    monthKey: String(src.monthKey || monthKey || ""),
    enabled: Boolean(src.enabled),
    baseMode,
    basePercent,
    baseAmount,
    weights,
    notes,
    updatedAt: typeof src.updatedAt === "string" ? src.updatedAt : ""
  };
}

/**
 * Distribute integer satang across N buckets using the Largest Remainder (Hamilton) method
 * so that the sum of integer satang ALWAYS equals totalSatang exactly.
 *
 * @param {number} totalSatang Non-negative integer satang total
 * @param {number[]} exactSatangList Non-negative exact unrounded satang per item
 * @param {number[]} tieWeights Optional tie-breaker values (higher wins first on identical remainder)
 * @returns {{ satangList: number[], addedFlags: number[] }}
 */
export function distributeSatangHamilton(totalSatang, exactSatangList = [], tieWeights = []) {
  const n = exactSatangList.length;
  const target = Math.max(0, Math.round(Number(totalSatang) || 0));

  if (n === 0) {
    return { satangList: [], addedFlags: [] };
  }
  if (target === 0) {
    return { satangList: new Array(n).fill(0), addedFlags: new Array(n).fill(0) };
  }

  const sanitized = exactSatangList.map((v) => Math.max(0, Number.isFinite(v) ? v : 0));
  const floors = sanitized.map((v) => Math.floor(v));
  const remainders = sanitized.map((v, idx) => v - floors[idx]);

  let floorSum = floors.reduce((s, x) => s + x, 0);
  let deficit = target - floorSum;

  const satangList = [...floors];
  const addedFlags = new Array(n).fill(0);

  if (deficit > 0) {
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
      const remDiff = remainders[b] - remainders[a];
      if (Math.abs(remDiff) > 1e-12) return remDiff;
      const wA = Number(tieWeights[a]) || 0;
      const wB = Number(tieWeights[b]) || 0;
      if (Math.abs(wB - wA) > 1e-12) return wB - wA;
      return a - b;
    });

    for (let k = 0; k < deficit; k++) {
      const idx = order[k % n];
      satangList[idx] += 1;
      addedFlags[idx] += 1;
    }
  } else if (deficit < 0) {
    // Defensive guard against rare floating-point overshoot
    const surplus = Math.abs(deficit);
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
      const remDiff = remainders[a] - remainders[b];
      if (Math.abs(remDiff) > 1e-12) return remDiff;
      return b - a;
    });

    let remaining = surplus;
    for (let k = 0; k < order.length && remaining > 0; k++) {
      const idx = order[k];
      if (satangList[idx] > 0) {
        satangList[idx] -= 1;
        addedFlags[idx] -= 1;
        remaining -= 1;
      }
    }
  }

  return { satangList, addedFlags };
}

/**
 * Calculate electricity shares for all members.
 *
 * When config.enabled === false:
 *   Splits totalElectric equally with exact satang rounding so sum === totalElectric.
 *
 * When config.enabled === true:
 *   1) Shared Base (ฐานส่วนกลาง): split equally among all members.
 *      - baseMode === "amount": min(totalBill, baseAmount)
 *      - baseMode === "percent": totalBill * (basePercent / 100)
 *   2) Variable Pool (ส่วนแปรผัน): totalBill - sharedBaseTotal
 *      - Split proportionally by each member's Weight / Multiplier.
 *      - If all weights are 0, falls back to equal split so no satang is lost.
 *   3) Exact Satang Rounding (Largest Remainder / Hamilton):
 *      - Rounds each member's total share to 0.01 THB so sum(shares) === totalBill exactly.
 */
export function calculateElectricSplit(totalElectric, rawConfig, members = [], monthKey = "") {
  const safeMembers = Array.isArray(members) ? members : [];
  const count = safeMembers.length;
  const config = normalizeElectricConfig(rawConfig, safeMembers, monthKey);
  const totalSatang = Math.max(0, Math.round((Number(totalElectric) || 0) * 100));
  const totalBill = totalSatang / 100;
  const equalShare = count > 0 ? round2(totalBill / count) : 0;

  if (count === 0) {
    return {
      enabled: config.enabled,
      monthKey: config.monthKey,
      config,
      totalBill,
      totalSatang,
      sharedBaseTotal: 0,
      variableTotal: 0,
      effectiveBasePercent: 0,
      totalWeight: 0,
      allWeightsZero: false,
      shares: [],
      byMember: {},
      sumAllocated: 0,
      isExactMatch: totalSatang === 0,
      minShare: 0,
      maxShare: 0,
      equalShare: 0
    };
  }

  // Disabled mode: clean equal split with exact satang distribution
  if (!config.enabled) {
    const exactPerMember = totalSatang / count;
    const exactList = safeMembers.map(() => exactPerMember);
    const { satangList, addedFlags } = distributeSatangHamilton(totalSatang, exactList);

    const shares = safeMembers.map((m, idx) => {
      const satang = satangList[idx];
      const amount = satang / 100;
      const rawAmount = exactPerMember / 100;
      return {
        memberId: m.id,
        member: m,
        weight: 1,
        weightRatio: 1 / count,
        baseAmount: amount,
        variableAmount: 0,
        rawAmount,
        amount,
        satang,
        roundingDiff: Math.round((amount - rawAmount) * 10000) / 10000,
        roundingSatangApplied: addedFlags[idx],
        percentOfBill: totalSatang > 0 ? round2((satang / totalSatang) * 100) : 0,
        note: config.notes[m.id] || ""
      };
    });

    const byMember = Object.fromEntries(shares.map((s) => [s.memberId, s]));
    const allocatedSatang = shares.reduce((sum, s) => sum + s.satang, 0);
    const amounts = shares.map((s) => s.amount);

    return {
      enabled: false,
      monthKey: config.monthKey,
      config,
      totalBill,
      totalSatang,
      sharedBaseTotal: totalBill,
      variableTotal: 0,
      effectiveBasePercent: totalSatang > 0 ? 100 : 0,
      totalWeight: count,
      allWeightsZero: false,
      shares,
      byMember,
      sumAllocated: allocatedSatang / 100,
      isExactMatch: allocatedSatang === totalSatang,
      minShare: Math.min(...amounts),
      maxShare: Math.max(...amounts),
      equalShare
    };
  }

  // Dynamic mode enabled: Shared Base + Variable Pool by Weight
  let sharedBaseSatang = 0;
  if (totalSatang > 0) {
    if (config.baseMode === "amount") {
      sharedBaseSatang = clamp(Math.round(config.baseAmount * 100), 0, totalSatang);
    } else {
      sharedBaseSatang = clamp(Math.round(totalSatang * (config.basePercent / 100)), 0, totalSatang);
    }
  }
  const variableSatang = totalSatang - sharedBaseSatang;

  const memberWeights = safeMembers.map((m) => sanitizeWeight(config.weights[m.id]));
  const totalWeight = Math.round(memberWeights.reduce((sum, w) => sum + w, 0) * 100) / 100;
  const allWeightsZero = totalWeight <= 0;

  const baseExactPerMember = sharedBaseSatang / count;
  const exactTotalList = safeMembers.map((_, idx) => {
    const varRatio = allWeightsZero ? 1 / count : memberWeights[idx] / totalWeight;
    const varExact = variableSatang * varRatio;
    return baseExactPerMember + varExact;
  });

  const { satangList, addedFlags } = distributeSatangHamilton(totalSatang, exactTotalList, memberWeights);

  const shares = safeMembers.map((m, idx) => {
    const weight = memberWeights[idx];
    const weightRatio = allWeightsZero ? 1 / count : weight / totalWeight;
    const satang = satangList[idx];
    const amount = satang / 100;
    const rawAmount = exactTotalList[idx] / 100;

    // Split member's final satang into non-negative baseAmount + variableAmount === amount
    let baseDisplaySatang;
    let varDisplaySatang;
    if (!allWeightsZero && weight === 0) {
      baseDisplaySatang = satang;
      varDisplaySatang = 0;
    } else {
      baseDisplaySatang = Math.min(satang, Math.round(baseExactPerMember));
      varDisplaySatang = satang - baseDisplaySatang;
    }

    return {
      memberId: m.id,
      member: m,
      weight,
      weightRatio,
      baseAmount: baseDisplaySatang / 100,
      variableAmount: varDisplaySatang / 100,
      rawAmount,
      amount,
      satang,
      roundingDiff: Math.round((amount - rawAmount) * 10000) / 10000,
      roundingSatangApplied: addedFlags[idx],
      percentOfBill: totalSatang > 0 ? round2((satang / totalSatang) * 100) : 0,
      note: config.notes[m.id] || ""
    };
  });

  const byMember = Object.fromEntries(shares.map((s) => [s.memberId, s]));
  const allocatedSatang = shares.reduce((sum, s) => sum + s.satang, 0);
  const amounts = shares.map((s) => s.amount);

  return {
    enabled: true,
    monthKey: config.monthKey,
    config,
    totalBill,
    totalSatang,
    sharedBaseTotal: sharedBaseSatang / 100,
    variableTotal: variableSatang / 100,
    effectiveBasePercent: totalSatang > 0 ? round2((sharedBaseSatang / totalSatang) * 100) : config.basePercent,
    totalWeight,
    allWeightsZero,
    shares,
    byMember,
    sumAllocated: allocatedSatang / 100,
    isExactMatch: allocatedSatang === totalSatang,
    minShare: Math.min(...amounts),
    maxShare: Math.max(...amounts),
    equalShare
  };
}
