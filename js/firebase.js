// js/firebase.js — Firebase Realtime Database Adapter + Backward-Compatible House Data Mapping
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  onValue,
  set,
  update
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// ==========================================================================
// 1. CONFIGURATION KEYS (ใส่ค่าของบ้านพักให้ครบ)
// ==========================================================================
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  databaseURL: "https://house-trak-su-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

export const IMGBB_API_KEY = "bd7dc05ae26eb1197566f5afe786bff8";
export const HOUSE_PROMPTPAY_ID = "08XXXXXXXX";

// ==========================================================================
// 2. MEMBERS & DEFAULT DATA
// ==========================================================================
export const MEMBERS = [
  { id: "chocker", name: "ช็อกเกอร์", emoji: "⚡" },
  { id: "fah", name: "น้องฟ้าคนงาม", emoji: "✨" },
  { id: "praewa", name: "แพรวา", emoji: "🐨" },
  { id: "ger", name: "เกอร์", emoji: "🔋" }
];

export const DEFAULT_ROUTINES = [
  {
    id: "r_trash",
    title: "เอาขยะออกไปทิ้ง",
    icon: "🗑️",
    dayOfWeek: 2, // อังคาร
    queue: ["praewa", "ger", "chocker", "fah"],
    currentIndex: 0,
    doneThisWeek: false
  },
  {
    id: "r_water",
    title: "เช็กน้ำดื่มส่วนกลาง",
    icon: "💧",
    dayOfWeek: 5, // ศุกร์
    queue: ["chocker", "fah", "praewa", "ger"],
    currentIndex: 0,
    doneThisWeek: false
  }
];

export function createDefaultMonthData(monthKey) {
  return {
    monthKey,
    bills: {
      rent: 0,
      water: 0,
      electric: 0,
      internet: 0
    },
    memberBills: {
      chocker: { rent: false, water: false, electric: false, internet: false },
      fah: { rent: false, water: false, electric: false, internet: false },
      praewa: { rent: false, water: false, electric: false, internet: false },
      ger: { rent: false, water: false, electric: false, internet: false }
    },
    weeklyTargetPerPerson: 150,
    weeklyFund: {
      w1: {},
      w2: {},
      w3: {},
      w4: {}
    },
    fuel: {
      totalCost: 0,
      participants: {
        chocker: true,
        fah: true,
        praewa: true,
        ger: true
      },
      isFilled: false
    },
    advances: [],
    settlements: [],
    slipHashes: []
  };
}

export function createDefaultGlobalData() {
  return {
    routines: DEFAULT_ROUTINES,
    stats: {
      chocker: { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 },
      fah: { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 },
      praewa: { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 },
      ger: { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 }
    }
  };
}

// ==========================================================================
// 3. INITIALIZE REALTIME DATABASE & LEGACY DATA NORMALIZER
// ==========================================================================
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// แปลงข้อมูลจากโครงสร้างเดิม (ทั้งแบบใหม่และแบบเก่าใน Realtime Database) ให้เข้ากันได้อัตโนมัติ
function normalizeMonthPayload(monthKey, raw) {
  const base = createDefaultMonthData(monthKey);
  if (!raw || typeof raw !== "object") return base;

  const src = raw.months?.[monthKey] || raw[monthKey] || raw;
  const legacyBills = src.bills || {};

  return {
    ...base,
    ...src,
    bills: {
      rent: Number(legacyBills.rent ?? legacyBills.room ?? base.bills.rent) || 0,
      water: Number(legacyBills.water ?? base.bills.water) || 0,
      electric: Number(legacyBills.electric ?? legacyBills.elec ?? legacyBills.power ?? base.bills.electric) || 0,
      internet: Number(legacyBills.internet ?? legacyBills.wifi ?? legacyBills.net ?? base.bills.internet) || 0
    },
    memberBills: {
      ...base.memberBills,
      ...(src.memberBills || {})
    },
    weeklyTargetPerPerson: Number(src.weeklyTargetPerPerson ?? src.weeklyRate ?? base.weeklyTargetPerPerson) || 150,
    weeklyFund: {
      ...base.weeklyFund,
      ...(src.weeklyFund || src.fund || {})
    },
    fuel: {
      ...base.fuel,
      ...(src.fuel || src.gas || {})
    },
    advances: Array.isArray(src.advances) ? src.advances : [],
    settlements: Array.isArray(src.settlements) ? src.settlements : [],
    slipHashes: Array.isArray(src.slipHashes) ? src.slipHashes : []
  };
}

function normalizeGlobalPayload(raw) {
  const base = createDefaultGlobalData();
  if (!raw || typeof raw !== "object") return base;

  const rawRoutines = Array.isArray(raw.routines)
    ? raw.routines
    : Array.isArray(raw.settings?.routines)
    ? raw.settings.routines
    : base.routines;

  const normalizedRoutines = rawRoutines.map((r, i) => ({
    id: r.id || `r_${i + 1}`,
    title: r.title || r.name || "เวรประจำบ้าน",
    icon: r.icon || "📌",
    dayOfWeek: Number.isInteger(r.dayOfWeek) ? r.dayOfWeek : 0,
    queue: Array.isArray(r.queue) && r.queue.length > 0 ? r.queue : MEMBERS.map((m) => m.id),
    currentIndex: Number(r.currentIndex) || 0,
    doneThisWeek: Boolean(r.doneThisWeek ?? r.done)
  }));

  return {
    routines: normalizedRoutines,
    stats: {
      ...base.stats,
      ...(raw.stats || {})
    }
  };
}

// ==========================================================================
// 4. REALTIME SUBSCRIPTIONS & UPDATES
// ==========================================================================
export async function subscribeMonthData(monthKey, onChange) {
  const monthRef = ref(db, `house_months/${monthKey}`);
  const rootRef = ref(db, "/");

  let latestMonthNode = null;
  let latestRootNode = null;

  const emitCombined = () => {
    const mergedSource = latestMonthNode || latestRootNode || {};
    onChange(normalizeMonthPayload(monthKey, mergedSource));
  };

  const unsubMonth = onValue(monthRef, (snap) => {
    latestMonthNode = snap.exists() ? snap.val() : null;
    emitCombined();
  });

  const unsubRoot = onValue(rootRef, (snap) => {
    latestRootNode = snap.exists() ? snap.val() : null;
    if (!latestMonthNode) emitCombined();
  });

  return () => {
    unsubMonth();
    unsubRoot();
  };
}

export async function subscribeHouseGlobal(onChange) {
  const settingsRef = ref(db, "house_settings");
  const rootRef = ref(db, "/");

  let latestSettings = null;
  let latestRoot = null;

  const emitCombined = () => {
    const source = {
      ...(latestRoot || {}),
      ...(latestSettings || {}),
      routines: latestSettings?.routines || latestRoot?.routines || DEFAULT_ROUTINES
    };
    onChange(normalizeGlobalPayload(source));
  };

  const unsubSettings = onValue(settingsRef, (snap) => {
    latestSettings = snap.exists() ? snap.val() : null;
    emitCombined();
  });

  const unsubRoot = onValue(rootRef, (snap) => {
    latestRoot = snap.exists() ? snap.val() : null;
    emitCombined();
  });

  return () => {
    unsubSettings();
    unsubRoot();
  };
}

export async function updateMonthField(monthKey, partialData) {
  const targetRef = ref(db, `house_months/${monthKey}`);
  await update(targetRef, partialData);
}

export async function updateGlobalField(partialData) {
  const targetRef = ref(db, "house_settings");
  await update(targetRef, partialData);
}

export async function seedMonthIfEmpty(monthKey) {
  const targetRef = ref(db, `house_months/${monthKey}`);
  await set(targetRef, createDefaultMonthData(monthKey));
}
