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

export function createDefaultGlobalData() {
  const stats = {};
  MEMBERS.forEach((m) => {
    stats[m.id] = createDefaultMemberStat();
  });
  return {
    routines: DEFAULT_ROUTINES,
    stats,
    bankInfo: {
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

  const billSlips = Array.isArray(newNode?.billSlips) && newNode.billSlips.length > 0
    ? newNode.billSlips
    : legacyBillSlips;

  // 3) ยอดโอนเข้ากองกลางจริง (fundDeposits)
  const legacyDeposits = Object.entries(legacyBill?.fundDeposits || {})
    .map(([id, dep]) => ({
      id,
      memberId: dep.memberId || findMemberIdByName(dep.note || ""),
      amount: Number(dep.amount) || 0,
      date: dep.date || "",
      slipTime: dep.slipTime || "",
      note: dep.note || "โอนเข้ากองกลาง",
      purpose: dep.purpose || "general",
      url: dep.url || ""
    }))
    .filter((d) => d.amount > 0);

  const fundDeposits = Array.isArray(newNode?.fundDeposits) && newNode.fundDeposits.length > 0
    ? newNode.fundDeposits
    : legacyDeposits;

  const weeklyTargetPerPerson = Number(newNode?.weeklyTargetPerPerson) || 150;
  const weeklyFund = structuredClone(base.weeklyFund);
  const depositSumByMember = {};
  fundDeposits.forEach((d) => {
    if (d.purpose === "settle") return;
    depositSumByMember[d.memberId] = (depositSumByMember[d.memberId] || 0) + (Number(d.amount) || 0);
  });
  MEMBERS.forEach((m) => {
    const totalDep = depositSumByMember[m.id] || 0;
    const weeksCovered = weeklyTargetPerPerson > 0 ? Math.floor(totalDep / weeklyTargetPerPerson) : 0;
    for (let i = 1; i <= Math.min(4, weeksCovered); i++) {
      weeklyFund[`w${i}`][m.id] = true;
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
  const advances = Array.isArray(newNode?.advances) && newNode.advances.length > 0
    ? newNode.advances
    : legacyAdvances;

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
  const settlements = Array.isArray(newNode?.settlements) && newNode.settlements.length > 0
    ? newNode.settlements
    : legacySettlements;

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

  if (newNode?.fuel && Number(newNode.fuel.totalCost) > 0 && !newNode?.fuelRounds?.["1"] && !legacyFuelRounds["1"]) {
    legacyFuelRounds["1"] = {
      weekNum: 1,
      totalAmount: Number(newNode.fuel.totalCost) || 0,
      note: "เติมน้ำมันประจำสัปดาห์",
      completed: Boolean(newNode.fuel.isFilled),
      paidMembers: {}
    };
  }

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
    weeklyFund,
    fundDeposits,
    fundWithdrawals: Array.isArray(newNode?.fundWithdrawals) ? newNode.fundWithdrawals : [],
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
    slipHashes: Array.isArray(newNode?.slipHashes) ? newNode.slipHashes : []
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
      bankInfo: { ...base.bankInfo, ...(raw.bankInfo || {}) }
    });
  });
  return () => unsub();
}

export async function updateMonthField(monthKey, partialData) {
  await update(ref(db, `house_months/${monthKey}`), partialData);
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
