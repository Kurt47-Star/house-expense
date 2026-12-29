// js/firebase.js — Realtime Database Adapter (Real Bank, Weekly Fuel, Deposits, Withdrawals, Rollover & Slips)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  onValue,
  get,
  set,
  update
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {
  createDefaultElectricConfig,
  normalizeElectricConfig
} from "./electric.js";

// ==========================================================================
// 1. CONFIGURATION KEYS (ใส่ค่า firebaseConfig ของหมอให้ครบ)
// ==========================================================================
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  databaseURL: "https://house-trak-su-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

export const IMGBB_API_KEY = "bd7dc05ae26eb1197566f5afe786bff8";
export const HOUSE_PROMPTPAY_ID = "0927472328";

// ==========================================================================
// 2. MEMBERS (ใช้รหัส ID จริงจาก Realtime Database เดิม)
// ==========================================================================
export const MEMBERS = [
  { id: "-P1n7pq3YeCWElLjTqjD", name: "เกอร์", emoji: "🔋" },
  { id: "m_1791570212044", name: "น้องฟ้าคนงาม", emoji: "⚡️" },
  { id: "-P1n7sf5duaF-f3soyf9", name: "แพรวา", emoji: "🐨" },
  { id: "-P1n7twLsaJuvdVirlwh", name: "แพรว", emoji: "💜" }
];

export const DEFAULT_ROUTINES = [
  {
    id: "r_trash",
    title: "เอาขยะออกไปทิ้ง",
    icon: "🗑️",
    dayOfWeek: 2,
    queue: ["-P1n7sf5duaF-f3soyf9", "-P1n7pq3YeCWElLjTqjD", "-P1n7twLsaJuvdVirlwh", "m_1791570212044"],
    currentIndex: 0,
    doneThisWeek: false
  },
  {
    id: "r_water",
    title: "เช็กน้ำดื่มส่วนกลาง",
    icon: "💧",
    dayOfWeek: 5,
    queue: ["-P1n7pq3YeCWElLjTqjD", "m_1791570212044", "-P1n7sf5duaF-f3soyf9", "-P1n7twLsaJuvdVirlwh"],
    currentIndex: 0,
    doneThisWeek: false
  }
];

function findMemberIdByName(rawName = "") {
  const txt = String(rawName);
  if (txt.includes("ฟ้า")) return "m_1791570212044";
  if (txt.includes("แพรวา")) return "-P1n7sf5duaF-f3soyf9";
  if (txt.includes("แพรว")) return "-P1n7twLsaJuvdVirlwh";
  if (txt.includes("เกอร์") || txt.includes("วัชรพงษ์")) return "-P1n7pq3YeCWElLjTqjD";
  return MEMBERS[0].id;
}

export function createDefaultMemberStat() {
  return {
    fastPay: 0,
    fullBill: 0,
    advanceCount: 0,
    dutyDone: 0,
    fuelPaid: 0,
    totalSlips: 0
  };
}

export function createDefaultMonthData(monthKey) {
  const memberBills = {};
  const fuelParticipants = {};
  MEMBERS.forEach((m) => {
    memberBills[m.id] = { rent: false, water: false, electric: false, internet: false };
    fuelParticipants[m.id] = true;
  });

  return {
    monthKey,
    bills: { rent: 0, water: 0, electric: 0, internet: 0 },
    memberBills,
    billSlips: [],
    weeklyTargetPerPerson: 150,
    weeklyFund: { w1: {}, w2: {}, w3: {}, w4: {} },
    fundDeposits: [],
    fundWithdrawals: [],
    internetRollover: { enabled: false, prevAmount: 0, currentAmount: 0, prevLabel: "พ.ย.", dueDay: 28 },
    electricConfig: createDefaultElectricConfig(MEMBERS, monthKey),
    vendorPayouts: {
      rent: { paid: false, amount: 0, date: "", time: "", slipUrl: "" },
      water: { paid: false, amount: 0, date: "", time: "", slipUrl: "" },
      electric: { paid: false, amount: 0, date: "", time: "", slipUrl: "" },
      internet: { paid: false, amount: 0, date: "", time: "", slipUrl: "" }
    },
    fuel: { totalCost: 0, participants: fuelParticipants, isFilled: false },
    fuelRounds: {},
    advances: [],
    settlements: [],
    slipHashes: []
  };
}

export const DEFAULT_BILL_DUE_DAYS = {
  rent: 5,
  water: 15,
  electric: 15,
  internet: 28
};

export function createDefaultGlobalData() {
  const stats = {};
  MEMBERS.forEach((m) => {
    stats[m.id] = createDefaultMemberStat();
  });
  return {
    routines: DEFAULT_ROUTINES,
    stats,
    billDueDays: { ...DEFAULT_BILL_DUE_DAYS },
    bankInfo: {
      promptPayId: HOUSE_PROMPTPAY_ID,
      landlordName: "นางอุษณีย์ คูสกุลรัตน์",
      landlordBank: "กรุงศรี",
      landlordAccount: "1710006477",
      aisFibreId: "8807187389"
    }
  };
}

// ==========================================================================
// 3. INITIALIZE REALTIME DATABASE & MAP LEGACY DATA + WEEKLY FUEL ROUNDS
// ==========================================================================
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

function mapLegacyMonthData(monthKey, legacyBill = {}, newNode = {}) {
  const base = createDefaultMonthData(monthKey);
  const items = legacyBill?.items || {};

  // 1) ยอดบิล 4 หมวด
  const bills = {
    rent: Number(newNode?.bills?.rent ?? items.c_rent ?? legacyBill?.rent ?? 0) || 0,
    water: Number(newNode?.bills?.water ?? items.c_water ?? legacyBill?.water ?? 0) || 0,
    electric: Number(newNode?.bills?.electric ?? items.c_electric ?? legacyBill?.electricDirect ?? 0) || 0,
    internet: Number(newNode?.bills?.internet ?? items.c_other ?? legacyBill?.other ?? 0) || 0
  };

  // 2) สถานะจ่ายบิลรายบุคคล + สลิปจ่ายบิลเดิม
  const memberBills = structuredClone(base.memberBills);
  const legacyBillSlips = [];
  const legacyPayments = legacyBill?.payments || {};

  MEMBERS.forEach((m) => {
    const p = legacyPayments[m.id];
    if (p) {
      const cats = p.paidCategories || {};
      const paidAmt = Number(p.paidAmount) || 0;
      memberBills[m.id] = {
        rent: Boolean(cats.c_rent || p.paid || (bills.rent > 0 && paidAmt >= bills.rent / MEMBERS.length)),
        water: Boolean(cats.c_water || p.paid),
        electric: Boolean(cats.c_electric || p.paid),
        internet: Boolean(cats.c_other || p.paid)
      };

      if (p.slips && typeof p.slips === "object") {
        Object.entries(p.slips).forEach(([sid, s]) => {
          legacyBillSlips.push({
            id: sid,
            memberId: m.id,
            amount: Number(s.amount) || 0,
            categories: Array.isArray(s.categoryIds) ? s.categoryIds : [],
            label: s.categoryLabels || "จ่ายค่าบ้าน",
            date: s.date || "",
            slipTime: s.slipTime || "",
            url: s.url || ""
          });
        });
      } else if (p.slipUrl || paidAmt > 0) {
        legacyBillSlips.push({
          id: `legacy_pay_${m.id}`,
          memberId: m.id,
          amount: paidAmt,
          categories: [],
          label: "จ่ายค่าบ้าน",
          date: p.paidAt || "",
          slipTime: p.lastUpdated || "",
          url: p.slipUrl || ""
        });
      }
    }
    if (newNode?.memberBills?.[m.id]) {
      memberBills[m.id] = { ...memberBills[m.id], ...newNode.memberBills[m.id] };
    }
  });

  const toList = (val) => {
    if (Array.isArray(val)) return val.filter(Boolean);
    if (val && typeof val === "object") {
      return Object.entries(val)
        .map(([k, v]) => (v && typeof v === "object" ? { id: v.id || k, ...v } : null))
        .filter(Boolean);
    }
    return [];
  };

  const billSlipsNew = toList(newNode?.billSlips);
  const billSlips = billSlipsNew.length > 0 ? billSlipsNew : legacyBillSlips;

  // 3) ยอดโอนเข้ากองกลางจริง (fundDeposits — รองรับทั้ง Array/Object และหลายสลิปต่อรายการ)
  const legacyDeposits = Object.entries(legacyBill?.fundDeposits || {})
    .map(([id, dep]) => normalizeFundDepositItem(dep, id))
    .filter((d) => !d._empty && d.amount > 0);

  const newDepositsRaw = toList(newNode?.fundDeposits);
  const hasNewDeposits = newDepositsRaw.length > 0;
  const fundDeposits = hasNewDeposits
    ? newDepositsRaw.map((d, i) => normalizeFundDepositItem(d, d.id || `fd_${i}`))
    : legacyDeposits;

  const weeklyTargetPerPerson = Number(newNode?.weeklyTargetPerPerson) || 150;
  const rawTargets = newNode?.weeklyTargets || {};
  const pickTarget = (k) => {
    const v = rawTargets?.[k];
    if (v === undefined || v === null || v === "") return Math.round(weeklyTargetPerPerson * 100) / 100;
    const num = Number(v);
    return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : Math.round(weeklyTargetPerPerson * 100) / 100;
  };
  const weeklyTargets = {
    w1: pickTarget("w1"),
    w2: pickTarget("w2"),
    w3: pickTarget("w3"),
    w4: pickTarget("w4")
  };
  const weeklyFund = structuredClone(base.weeklyFund);
  const depositSumByMember = {};
  fundDeposits.forEach((d) => {
    if (d._empty || d.purpose === "settle") return;
    depositSumByMember[d.memberId] = (depositSumByMember[d.memberId] || 0) + (Number(d.amount) || 0);
  });
  MEMBERS.forEach((m) => {
    const totalDep = Math.round((depositSumByMember[m.id] || 0) * 100) / 100;
    let cumTarget = 0;
    for (let i = 1; i <= 4; i++) {
      cumTarget = Math.round((cumTarget + weeklyTargets[`w${i}`]) * 100) / 100;
      if (totalDep >= cumTarget) {
        weeklyFund[`w${i}`][m.id] = true;
      }
    }
  });

  // 4) รายการสำรองจ่าย (fundExpenses)
  const legacyAdvances = Object.entries(legacyBill?.fundExpenses || {}).map(([id, exp]) => ({
    id,
    payerId: findMemberIdByName(exp.buyer),
    title: exp.name || "รายการกองกลาง",
    amount: Number(exp.amount) || 0,
    date: exp.date || "",
    slipTime: exp.slipTime || "",
    slipUrl: exp.url || "",
    splitWith: MEMBERS.map((m) => m.id)
  }));
  const newAdvances = toList(newNode?.advances);
  const advances = newAdvances.length > 0 ? newAdvances : legacyAdvances;

  // 5) รายการโอนคืน (fundReimbursements)
  const legacySettlements = Object.entries(legacyBill?.fundReimbursements || {}).map(([id, r]) => ({
    id,
    fromId: r.fromMember === "กองกลาง" ? "fund" : findMemberIdByName(r.fromMember || ""),
    toId: findMemberIdByName(r.toMember || ""),
    amount: Number(r.amount) || 0,
    date: r.date || "",
    slipTime: r.slipTime || "",
    note: r.note || "โอนคืนยอดสำรองจ่าย",
    slipUrl: r.url || ""
  }));
  const newSettlements = toList(newNode?.settlements);
  const settlements = newSettlements.length > 0 ? newSettlements : (newAdvances.length > 0 ? [] : legacySettlements);

  // 6) ค่าน้ำมันรายสัปดาห์
  const legacyFuelRounds = {};
  const fuelList = Object.values(legacyBill?.fuelBills || {});
  fuelList.forEach((fb, idx) => {
    const matchWk = String(fb.title || "").match(/(\d+)/);
    const wkNum = matchWk ? Math.min(4, Math.max(1, Number(matchWk[1]))) : Math.min(4, idx + 1);
    const paidMembers = {};
    Object.entries(fb.payments || {}).forEach(([mid, p]) => {
      const paidAmt = Number(p?.paidAmount) || 0;
      if (paidAmt > 0) {
        const firstSlip = Object.values(p.slips || {})[0] || {};
        paidMembers[mid] = {
          paid: true,
          amount: paidAmt,
          date: firstSlip.date || "",
          slipUrl: firstSlip.url || ""
        };
      }
    });
    legacyFuelRounds[String(wkNum)] = {
      weekNum: wkNum,
      totalAmount: Number(fb.totalAmount) || 0,
      note: fb.note || "เติมน้ำมันประจำสัปดาห์",
      completed: Boolean(fb.completed),
      paidMembers
    };
  });

  const fuelRounds = {
    ...legacyFuelRounds,
    ...(newNode?.fuelRounds && typeof newNode.fuelRounds === "object" ? newNode.fuelRounds : {})
  };

  let fuel = structuredClone(base.fuel);
  if (newNode?.fuel) fuel = { ...fuel, ...newNode.fuel };

  return {
    ...base,
    bills,
    memberBills,
    billSlips,
    weeklyTargetPerPerson,
    weeklyTargets,
    weeklyFund,
    fundDeposits,
    fundWithdrawals: toList(newNode?.fundWithdrawals).map((w, i) => normalizeFundWithdrawalItem(w, w?.id || `fw_${i}`)),
    internetRollover: newNode?.internetRollover || {
      enabled: false,
      prevAmount: 0,
      currentAmount: bills.internet,
      prevLabel: "พ.ย.",
      dueDay: 28
    },
    electricConfig: normalizeElectricConfig(newNode?.electricConfig, MEMBERS, monthKey),
    vendorPayouts: {
      ...base.vendorPayouts,
      ...(newNode?.vendorPayouts || {})
    },
    fuel,
    fuelRounds,
    advances,
    settlements,
    slipHashes: Array.isArray(newNode?.slipHashes)
      ? newNode.slipHashes
      : (newNode?.slipHashes && typeof newNode.slipHashes === "object" ? Object.values(newNode.slipHashes) : [])
  };
}

function normalizeSlipEntries(rawSlipsInput, fallbackUrl = "", fallbackMeta = {}) {
  const rawSlips = Array.isArray(rawSlipsInput)
    ? rawSlipsInput
    : (rawSlipsInput && typeof rawSlipsInput === "object" ? Object.values(rawSlipsInput) : []);

  const slips = [];
  const seenUrls = new Set();
  rawSlips.forEach((s) => {
    const u = typeof s === "string" ? s : (s?.url || s?.slipUrl || "");
    if (!u || seenUrls.has(u)) return;
    seenUrls.add(u);
    slips.push({
      url: u,
      date: (typeof s === "object" && s?.date) || fallbackMeta.date || "",
      slipTime: (typeof s === "object" && s?.slipTime) || fallbackMeta.slipTime || "",
      amount: (typeof s === "object" && Number(s?.amount)) || 0,
      imageHash: (typeof s === "object" && s?.imageHash) || "",
      detail: (typeof s === "object" && s?.detail) || fallbackMeta.detail || "",
      category: (typeof s === "object" && s?.category) || fallbackMeta.category || ""
    });
  });

  if (fallbackUrl && !seenUrls.has(fallbackUrl)) {
    slips.unshift({
      url: fallbackUrl,
      date: fallbackMeta.date || "",
      slipTime: fallbackMeta.slipTime || "",
      amount: Number(fallbackMeta.amount) || 0,
      imageHash: fallbackMeta.imageHash || "",
      detail: fallbackMeta.detail || "",
      category: fallbackMeta.category || ""
    });
  }
  return slips;
}

function normalizeFundDepositItem(dep = {}, fallbackId = "") {
  if (!dep || typeof dep !== "object") {
    return { id: fallbackId || "_empty", amount: 0, _empty: true };
  }
  if (dep._empty) {
    return { id: dep.id || "_empty", amount: 0, _empty: true };
  }
  const directWk = Number(dep.weekNum);
  const noteMatch = String(dep.note || "").match(/สัปดาห์\s*(?:ที่\s*)?([1-4])/);
  const weekNum = Number.isInteger(directWk) && directWk >= 1 && directWk <= 4
    ? directWk
    : (noteMatch ? Number(noteMatch[1]) : null);

  const slips = normalizeSlipEntries(dep.slips, dep.slipUrl || dep.url || "", {
    date: dep.date || "",
    slipTime: dep.slipTime || "",
    amount: Number(dep.amount) || 0,
    imageHash: dep.imageHash || "",
    detail: dep.detail || ""
  });

  const primaryUrl = slips[0]?.url || "";
  const validMemberId = MEMBERS.some((m) => m.id === dep.memberId)
    ? dep.memberId
    : findMemberIdByName(dep.note || dep.memberName || "");

  return {
    id: dep.id || fallbackId || `fd_${Date.now()}`,
    memberId: validMemberId,
    amount: Number(dep.amount) || 0,
    date: dep.date || "",
    slipTime: dep.slipTime || "",
    note: dep.note || (weekNum ? `สมทบกองกลาง สัปดาห์ ${weekNum}` : "โอนเข้ากองกลาง"),
    purpose: dep.purpose || "general",
    weekNum,
    slips,
    slipUrl: primaryUrl,
    url: primaryUrl
  };
}

function normalizeFundWithdrawalItem(w = {}, fallbackId = "") {
  if (!w || typeof w !== "object") {
    return { id: fallbackId || "_empty", amount: 0, _empty: true };
  }
  if (w._empty) {
    return { id: w.id || "_empty", amount: 0, _empty: true };
  }

  const slips = normalizeSlipEntries(w.slips, w.slipUrl || w.url || "", {
    date: w.date || "",
    slipTime: w.slipTime || "",
    amount: Number(w.slipTotal ?? w.amount) || 0,
    imageHash: w.imageHash || "",
    detail: w.summaryText || "",
    category: w.items?.[0]?.category || ""
  });
  const primaryUrl = slips[0]?.url || "";
  const validMemberId = MEMBERS.some((m) => m.id === w.memberId)
    ? w.memberId
    : findMemberIdByName(w.memberName || w.summaryText || "");

  const items = Array.isArray(w.items)
    ? w.items.filter(Boolean)
    : (w.items && typeof w.items === "object" ? Object.values(w.items).filter(Boolean) : []);

  return {
    id: w.id || fallbackId || `fw_${Date.now()}`,
    memberId: validMemberId,
    date: w.date || "",
    slipTime: w.slipTime || slips[0]?.slipTime || "",
    slipTotal: Number(w.slipTotal ?? w.amount) || 0,
    personalAmount: Number(w.personalAmount) || 0,
    personalNote: w.personalNote || "",
    amount: Number(w.amount) || 0,
    items,
    summaryText: w.summaryText || items.map((x) => x.name).filter(Boolean).join(", ") || "เบิกกองกลาง",
    slips,
    slipUrl: primaryUrl,
    url: primaryUrl
  };
}

// ==========================================================================
// 4. REALTIME SUBSCRIPTIONS & UPDATES
// ==========================================================================
export async function subscribeMonthData(monthKey, onChange) {
  const legacyRef = ref(db, `bills/${monthKey}`);
  const newRef = ref(db, `house_months/${monthKey}`);

  let latestLegacy = {};
  let latestNew = {};

  const emit = () => {
    onChange(mapLegacyMonthData(monthKey, latestLegacy, latestNew));
  };

  const unsubLegacy = onValue(legacyRef, (snap) => {
    latestLegacy = snap.exists() ? snap.val() : {};
    emit();
  });

  const unsubNew = onValue(newRef, (snap) => {
    latestNew = snap.exists() ? snap.val() : {};
    emit();
  });

  return () => {
    unsubLegacy();
    unsubNew();
  };
}

export async function subscribeAllMonthsData(onChange) {
  const legacyRootRef = ref(db, "bills");
  const newRootRef = ref(db, "house_months");

  let latestLegacyRoot = {};
  let latestNewRoot = {};

  const emit = () => {
    const keys = Array.from(
      new Set([...Object.keys(latestLegacyRoot || {}), ...Object.keys(latestNewRoot || {})])
    )
      .filter((k) => /^\d{4}-\d{2}$/.test(k))
      .sort();

    const monthsMap = {};
    keys.forEach((mk) => {
      monthsMap[mk] = mapLegacyMonthData(mk, latestLegacyRoot?.[mk] || {}, latestNewRoot?.[mk] || {});
    });
    onChange(monthsMap);
  };

  const unsubLegacy = onValue(legacyRootRef, (snap) => {
    latestLegacyRoot = snap.exists() ? snap.val() : {};
    emit();
  });

  const unsubNew = onValue(newRootRef, (snap) => {
    latestNewRoot = snap.exists() ? snap.val() : {};
    emit();
  });

  return () => {
    unsubLegacy();
    unsubNew();
  };
}

export async function subscribeHouseGlobal(onChange) {
  const settingsRef = ref(db, "house_settings");
  const unsub = onValue(settingsRef, (snap) => {
    const raw = snap.exists() ? snap.val() : {};
    const base = createDefaultGlobalData();
    const mergedStats = { ...base.stats };
    MEMBERS.forEach((m) => {
      mergedStats[m.id] = { ...createDefaultMemberStat(), ...(raw.stats?.[m.id] || {}) };
    });
    onChange({
      routines: Array.isArray(raw.routines) && raw.routines.length > 0 ? raw.routines : base.routines,
      stats: mergedStats,
      billDueDays: { ...base.billDueDays, ...(raw.billDueDays || {}) },
      bankInfo: { ...base.bankInfo, ...(raw.bankInfo || {}) }
    });
  });
  return () => unsub();
}

export async function updateMonthField(monthKey, partialData) {
  await update(ref(db, `house_months/${monthKey}`), partialData);
}

async function readFreshFundDeposits(monthKey) {
  const [newSnap, legacySnap] = await Promise.all([
    get(ref(db, `house_months/${monthKey}`)),
    get(ref(db, `bills/${monthKey}/fundDeposits`))
  ]);
  const newNode = newSnap.exists() ? newSnap.val() : {};
  const rawNew = Array.isArray(newNode?.fundDeposits)
    ? newNode.fundDeposits
    : (newNode?.fundDeposits && typeof newNode.fundDeposits === "object" ? Object.values(newNode.fundDeposits) : []);

  let deposits = [];
  if (rawNew.length > 0) {
    deposits = rawNew
      .map((d, i) => normalizeFundDepositItem(d, d?.id || `fd_${i}`))
      .filter((d) => !d._empty && (d.amount > 0 || (d.slips && d.slips.length > 0)));
  } else if (legacySnap.exists()) {
    deposits = Object.entries(legacySnap.val() || {})
      .map(([id, dep]) => normalizeFundDepositItem(dep, id))
      .filter((d) => !d._empty && (d.amount > 0 || (d.slips && d.slips.length > 0)));
  }

  const slipHashes = Array.isArray(newNode?.slipHashes)
    ? newNode.slipHashes
    : (newNode?.slipHashes && typeof newNode.slipHashes === "object" ? Object.values(newNode.slipHashes) : []);

  return { deposits, slipHashes };
}

export async function appendFundDeposit(monthKey, rawDeposit, newSlipHashes = []) {
  const { deposits, slipHashes } = await readFreshFundDeposits(monthKey);
  const normalized = normalizeFundDepositItem(rawDeposit, rawDeposit?.id || `fd_${Date.now()}`);
  const nextDeposits = [...deposits.filter((d) => d.id !== normalized.id), normalized];
  const mergedHashes = Array.from(new Set([...slipHashes, ...(newSlipHashes || []).filter(Boolean)]));
  await update(ref(db, `house_months/${monthKey}`), {
    fundDeposits: nextDeposits,
    slipHashes: mergedHashes
  });
  return { fundDeposits: nextDeposits, deposit: normalized };
}

export async function addSlipsToFundDeposit(monthKey, { memberId, weekNum, depositId = "", extraSlips = [], extraAmount = 0, date = "", newSlipHashes = [] }) {
  const { deposits, slipHashes } = await readFreshFundDeposits(monthKey);
  const cleanExtraSlips = (Array.isArray(extraSlips) ? extraSlips : [])
    .map((s) => (typeof s === "string" ? { url: s, date, slipTime: "", amount: 0 } : s))
    .filter((s) => s && s.url);

  const nextDeposits = deposits.map((d) => ({ ...d, slips: [...(d.slips || [])] }));
  let targetIdx = depositId ? nextDeposits.findIndex((d) => d.id === depositId) : -1;
  if (targetIdx === -1 && extraAmount <= 0) {
    // Prefer attaching to existing deposit of same member & weekNum
    for (let i = nextDeposits.length - 1; i >= 0; i--) {
      if (nextDeposits[i].memberId === memberId && nextDeposits[i].weekNum === weekNum && nextDeposits[i].purpose !== "settle") {
        targetIdx = i;
        break;
      }
    }
  }

  if (targetIdx !== -1 && extraAmount <= 0) {
    const target = nextDeposits[targetIdx];
    const existingUrls = new Set((target.slips || []).map((s) => s.url));
    cleanExtraSlips.forEach((s) => {
      if (!existingUrls.has(s.url)) {
        target.slips.push(s);
        existingUrls.add(s.url);
      }
    });
    target.slipUrl = target.slips[0]?.url || "";
    target.url = target.slipUrl;
    nextDeposits[targetIdx] = normalizeFundDepositItem(target, target.id);
  } else {
    const created = normalizeFundDepositItem({
      id: `fd_${Date.now()}`,
      memberId,
      amount: Math.max(0, Number(extraAmount) || 0),
      date: date || "",
      weekNum,
      note: `สมทบกองกลาง สัปดาห์ ${weekNum}`,
      purpose: "general",
      slips: cleanExtraSlips,
      slipUrl: cleanExtraSlips[0]?.url || "",
      url: cleanExtraSlips[0]?.url || ""
    });
    nextDeposits.push(created);
  }

  const mergedHashes = Array.from(new Set([...slipHashes, ...(newSlipHashes || []).filter(Boolean)]));
  await update(ref(db, `house_months/${monthKey}`), {
    fundDeposits: nextDeposits,
    slipHashes: mergedHashes
  });
  return { fundDeposits: nextDeposits };
}

export async function removeSlipFromFundDeposit(monthKey, { depositId = "", slipUrl = "" }) {
  const { deposits, slipHashes } = await readFreshFundDeposits(monthKey);
  const removedHashes = new Set();
  let removed = false;
  let removedWholeEmptyRecord = false;

  const nextDeposits = [];
  deposits.forEach((d) => {
    const isTarget = depositId ? d.id === depositId : (d.slips || []).some((s) => s.url === slipUrl);
    if (!isTarget) {
      nextDeposits.push(d);
      return;
    }
    const remainingSlips = [];
    (d.slips || []).forEach((s) => {
      if (!removed && s.url === slipUrl) {
        removed = true;
        if (s.imageHash) removedHashes.add(`fp_${s.imageHash}`);
      } else {
        remainingSlips.push(s);
      }
    });
    if (remainingSlips.length === 0 && Number(d.amount) <= 0) {
      removedWholeEmptyRecord = true;
      return;
    }
    const primaryUrl = remainingSlips[0]?.url || "";
    nextDeposits.push(
      normalizeFundDepositItem(
        { ...d, slips: remainingSlips, slipUrl: primaryUrl, url: primaryUrl },
        d.id
      )
    );
  });

  const placeholder = [{ id: "_empty", amount: 0, _empty: true }];
  const nextHashes = slipHashes.filter((h) => !removedHashes.has(h));
  await update(ref(db, `house_months/${monthKey}`), {
    fundDeposits: nextDeposits.length > 0 ? nextDeposits : placeholder,
    slipHashes: nextHashes
  });
  return { fundDeposits: nextDeposits, removed, removedWholeEmptyRecord };
}

export async function deleteFundDeposit(monthKey, depositId) {
  const { deposits, slipHashes } = await readFreshFundDeposits(monthKey);
  const removedHashes = new Set();
  const nextDeposits = deposits.filter((d) => {
    if (d.id !== depositId) return true;
    (d.slips || []).forEach((s) => {
      if (s?.imageHash) removedHashes.add(`fp_${s.imageHash}`);
    });
    return false;
  });
  const placeholder = [{ id: "_empty", amount: 0, _empty: true }];
  const nextHashes = slipHashes.filter((h) => !removedHashes.has(h));
  await update(ref(db, `house_months/${monthKey}`), {
    fundDeposits: nextDeposits.length > 0 ? nextDeposits : placeholder,
    slipHashes: nextHashes
  });
  return { fundDeposits: nextDeposits };
}

async function readFreshFundWithdrawals(monthKey) {
  const snap = await get(ref(db, `house_months/${monthKey}`));
  const newNode = snap.exists() ? snap.val() : {};
  const rawList = Array.isArray(newNode?.fundWithdrawals)
    ? newNode.fundWithdrawals
    : (newNode?.fundWithdrawals && typeof newNode.fundWithdrawals === "object" ? Object.values(newNode.fundWithdrawals) : []);
  const withdrawals = rawList
    .map((w, i) => normalizeFundWithdrawalItem(w, w?.id || `fw_${i}`))
    .filter((w) => !w._empty && (w.amount > 0 || (w.slips && w.slips.length > 0)));
  const slipHashes = Array.isArray(newNode?.slipHashes)
    ? newNode.slipHashes
    : (newNode?.slipHashes && typeof newNode.slipHashes === "object" ? Object.values(newNode.slipHashes) : []);
  return { withdrawals, slipHashes };
}

export async function appendFundWithdrawal(monthKey, rawWithdrawal, newSlipHashes = []) {
  const { withdrawals, slipHashes } = await readFreshFundWithdrawals(monthKey);
  const normalized = normalizeFundWithdrawalItem(rawWithdrawal, rawWithdrawal?.id || `fw_${Date.now()}`);
  const nextWithdrawals = [...withdrawals.filter((w) => w.id !== normalized.id), normalized];
  const mergedHashes = Array.from(new Set([...slipHashes, ...(newSlipHashes || []).filter(Boolean)]));
  await update(ref(db, `house_months/${monthKey}`), {
    fundWithdrawals: nextWithdrawals,
    slipHashes: mergedHashes
  });
  return { fundWithdrawals: nextWithdrawals, withdrawal: normalized };
}

export async function appendFundWithdrawals(monthKey, rawWithdrawals = [], newSlipHashes = []) {
  const list = Array.isArray(rawWithdrawals) ? rawWithdrawals.filter(Boolean) : [];
  if (list.length === 0) return { fundWithdrawals: [], added: [] };
  const { withdrawals, slipHashes } = await readFreshFundWithdrawals(monthKey);
  const baseTs = Date.now();
  const normalizedList = list.map((raw, idx) =>
    normalizeFundWithdrawalItem(raw, raw?.id || `fw_${baseTs}_${idx}`)
  );
  const addedIds = new Set(normalizedList.map((x) => x.id));
  const nextWithdrawals = [...withdrawals.filter((w) => !addedIds.has(w.id)), ...normalizedList];
  const mergedHashes = Array.from(new Set([...slipHashes, ...(newSlipHashes || []).filter(Boolean)]));
  await update(ref(db, `house_months/${monthKey}`), {
    fundWithdrawals: nextWithdrawals,
    slipHashes: mergedHashes
  });
  return { fundWithdrawals: nextWithdrawals, added: normalizedList };
}

export async function addSlipsToFundWithdrawal(monthKey, { withdrawalId, extraSlips = [], date = "", newSlipHashes = [] }) {
  const { withdrawals, slipHashes } = await readFreshFundWithdrawals(monthKey);
  const cleanExtraSlips = (Array.isArray(extraSlips) ? extraSlips : [])
    .map((s) => (typeof s === "string" ? { url: s, date, slipTime: "", amount: 0, imageHash: "" } : s))
    .filter((s) => s && s.url);

  const nextWithdrawals = withdrawals.map((w) => {
    if (w.id !== withdrawalId) return w;
    const slips = [...(w.slips || [])];
    const seen = new Set(slips.map((s) => s.url));
    cleanExtraSlips.forEach((s) => {
      if (!seen.has(s.url)) {
        slips.push(s);
        seen.add(s.url);
      }
    });
    const primaryUrl = slips[0]?.url || "";
    return normalizeFundWithdrawalItem({ ...w, slips, slipUrl: primaryUrl, url: primaryUrl }, w.id);
  });

  const mergedHashes = Array.from(new Set([...slipHashes, ...(newSlipHashes || []).filter(Boolean)]));
  await update(ref(db, `house_months/${monthKey}`), {
    fundWithdrawals: nextWithdrawals,
    slipHashes: mergedHashes
  });
  return { fundWithdrawals: nextWithdrawals };
}

export async function removeSlipFromFundWithdrawal(monthKey, { withdrawalId, slipUrl }) {
  const { withdrawals, slipHashes } = await readFreshFundWithdrawals(monthKey);
  const removedHashes = new Set();
  let removed = false;

  const nextWithdrawals = withdrawals.map((w) => {
    if (w.id !== withdrawalId) return w;
    const remainingSlips = [];
    (w.slips || []).forEach((s) => {
      if (!removed && s.url === slipUrl) {
        removed = true;
        if (s.imageHash) removedHashes.add(`fp_${s.imageHash}`);
      } else {
        remainingSlips.push(s);
      }
    });
    const primaryUrl = remainingSlips[0]?.url || "";
    return normalizeFundWithdrawalItem({ ...w, slips: remainingSlips, slipUrl: primaryUrl, url: primaryUrl }, w.id);
  });

  const nextHashes = slipHashes.filter((h) => !removedHashes.has(h));
  await update(ref(db, `house_months/${monthKey}`), {
    fundWithdrawals: nextWithdrawals,
    slipHashes: nextHashes
  });
  return { fundWithdrawals: nextWithdrawals, removed };
}

export async function deleteFundWithdrawal(monthKey, withdrawalId) {
  const { withdrawals, slipHashes } = await readFreshFundWithdrawals(monthKey);
  const removedHashes = new Set();
  const nextWithdrawals = withdrawals.filter((w) => {
    if (w.id !== withdrawalId) return true;
    (w.slips || []).forEach((s) => {
      if (s?.imageHash) removedHashes.add(`fp_${s.imageHash}`);
    });
    return false;
  });
  const placeholder = [{ id: "_empty", amount: 0, _empty: true }];
  const nextHashes = slipHashes.filter((h) => !removedHashes.has(h));
  await update(ref(db, `house_months/${monthKey}`), {
    fundWithdrawals: nextWithdrawals.length > 0 ? nextWithdrawals : placeholder,
    slipHashes: nextHashes
  });
  return { fundWithdrawals: nextWithdrawals };
}

export async function saveElectricConfig(monthKey, rawConfig) {
  const normalized = normalizeElectricConfig(
    { ...rawConfig, monthKey, updatedAt: new Date().toISOString() },
    MEMBERS,
    monthKey
  );
  await update(ref(db, `house_months/${monthKey}`), { electricConfig: normalized });
  return normalized;
}

export async function getMonthElectricConfig(monthKey) {
  if (!monthKey) return null;
  const snap = await get(ref(db, `house_months/${monthKey}/electricConfig`));
  if (!snap.exists()) return null;
  return normalizeElectricConfig(snap.val(), MEMBERS, monthKey);
}

export async function updateGlobalField(partialData) {
  await update(ref(db, "house_settings"), partialData);
}

export async function seedMonthIfEmpty(monthKey) {
  await set(ref(db, `house_months/${monthKey}`), createDefaultMonthData(monthKey));
}
