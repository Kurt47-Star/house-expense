// js/firebase.js — Connected Directly to Existing house-trak-su Realtime Database
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  onValue,
  set,
  update
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// ==========================================================================
// 1. CONFIGURATION KEYS (ใส่ค่า firebaseConfig และเบอร์พร้อมเพย์ของหมอ)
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
    weeklyTargetPerPerson: 100,
    weeklyFund: { w1: {}, w2: {}, w3: {}, w4: {} },
    fuel: { totalCost: 0, participants: fuelParticipants, isFilled: false },
    advances: [],
    settlements: [],
    slipHashes: []
  };
}

export function createDefaultGlobalData() {
  const stats = {};
  MEMBERS.forEach((m) => {
    stats[m.id] = { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 };
  });
  return { routines: DEFAULT_ROUTINES, stats };
}

// ==========================================================================
// 3. INITIALIZE REALTIME DATABASE & MAP LEGACY DATA
// ==========================================================================
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

function mapLegacyMonthData(monthKey, legacyBill = {}, newNode = {}) {
  const base = createDefaultMonthData(monthKey);
  const items = legacyBill?.items || {};

  // 1) ยอดบิล 4 หมวด (รองรับทั้ง items.c_* และฟิลด์หลัก)
  const bills = {
    rent: Number(newNode?.bills?.rent ?? items.c_rent ?? legacyBill?.rent ?? 0) || 0,
    water: Number(newNode?.bills?.water ?? items.c_water ?? legacyBill?.water ?? 0) || 0,
    electric: Number(newNode?.bills?.electric ?? items.c_electric ?? legacyBill?.electricDirect ?? 0) || 0,
    internet: Number(newNode?.bills?.internet ?? items.c_other ?? legacyBill?.other ?? 0) || 0
  };

  // 2) สถานะการจ่ายบิลรายบุคคลจาก payments
  const memberBills = structuredClone(base.memberBills);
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
    }
    if (newNode?.memberBills?.[m.id]) {
      memberBills[m.id] = { ...memberBills[m.id], ...newNode.memberBills[m.id] };
    }
  });

  // 3) กองกลางรายสัปดาห์ (แปลงจาก fundDeposits ที่ไม่ใช่ settle)
  const weeklyFund = structuredClone(base.weeklyFund);
  const depositCountByMember = {};
  Object.values(legacyBill?.fundDeposits || {}).forEach((dep) => {
    if (!dep || dep.purpose === "settle" || Number(dep.amount) <= 0) return;
    const mid = dep.memberId;
    if (!mid) return;
    depositCountByMember[mid] = (depositCountByMember[mid] || 0) + 1;
  });
  Object.entries(depositCountByMember).forEach(([mid, count]) => {
    for (let i = 1; i <= Math.min(4, count); i++) {
      weeklyFund[`w${i}`][mid] = true;
    }
  });
  if (newNode?.weeklyFund) {
    ["w1", "w2", "w3", "w4"].forEach((wk) => {
      weeklyFund[wk] = { ...weeklyFund[wk], ...(newNode.weeklyFund[wk] || {}) };
    });
  }

  // 4) รายการสำรองจ่ายจาก fundExpenses
  const legacyAdvances = Object.entries(legacyBill?.fundExpenses || {}).map(([id, exp]) => ({
    id,
    payerId: findMemberIdByName(exp.buyer),
    title: exp.name || "รายการกองกลาง",
    amount: Number(exp.amount) || 0,
    date: exp.date || "",
    slipUrl: exp.url || "",
    splitWith: MEMBERS.map((m) => m.id)
  }));
  const advances = Array.isArray(newNode?.advances) && newNode.advances.length > 0
    ? newNode.advances
    : legacyAdvances;

  // 5) รายการโอนคืนจาก fundReimbursements
  const legacySettlements = Object.entries(legacyBill?.fundReimbursements || {}).map(([id, r]) => ({
    id,
    fromId: findMemberIdByName(r.fromMember || ""),
    toId: findMemberIdByName(r.toMember || ""),
    amount: Number(r.amount) || 0,
    date: r.date || ""
  }));
  const settlements = Array.isArray(newNode?.settlements) && newNode.settlements.length > 0
    ? newNode.settlements
    : legacySettlements;

  // 6) ค่าน้ำมันจาก fuelBills (ดึงบิลล่าสุดของเดือนนั้น)
  let fuel = structuredClone(base.fuel);
  const fuelList = Object.values(legacyBill?.fuelBills || {});
  if (fuelList.length > 0) {
    const latestFuel = fuelList[fuelList.length - 1];
    const partMap = {};
    MEMBERS.forEach((m) => {
      partMap[m.id] = Array.isArray(latestFuel.participants)
        ? latestFuel.participants.includes(m.id)
        : true;
    });
    fuel = {
      totalCost: Number(latestFuel.totalAmount) || 0,
      participants: partMap,
      isFilled: Boolean(latestFuel.completed)
    };
  }
  if (newNode?.fuel) {
    fuel = { ...fuel, ...newNode.fuel };
  }

  return {
    ...base,
    bills,
    memberBills,
    weeklyTargetPerPerson: Number(newNode?.weeklyTargetPerPerson) || 100,
    weeklyFund,
    fuel,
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
    onChange({
      routines: Array.isArray(raw.routines) && raw.routines.length > 0 ? raw.routines : base.routines,
      stats: { ...base.stats, ...(raw.stats || {}) }
    });
  });
  return () => unsub();
}

export async function updateMonthField(monthKey, partialData) {
  await update(ref(db, `house_months/${monthKey}`), partialData);
}

export async function updateGlobalField(partialData) {
  await update(ref(db, "house_settings"), partialData);
}

export async function seedMonthIfEmpty(monthKey) {
  await set(ref(db, `house_months/${monthKey}`), createDefaultMonthData(monthKey));
}
