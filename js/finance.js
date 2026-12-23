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
// 2. WEEKLY FUND CALCULATION (Supports per-week custom amounts)
// ==========================================================================
export function getWeeklyTargets(monthData) {
  const baseRate = Number(monthData?.weeklyTargetPerPerson) || 150;
  const raw = monthData?.weeklyTargets || {};
  const round2 = (v) => Math.round(v * 100) / 100;
  const pick = (k) => {
    const v = raw?.[k];
    if (v === undefined || v === null || v === "") return round2(baseRate);
    const num = Number(v);
    return Number.isFinite(num) && num >= 0 ? round2(num) : round2(baseRate);
  };
  return {
    w1: pick("w1"),
    w2: pick("w2"),
    w3: pick("w3"),
    w4: pick("w4")
  };
}

export function getWeekTarget(monthData, weekNum) {
  const targets = getWeeklyTargets(monthData);
  return targets[`w${weekNum}`] ?? targets.w1;
}

export function getCumulativeWeekTarget(monthData, weekNum) {
  const targets = getWeeklyTargets(monthData);
  let sum = 0;
  for (let i = 1; i <= Math.min(4, Math.max(0, Number(weekNum) || 0)); i++) {
    sum += Number(targets[`w${i}`]) || 0;
  }
  return Math.round(sum * 100) / 100;
}

export function isCustomWeeklyTargets(targets) {
  if (!targets) return false;
  const vals = [targets.w1, targets.w2, targets.w3, targets.w4].map((v) => Number(v) || 0);
  return new Set(vals).size > 1;
}

export function calculateWeeklyFundSummary(monthData) {
  const targetPerWeek = Number(monthData?.weeklyTargetPerPerson) || 150;
  const weeklyTargets = getWeeklyTargets(monthData);
  const weeklyFund = monthData?.weeklyFund || {};
  const weeks = ["w1", "w2", "w3", "w4"];
  const fullMonthAmount = Math.round(weeks.reduce((s, w) => s + (weeklyTargets[w] || 0), 0) * 100) / 100;

  const perMember = MEMBERS.map((m) => {
    const paidWeeks = weeks.filter((w) => Boolean(weeklyFund?.[w]?.[m.id]));
    const paidCount = paidWeeks.length;
    const paidAmount = Math.round(paidWeeks.reduce((s, w) => s + (weeklyTargets[w] || 0), 0) * 100) / 100;
    return {
      member: m,
      paidWeeks,
      paidCount,
      totalWeeks: weeks.length,
      paidAmount,
      remainingMonthAmount: Math.max(0, Math.round((fullMonthAmount - paidAmount) * 100) / 100)
    };
  });

  const totalCollected = Math.round(perMember.reduce((sum, item) => sum + item.paidAmount, 0) * 100) / 100;
  const totalExpected = Math.round(MEMBERS.length * fullMonthAmount * 100) / 100;

  return {
    targetPerWeek,
    weeklyTargets,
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
// 4. ADVANCES & SHARED-FUND REIMBURSEMENT PLAN (คืนจากกองกลางเท่านั้น)
// ==========================================================================
export function calculateSettlementPlan(monthData) {
  const advances = Array.isArray(monthData?.advances) ? monthData.advances : [];
  const settlements = Array.isArray(monthData?.settlements) ? monthData.settlements : [];

  const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
  const paidAdvanceMap = {};
  const reimbursedMap = {};
  const itemsByMember = {};
  const netMap = {};

  MEMBERS.forEach((m) => {
    paidAdvanceMap[m.id] = 0;
    reimbursedMap[m.id] = 0;
    itemsByMember[m.id] = [];
    netMap[m.id] = 0;
  });

  advances.forEach((adv) => {
    const amt = Number(adv.amount) || 0;
    if (amt <= 0 || !adv.payerId) return;
    paidAdvanceMap[adv.payerId] = round2((paidAdvanceMap[adv.payerId] || 0) + amt);
    if (!itemsByMember[adv.payerId]) itemsByMember[adv.payerId] = [];
    itemsByMember[adv.payerId].push(adv);
  });

  // Apply reimbursements paid to each member (from shared fund)
  settlements.forEach((st) => {
    const amt = Number(st.amount) || 0;
    if (amt <= 0 || !st.toId) return;
    reimbursedMap[st.toId] = round2((reimbursedMap[st.toId] || 0) + amt);
  });

  const fundEntity = { id: "fund", name: "กองกลาง", emoji: "🏦" };
  const reimbursements = [];

  MEMBERS.forEach((m) => {
    const totalAdvanced = round2(paidAdvanceMap[m.id] || 0);
    const totalReimbursed = round2(reimbursedMap[m.id] || 0);
    const remaining = Math.max(0, round2(totalAdvanced - totalReimbursed));
    netMap[m.id] = remaining;

    if (remaining > 0.01) {
      reimbursements.push({
        from: fundEntity,
        to: m,
        amount: remaining,
        totalAdvanced,
        totalReimbursed,
        items: itemsByMember[m.id] || []
      });
    }
  });

  reimbursements.sort((a, b) => b.amount - a.amount);

  return {
    paidAdvanceMap,
    reimbursedMap,
    netMap,
    reimbursements,
    transfers: reimbursements, // alias for backwards compatibility
    totalAdvances: round2(advances.reduce((s, a) => s + (Number(a.amount) || 0), 0)),
    totalReimbursed: round2(settlements.reduce((s, st) => s + (Number(st.amount) || 0), 0)),
    pendingReimburseTotal: round2(reimbursements.reduce((s, r) => s + r.amount, 0))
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
