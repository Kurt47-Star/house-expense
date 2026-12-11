// js/finance.js — Pure Financial & Duty Rotation Calculation Engine
import { MEMBERS } from "./firebase.js";
import { calculateElectricSplit } from "./electric.js";

export const BILL_CATEGORIES = [
  { key: "rent", label: "ค่าเช่า", dotClass: "rent", short: "เช่า" },
  { key: "water", label: "ค่าน้ำ", dotClass: "water", short: "น้ำ" },
  { key: "electric", label: "ค่าไฟ", dotClass: "electric", short: "ไฟ" },
  { key: "internet", label: "ค่าเน็ต", dotClass: "internet", short: "เน็ต" }
];

export const DAY_NAMES_TH = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
export const DAY_FULL_TH = [
  "วันอาทิตย์",
  "วันจันทร์",
  "วันอังคาร",
  "วันพุธ",
  "วันพฤหัสบดี",
  "วันศุกร์",
  "วันเสาร์"
];

export function formatBaht(num) {
  const safe = Number.isFinite(Number(num)) ? Number(num) : 0;
  return `${safe.toLocaleString("th-TH", {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })} ฿`;
}

// ==========================================================================
// 1. BILLS CALCULATION
// ==========================================================================
export function calculateBillsSummary(monthData, memberCount = MEMBERS.length) {
  const bills = monthData?.bills || {};
  const count = Math.max(1, memberCount);

  const rawElectric = Number(bills.electric) || 0;
  const electricSplit = calculateElectricSplit(
    rawElectric,
    monthData?.electricConfig,
    MEMBERS,
    monthData?.monthKey || ""
  );

  const perCategory = {};
  let totalBills = 0;
  let totalPerPerson = 0;

  BILL_CATEGORIES.forEach((cat) => {
    const raw = Number(bills[cat.key]) || 0;
    const perPerson = raw / count;
    if (cat.key === "electric") {
      perCategory[cat.key] = {
        total: electricSplit.totalBill,
        perPerson,
        isDynamic: electricSplit.enabled,
        minShare: electricSplit.minShare,
        maxShare: electricSplit.maxShare,
        byMember: electricSplit.byMember
      };
    } else {
      perCategory[cat.key] = {
        total: raw,
        perPerson
      };
    }
    totalBills += raw;
    totalPerPerson += perPerson;
  });

  const memberBills = monthData?.memberBills || {};
  const memberStatus = MEMBERS.map((m) => {
    const st = memberBills[m.id] || {};
    const electricDetail = electricSplit.byMember[m.id] || null;
    const categoryShares = {};
    let paidCount = 0;
    let paidAmount = 0;
    let unpaidAmount = 0;
    let totalDue = 0;

    BILL_CATEGORIES.forEach((cat) => {
      const isPaid = Boolean(st[cat.key]);
      const share =
        cat.key === "electric" && electricDetail
          ? electricDetail.amount
          : perCategory[cat.key].perPerson;
      categoryShares[cat.key] = share;
      totalDue += share;
      if (isPaid) {
        paidCount += 1;
        paidAmount += share;
      } else {
        unpaidAmount += share;
      }
    });

    const round2 = (v) => Math.round(v * 100) / 100;

    return {
      member: m,
      categories: st,
      categoryShares,
      electricDetail,
      paidCount,
      allPaid: paidCount === BILL_CATEGORIES.length,
      totalDue: round2(totalDue),
      paidAmount: round2(paidAmount),
      unpaidAmount: round2(unpaidAmount)
    };
  });

  return {
    perCategory,
    electric: electricSplit,
    totalBills: Math.round(totalBills * 100) / 100,
    totalPerPerson: Math.round(totalPerPerson * 100) / 100,
    memberStatus
  };
}

// ==========================================================================
// 2. WEEKLY FUND CALCULATION
// ==========================================================================
export function calculateWeeklyFundSummary(monthData) {
  const targetPerWeek = Number(monthData?.weeklyTargetPerPerson) || 150;
  const weeklyFund = monthData?.weeklyFund || {};
  const weeks = ["w1", "w2", "w3", "w4"];

  const perMember = MEMBERS.map((m) => {
    const paidWeeks = weeks.filter((w) => Boolean(weeklyFund?.[w]?.[m.id]));
    const paidCount = paidWeeks.length;
    const paidAmount = paidCount * targetPerWeek;
    const fullMonthAmount = weeks.length * targetPerWeek;
    return {
      member: m,
      paidWeeks,
      paidCount,
      totalWeeks: weeks.length,
      paidAmount,
      remainingMonthAmount: Math.max(0, fullMonthAmount - paidAmount)
    };
  });

  const totalCollected = perMember.reduce((sum, item) => sum + item.paidAmount, 0);
  const totalExpected = MEMBERS.length * weeks.length * targetPerWeek;

  return {
    targetPerWeek,
    weeks,
    perMember,
    totalCollected,
    totalExpected
  };
}

// ==========================================================================
// 3. FUEL CALCULATION
// ==========================================================================
export function calculateFuelSummary(monthData) {
  const fuel = monthData?.fuel || {};
  const totalCost = Number(fuel.totalCost) || 0;
  const participantsObj = fuel.participants || {};

  const activeMembers = MEMBERS.filter((m) => participantsObj[m.id] !== false);
  const activeCount = Math.max(1, activeMembers.length);
  const perPerson = totalCost / activeCount;
  const isFilled = Boolean(fuel.isFilled);

  // Tank visual percentage: 100% when filled, scaled by cost up to 1500 THB otherwise
  const fillPercent = isFilled
    ? 100
    : totalCost <= 0
    ? 20
    : Math.min(95, Math.max(25, Math.round((totalCost / 1500) * 100)));

  return {
    totalCost,
    activeMembers,
    activeCount,
    perPerson,
    isFilled,
    fillPercent
  };
}

// ==========================================================================
// 4. ADVANCES & GREEDY SETTLEMENT PLAN
// ==========================================================================
export function calculateSettlementPlan(monthData) {
  const advances = Array.isArray(monthData?.advances) ? monthData.advances : [];
  const settlements = Array.isArray(monthData?.settlements) ? monthData.settlements : [];

  // Net position per member: positive = others owe this member, negative = this member owes others
  const netMap = {};
  const paidAdvanceMap = {};
  MEMBERS.forEach((m) => {
    netMap[m.id] = 0;
    paidAdvanceMap[m.id] = 0;
  });

  advances.forEach((adv) => {
    const amt = Number(adv.amount) || 0;
    if (amt <= 0 || !adv.payerId) return;
    const splitIds =
      Array.isArray(adv.splitWith) && adv.splitWith.length > 0
        ? adv.splitWith
        : MEMBERS.map((m) => m.id);
    const share = amt / splitIds.length;

    paidAdvanceMap[adv.payerId] = (paidAdvanceMap[adv.payerId] || 0) + amt;
    netMap[adv.payerId] = (netMap[adv.payerId] || 0) + amt;

    splitIds.forEach((uid) => {
      netMap[uid] = (netMap[uid] || 0) - share;
    });
  });

  // Apply already recorded settlements (fromId paid toId)
  settlements.forEach((st) => {
    const amt = Number(st.amount) || 0;
    if (amt <= 0 || !st.fromId || !st.toId) return;
    netMap[st.fromId] = (netMap[st.fromId] || 0) + amt;
    netMap[st.toId] = (netMap[st.toId] || 0) - amt;
  });

  const debtors = [];
  const creditors = [];

  MEMBERS.forEach((m) => {
    const bal = Math.round((netMap[m.id] || 0) * 100) / 100;
    if (bal < -0.01) debtors.push({ member: m, amount: Math.abs(bal) });
    else if (bal > 0.01) creditors.push({ member: m, amount: bal });
  });

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const pay = Math.min(d.amount, c.amount);
    const roundedPay = Math.round(pay * 100) / 100;

    if (roundedPay > 0) {
      transfers.push({
        from: d.member,
        to: c.member,
        amount: roundedPay
      });
    }

    d.amount -= pay;
    c.amount -= pay;
    if (d.amount <= 0.01) i += 1;
    if (c.amount <= 0.01) j += 1;
  }

  return {
    paidAdvanceMap,
    netMap,
    transfers,
    totalAdvances: advances.reduce((s, a) => s + (Number(a.amount) || 0), 0)
  };
}

// ==========================================================================
// 5. DUTY ROTATION ORDERING (Most Urgent First)
// ==========================================================================
export function getOrderedRoutines(routines = [], now = new Date()) {
  const todayDay = now.getDay(); // 0 (Sun) .. 6 (Sat)
  const memberById = Object.fromEntries(MEMBERS.map((m) => [m.id, m]));

  const enriched = routines.map((r) => {
    const targetDay = Number.isInteger(r.dayOfWeek) ? r.dayOfWeek : 0;
    const daysUntil = (targetDay - todayDay + 7) % 7; // 0 = today, 1 = tomorrow, ...
    const queue = Array.isArray(r.queue) && r.queue.length > 0 ? r.queue : MEMBERS.map((m) => m.id);
    const idx = ((Number(r.currentIndex) || 0) % queue.length + queue.length) % queue.length;
    const currentMember = memberById[queue[idx]] || MEMBERS[0];

    const nextQueue = [];
    for (let step = 1; step < queue.length; step++) {
      const m = memberById[queue[(idx + step) % queue.length]];
      if (m) nextQueue.push(m);
    }

    // Urgency score: pending tasks come first, then closest dayOfWeek
    const urgencyScore = (r.doneThisWeek ? 100 : 0) + daysUntil;

    return {
      ...r,
      queue,
      currentIndex: idx,
      currentMember,
      nextQueue,
      daysUntil,
      isToday: daysUntil === 0,
      urgencyScore
    };
  });

  return enriched.sort((a, b) => a.urgencyScore - b.urgencyScore);
}
