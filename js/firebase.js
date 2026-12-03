// js/firebase.js — Connected Directly to Existing house-trak-su Realtime Database
// รองรับการดึงประวัติสลิปเดิม (payments.slips, fundDeposits, fundExpenses, fundReimbursements) และบันทึกข้อมูลใหม่ควบคู่กัน
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  onValue,
  set,
  update
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// ==========================================================================
// 1. CONFIGURATION KEYS (ใส่ค่า firebaseConfig และเบอร์พร้อมเพย์ของหมอให้ครบ)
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
export const HOUSE_PROMPTPAY_ID = "08XXXXXXXX"; // <-- ใส่เบอร์พร้อมเพย์รับเงินจริงของบ้านพัก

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

function mergeById(legacyList = [], newList = []) {
  const map = new Map();
  legacyList.forEach((item) => {
    if (item && item.id) map.set(item.id, item);
  });
  (Array.isArray(newList) ? newList : []).forEach((item) => {
    if (item && item.id) map.set(item.id, item);
  });
  return Array.from(map.values());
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
    billTransactions: [],
    weeklyTargetPerPerson: 150,
    fundDeposits: [],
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
// 3. INITIALIZE REALTIME DATABASE & MAP LEGACY + NEW DATA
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

  // 2) สถานะการจ่ายบิลรายบุคคล & สลิปจ่ายบิลเดิม
  const memberBills = structuredClone(base.memberBills);
  const legacyBillTx = [];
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
        Object.entries(p.slips).forEach(([slipId, slip]) => {
          legacyBillTx.push({
            id: slipId,
            memberId: m.id,
            amount: Number(slip.amount) || 0,
            date: slip.date || slip.slipTime || "",
            label: slip.categoryLabels || "จ่ายบิลค่าบ้าน",
            slipUrl: slip.url || ""
          });
        });
      } else if (p.slipUrl) {
        legacyBillTx.push({
          id: `legacy_bill_${m.id}`,
          memberId: m.id,
          amount: paidAmt,
          date: p.paidAt || "",
          label: "จ่ายบิลค่าบ้าน",
          slipUrl: p.slipUrl
        });
      }
    }
    if (newNode?.memberBills?.[m.id]) {
      memberBills[m.id] = { ...memberBills[m.id], ...newNode.memberBills[m.id] };
    }
  });

  const billTransactions = mergeById(legacyBillTx, newNode?.billTransactions);

  // 3) รายการโอนเข้ากองกลาง (fundDeposits) — ใช้คำนวณสถานะสัปดาห์ 1–4 อัตโนมัติ
  const legacyDeposits = Object.entries(legacyBill?.fundDeposits || {})
    .map(([id, dep]) => ({
      id,
      memberId: dep.memberId || MEMBERS[0].id,
      amount: Number(dep.amount) || 0,
      date: dep.date || dep.slipTime || "",
      note: dep.note || "โอนเข้ากองกลาง",
      purpose: dep.purpose || "general",
      slipUrl: dep.url || ""
    }))
    .filter((d) => d.amount > 0);

  const fundDeposits = mergeById(legacyDeposits, newNode?.fundDeposits);

  // 4) รายการสำรองจ่าย / ค่าใช้จ่ายจาก fundExpenses
  const legacyAdvances = Object.entries(legacyBill?.fundExpenses || {}).map(([id, exp]) => ({
    id,
    payerId: findMemberIdByName(exp.buyer),
    title: exp.name || "ค่าใช้จ่ายกองกลาง",
    amount: Number(exp.amount) || 0,
    date: exp.date || exp.slipTime || "",
    slipUrl: exp.url || "",
    splitWith: MEMBERS.map((m) => m.id)
  }));
  const advances = mergeById(legacyAdvances, newNode?.advances);

  // 5) รายการโอนคืน / เคลียร์ยอดจาก fundReimbursements
  const legacySettlements = Object.entries(legacyBill?.fundReimbursements || {}).map(([id, r]) => ({
    id,
    fromId: findMemberIdByName(r.fromMember || ""),
    toId: findMemberIdByName(r.toMember || ""),
    fromLabel: r.fromMember || "",
    toLabel: r.toMember || "",
    note: r.note || "โอนเคลียร์ยอด",
    amount: Number(r.amount) || 0,
    date: r.date || r.slipTime || "",
    slipUrl: r.url || ""
  }));
  const settlements = mergeById(legacySettlements, newNode?.settlements);

  // 6) ค่าน้ำมันจาก fuelBills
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
    billTransactions,
    weeklyTargetPerPerson: Number(newNode?.weeklyTargetPerPerson) || 150,
    fundDeposits,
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
