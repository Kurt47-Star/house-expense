// js/app.js — Ultimate Edition + Real Bank (Krungthai NEXT Style) + Collapsible Home Fund + Weekly Fuel + Withdrawal
import {
  MEMBERS,
  subscribeMonthData,
  subscribeAllMonthsData,
  subscribeHouseGlobal,
  updateMonthField,
  updateGlobalField,
  appendFundDeposit,
  addSlipsToFundDeposit,
  removeSlipFromFundDeposit,
  deleteFundDeposit,
  appendFundWithdrawal,
  appendFundWithdrawals,
  addSlipsToFundWithdrawal,
  removeSlipFromFundWithdrawal,
  deleteFundWithdrawal,
  saveElectricConfig,
  getMonthElectricConfig,
  HOUSE_PROMPTPAY_ID,
  DEFAULT_BILL_DUE_DAYS
} from "./firebase.js";
import {
  BILL_CATEGORIES,
  DAY_NAMES_TH,
  DAY_FULL_TH,
  formatBaht,
  calculateBillsSummary,
  calculateSettlementPlan,
  getOrderedRoutines,
  getWeeklyTargets,
  getWeekTarget,
  getCumulativeWeekTarget,
  isCustomWeeklyTargets
} from "./finance.js";
import {
  ELECTRIC_WEIGHT_PRESETS,
  normalizeElectricConfig,
  calculateElectricSplit,
  formatWeight,
  getPrevMonthKey
} from "./electric.js";
import {
  compressSlipImage,
  uploadSlipToImgBB,
  scanSlipAmount,
  classifyWithdrawCategory,
  computeImageHash,
  buildSlipFingerprint,
  isDuplicateSlip,
  renderPromptPayQr
} from "./ocr-qr.js";
import {
  initFxCanvas,
  rebuildBackgroundParticles,
  spawnCelebration,
  playMicroSound,
  triggerHaptic,
  setSoundEnabled,
  isSoundEnabled
} from "./fx-canvas.js";
import {
  animateSpringSheetOpen,
  animateSpringSheetClose,
  initSpringSheetGestures,
  animateSplitPill,
  prepareSendMorphButton,
  setSendMorphLabel,
  runSendMorph,
  updateBadgePop,
  initDraggableTabBar,
  animateListCascade,
  animateListTrimCollapse,
  spotlightActionTarget
} from "./motion.js";

// ==========================================================================
// 1. CATEGORIES, THEME CATALOG & RARITY LOCKS
// ==========================================================================
const WITHDRAW_CATEGORIES = [
  { id: "drink", label: "🥤 เครื่องดื่ม" },
  { id: "food", label: "🍳 อาหารการกิน" },
  { id: "electric", label: "⚡ อุปกรณ์ไฟฟ้า" },
  { id: "supplies", label: "🛒 ของใช้ในบ้าน" },
  { id: "clean", label: "🧹 ทำความสะอาด" },
  { id: "repair", label: "🛠️ ซ่อมบำรุง" },
  { id: "other", label: "📦 อื่นๆ" }
];

function makePalette(mode, cfg) {
  const isL = mode === "light";
  return {
    bgBase: cfg.bgBase,
    bgGrad: cfg.bgGrad,
    cardBg: cfg.cardBg || (isL ? "rgba(255, 255, 255, 0.84)" : "rgba(18, 24, 38, 0.78)"),
    cardSolid: cfg.cardSolid || (isL ? "#ffffff" : "#141926"),
    cardSub: cfg.cardSub || (isL ? "rgba(15, 23, 42, 0.055)" : "rgba(255, 255, 255, 0.075)"),
    cardBorder: cfg.cardBorder || (isL ? "rgba(15, 23, 42, 0.11)" : "rgba(255, 255, 255, 0.14)"),
    glassBar: cfg.glassBar || (isL ? "rgba(255, 255, 255, 0.82)" : "rgba(10, 14, 24, 0.82)"),
    textMain: cfg.textMain || (isL ? "#0f172a" : "#f8fafc"),
    textSub: cfg.textSub || (isL ? "#475569" : "#94a3b8"),
    accent: cfg.accent,
    accent2: cfg.accent2,
    accentSoft: cfg.accentSoft || (cfg.accent + (isL ? "1f" : "2b")),
    accentText: cfg.accentText || (isL ? "#ffffff" : "#06101c"),
    success: cfg.success || (isL ? "#15803d" : "#34d399"),
    warning: cfg.warning || (isL ? "#b45309" : "#fbbf24"),
    danger: cfg.danger || (isL ? "#be123c" : "#fb7185"),
    fuelTop: cfg.fuelTop || cfg.accent2,
    fuelMid: cfg.fuelMid || cfg.accent,
    fuelBot: cfg.fuelBot || cfg.accent,
    promaxBorder: cfg.promaxBorder || `linear-gradient(135deg, ${cfg.accent}, ${cfg.accent2})`,
    promaxGlow: cfg.promaxGlow || (isL ? `0 8px 24px ${cfg.accent}28` : `0 0 22px ${cfg.accent}35, 0 8px 24px rgba(0,0,0,0.52)`),
    trackBg: isL ? "rgba(15, 23, 42, 0.12)" : "rgba(0, 0, 0, 0.30)",
    preview: cfg.preview
  };
}

const THEMES = [
  {
    id: "apple", name: "Apple Classic", tier: "normal", tierLabel: "Normal", icon: "🍎",
    missionText: "ปลดล็อกเริ่มต้น", checkUnlock: () => true,
    light: makePalette("light", { bgBase: "#f2f4f8", bgGrad: "linear-gradient(165deg, #eef2f9 0%, #f8fafc 55%, #e8eef7 100%)", accent: "#007aff", accent2: "#32ade6", fuelTop: "#60a5fa", fuelMid: "#007aff", fuelBot: "#1d4ed8", preview: ["#f8fafc", "#007aff"] }),
    dark: makePalette("dark", { bgBase: "#09090b", bgGrad: "linear-gradient(160deg, #09090b 0%, #141418 55%, #09090b 100%)", cardBg: "rgba(28, 28, 32, 0.82)", cardSolid: "#1c1c20", glassBar: "rgba(18, 18, 22, 0.84)", accent: "#0a84ff", accent2: "#64d2ff", accentText: "#ffffff", fuelTop: "#64d2ff", fuelMid: "#0a84ff", fuelBot: "#0040dd", preview: ["#18181b", "#0a84ff"] })
  },
  {
    id: "emerald", name: "Minimal Emerald", tier: "normal", tierLabel: "Normal", icon: "🌿",
    missionText: "ปลดล็อกเริ่มต้น", checkUnlock: () => true,
    light: makePalette("light", { bgBase: "#f3f7f5", bgGrad: "linear-gradient(165deg, #eef6f2 0%, #fafcfb 55%, #e7f1ec 100%)", accent: "#059669", accent2: "#10b981", fuelTop: "#34d399", fuelMid: "#059669", fuelBot: "#047857", preview: ["#f0fdf4", "#059669"] }),
    dark: makePalette("dark", { bgBase: "#0b100e", bgGrad: "linear-gradient(160deg, #090e0c 0%, #131c18 55%, #0b100e 100%)", cardBg: "rgba(20, 30, 26, 0.82)", cardSolid: "#141e1a", glassBar: "rgba(12, 18, 15, 0.84)", accent: "#10b981", accent2: "#34d399", accentText: "#032016", fuelTop: "#6ee7b7", fuelMid: "#10b981", fuelBot: "#047857", preview: ["#141e1a", "#10b981"] })
  },
  {
    id: "ocean", name: "Deep Ocean", tier: "premium", tierLabel: "Premium", icon: "🌊",
    missionText: "โอนบิลหรือกองกลาง 1 ครั้ง", checkUnlock: (s) => (s.fastPay || 0) >= 1,
    light: makePalette("light", { bgBase: "#eef7fc", bgGrad: "radial-gradient(circle at 18% 12%, rgba(14,165,233,0.22), transparent 48%), linear-gradient(165deg, #e6f4fc 0%, #f5fbff 60%, #dff0fa 100%)", cardBorder: "rgba(2, 132, 199, 0.18)", textMain: "#082f49", textSub: "#3b6d8c", accent: "#0284c7", accent2: "#0d9488", fuelTop: "#38bdf8", fuelMid: "#0284c7", fuelBot: "#0369a1", preview: ["#e0f2fe", "#0284c7"] }),
    dark: makePalette("dark", { bgBase: "#061322", bgGrad: "radial-gradient(circle at 18% 12%, rgba(14,165,233,0.32), transparent 46%), linear-gradient(160deg, #040c18 0%, #091d36 55%, #061322 100%)", cardBg: "rgba(13, 31, 56, 0.74)", cardSolid: "#0d1f38", cardBorder: "rgba(125, 211, 252, 0.22)", glassBar: "rgba(8, 21, 39, 0.78)", textMain: "#f0f9ff", textSub: "#93c5fd", accent: "#38bdf8", accent2: "#2dd4bf", accentText: "#041322", fuelTop: "#7dd3fc", fuelMid: "#0ea5e9", fuelBot: "#0369a1", preview: ["#0d1f38", "#38bdf8"] })
  },
  {
    id: "matcha", name: "Matcha Zen", tier: "premium", tierLabel: "Premium", icon: "🍵",
    missionText: "ทำเวรประจำบ้าน 1 รอบ", checkUnlock: (s) => (s.dutyDone || 0) >= 1,
    light: makePalette("light", { bgBase: "#f1f7f0", bgGrad: "radial-gradient(circle at 18% 12%, rgba(52,211,153,0.22), transparent 46%), linear-gradient(165deg, #edf6ec 0%, #f8fbf7 60%, #e4f2e3 100%)", cardBorder: "rgba(5, 150, 105, 0.18)", textMain: "#0f291e", textSub: "#3f6254", accent: "#15803d", accent2: "#4d7c0f", fuelTop: "#84cc16", fuelMid: "#16a34a", fuelBot: "#15803d", preview: ["#ecfccb", "#15803d"] }),
    dark: makePalette("dark", { bgBase: "#0c1914", bgGrad: "radial-gradient(circle at 20% 10%, rgba(16,185,129,0.28), transparent 46%), linear-gradient(160deg, #08130f 0%, #11241c 55%, #0a1712 100%)", cardBg: "rgba(18, 38, 30, 0.74)", cardSolid: "#12261e", cardBorder: "rgba(110, 231, 183, 0.22)", glassBar: "rgba(11, 24, 19, 0.80)", textMain: "#ecfdf5", textSub: "#86efac", accent: "#34d399", accent2: "#a3e635", accentText: "#052e16", fuelTop: "#a3e635", fuelMid: "#10b981", fuelBot: "#047857", preview: ["#12261e", "#34d399"] })
  },
  {
    id: "sunset", name: "Sunset Peach", tier: "premium", tierLabel: "Premium", icon: "🍑",
    missionText: "แนบสลิปโอนเงินจริง 2 ใบ", checkUnlock: (s) => (s.totalSlips || 0) >= 2,
    light: makePalette("light", { bgBase: "#fff5f0", bgGrad: "radial-gradient(circle at 20% 12%, rgba(251,146,60,0.24), transparent 48%), linear-gradient(165deg, #fff1ea 0%, #fffaf7 60%, #ffe8df 100%)", cardBorder: "rgba(234, 88, 12, 0.18)", textMain: "#3b170b", textSub: "#8c4a32", accent: "#ea580c", accent2: "#db2777", fuelTop: "#fb923c", fuelMid: "#ea580c", fuelBot: "#c2410c", preview: ["#ffedd5", "#ea580c"] }),
    dark: makePalette("dark", { bgBase: "#1f1116", bgGrad: "radial-gradient(circle at 18% 12%, rgba(251,146,60,0.30), transparent 46%), linear-gradient(160deg, #190c11 0%, #2a151c 55%, #1c0f15 100%)", cardBg: "rgba(45, 22, 30, 0.76)", cardSolid: "#2d161e", cardBorder: "rgba(253, 186, 116, 0.24)", glassBar: "rgba(30, 14, 20, 0.80)", textMain: "#fff7ed", textSub: "#fdba74", accent: "#fb923c", accent2: "#f472b6", accentText: "#2a0f05", fuelTop: "#fde047", fuelMid: "#fb923c", fuelBot: "#ea580c", preview: ["#2d161e", "#fb923c"] })
  },
  {
    id: "sakura", name: "Sakura Blossom", tier: "pro", tierLabel: "Pro", icon: "🌸",
    missionText: "ทำเวรประจำบ้านครบ 3 รอบ", checkUnlock: (s) => (s.dutyDone || 0) >= 3,
    light: makePalette("light", { bgBase: "#fff2f7", bgGrad: "radial-gradient(circle at 18% 14%, rgba(244,114,182,0.24), transparent 48%), linear-gradient(165deg, #ffeaf2 0%, #fff8fb 60%, #ffe0ec 100%)", cardBorder: "rgba(219, 39, 119, 0.18)", textMain: "#4a0d2a", textSub: "#9d436b", accent: "#db2777", accent2: "#f472b6", fuelTop: "#f9a8d4", fuelMid: "#ec4899", fuelBot: "#be185d", preview: ["#fce7f3", "#db2777"] }),
    dark: makePalette("dark", { bgBase: "#1f0d19", bgGrad: "radial-gradient(circle at 15% 15%, rgba(244,114,182,0.34), transparent 48%), linear-gradient(160deg, #190a14 0%, #2d1224 55%, #1d0c17 100%)", cardBg: "rgba(46, 19, 38, 0.74)", cardSolid: "#2e1326", cardBorder: "rgba(249, 168, 212, 0.28)", glassBar: "rgba(34, 13, 27, 0.82)", textMain: "#fdf2f8", textSub: "#f9a8d4", accent: "#f472b6", accent2: "#fbcfe8", accentText: "#3b0724", fuelTop: "#fbcfe8", fuelMid: "#f472b6", fuelBot: "#be185d", preview: ["#2e1326", "#f472b6"] })
  },
  {
    id: "aurora", name: "Midnight Aurora", tier: "pro", tierLabel: "Pro", icon: "🌌",
    missionText: "โอนบิลหรือกองกลางครบ 3 ครั้ง", checkUnlock: (s) => (s.fastPay || 0) >= 3,
    light: makePalette("light", { bgBase: "#eef8f6", bgGrad: "radial-gradient(circle at 20% 15%, rgba(16,185,129,0.22), transparent 45%), radial-gradient(circle at 82% 20%, rgba(99,102,241,0.20), transparent 46%), linear-gradient(165deg, #e8f7f3 0%, #f5f9ff 60%, #e6eefc 100%)", cardBorder: "rgba(79, 70, 229, 0.18)", accent: "#0d9488", accent2: "#4f46e5", fuelTop: "#2dd4bf", fuelMid: "#0d9488", fuelBot: "#4338ca", preview: ["#ccfbf1", "#4f46e5"] }),
    dark: makePalette("dark", { bgBase: "#070d1f", bgGrad: "radial-gradient(circle at 20% 18%, rgba(52,211,153,0.26), transparent 45%), radial-gradient(circle at 82% 24%, rgba(139,92,246,0.30), transparent 48%), linear-gradient(165deg, #050a17 0%, #0d1633 55%, #070d1f 100%)", cardBg: "rgba(15, 24, 52, 0.74)", cardSolid: "#0f1834", cardBorder: "rgba(129, 140, 248, 0.28)", glassBar: "rgba(9, 15, 36, 0.82)", textMain: "#eef2ff", textSub: "#a5b4fc", accent: "#34d399", accent2: "#818cf8", accentText: "#041d16", fuelTop: "#34d399", fuelMid: "#06b6d4", fuelBot: "#4f46e5", preview: ["#0f1834", "#34d399"] })
  },
  {
    id: "lavender", name: "Lavender Dream", tier: "pro", tierLabel: "Pro", icon: "💜",
    missionText: "สำรองจ่ายซื้อของเข้าบ้าน 1 ครั้ง", checkUnlock: (s) => (s.advanceCount || 0) >= 1,
    light: makePalette("light", { bgBase: "#f6f2ff", bgGrad: "radial-gradient(circle at 22% 14%, rgba(168,85,247,0.20), transparent 48%), linear-gradient(165deg, #f3ecff 0%, #faf8ff 60%, #ebe3ff 100%)", cardBorder: "rgba(147, 51, 234, 0.18)", textMain: "#2e1065", textSub: "#6b4d9a", accent: "#7c3aed", accent2: "#a855f7", fuelTop: "#c084fc", fuelMid: "#7c3aed", fuelBot: "#5b21b6", preview: ["#f3e8ff", "#7c3aed"] }),
    dark: makePalette("dark", { bgBase: "#150e26", bgGrad: "radial-gradient(circle at 22% 14%, rgba(192,132,252,0.30), transparent 46%), linear-gradient(160deg, #100a1f 0%, #20153a 55%, #150e26 100%)", cardBg: "rgba(34, 22, 60, 0.76)", cardSolid: "#22163c", cardBorder: "rgba(216, 180, 254, 0.26)", glassBar: "rgba(22, 14, 40, 0.82)", textMain: "#faf5ff", textSub: "#d8b4fe", accent: "#c084fc", accent2: "#818cf8", accentText: "#200a36", fuelTop: "#e9d5ff", fuelMid: "#a855f7", fuelBot: "#6d28d9", preview: ["#22163c", "#c084fc"] })
  },
  {
    id: "golden", name: "Golden Hour", tier: "pro", tierLabel: "Pro", icon: "🌅",
    missionText: "จ่ายบิลบ้านครบทั้ง 4 หมวด 1 เดือน", checkUnlock: (s) => (s.fullBill || 0) >= 1,
    light: makePalette("light", { bgBase: "#fef9ee", bgGrad: "radial-gradient(circle at 20% 12%, rgba(245,158,11,0.24), transparent 48%), linear-gradient(165deg, #fef5e0 0%, #fffdf7 60%, #fcecc8 100%)", cardBorder: "rgba(217, 119, 6, 0.20)", textMain: "#422006", textSub: "#854d0e", accent: "#d97706", accent2: "#f59e0b", fuelTop: "#fde047", fuelMid: "#d97706", fuelBot: "#b45309", preview: ["#fef3c7", "#d97706"] }),
    dark: makePalette("dark", { bgBase: "#181108", bgGrad: "radial-gradient(circle at 20% 14%, rgba(245,158,11,0.28), transparent 48%), linear-gradient(160deg, #130d06 0%, #261a0c 55%, #181108 100%)", cardBg: "rgba(38, 26, 12, 0.78)", cardSolid: "#261a0c", cardBorder: "rgba(251, 191, 36, 0.26)", glassBar: "rgba(24, 17, 8, 0.84)", textMain: "#fffbeb", textSub: "#fcd34d", accent: "#fbbf24", accent2: "#f97316", accentText: "#231303", fuelTop: "#fef08a", fuelMid: "#f59e0b", fuelBot: "#b45309", preview: ["#261a0c", "#fbbf24"] })
  },
  {
    id: "songkran", name: "Songkran Splash", tier: "plus", tierLabel: "Plus!", icon: "💦",
    missionText: "ปิดรอบค่าน้ำมัน 1 รอบ", checkUnlock: (s) => (s.fuelPaid || 0) >= 1,
    light: makePalette("light", { bgBase: "#ecfeff", bgGrad: "radial-gradient(circle at 18% 12%, rgba(6,182,212,0.24), transparent 46%), radial-gradient(circle at 84% 82%, rgba(250,204,21,0.20), transparent 48%), linear-gradient(165deg, #e0f9fc 0%, #f5feff 60%, #fef9c3 100%)", accent: "#0891b2", accent2: "#eab308", promaxBorder: "linear-gradient(135deg, #06b6d4 0%, #eab308 50%, #ec4899 100%)", fuelTop: "#22d3ee", fuelMid: "#0891b2", fuelBot: "#0284c7", preview: ["#cffafe", "#0891b2"] }),
    dark: makePalette("dark", { bgBase: "#061b29", bgGrad: "radial-gradient(circle at 18% 12%, rgba(6,182,212,0.34), transparent 46%), radial-gradient(circle at 84% 82%, rgba(250,204,21,0.24), transparent 48%), linear-gradient(160deg, #051622 0%, #0b2d42 55%, #061b29 100%)", cardBg: "rgba(11, 42, 62, 0.86)", cardSolid: "#0b2a3e", glassBar: "rgba(6, 26, 40, 0.86)", textMain: "#ecfeff", textSub: "#67e8f9", accent: "#06b6d4", accent2: "#facc15", accentText: "#041d29", promaxBorder: "linear-gradient(135deg, #22d3ee 0%, #facc15 50%, #f472b6 100%)", fuelTop: "#67e8f9", fuelMid: "#06b6d4", fuelBot: "#0284c7", preview: ["#0b2a3e", "#06b6d4"] })
  },
  {
    id: "halloween", name: "Halloween Night", tier: "plus", tierLabel: "Plus!", icon: "🎃",
    missionText: "สำรองจ่ายซื้อของเข้าบ้านครบ 3 ครั้ง", checkUnlock: (s) => (s.advanceCount || 0) >= 3,
    light: makePalette("light", { bgBase: "#fff8f1", bgGrad: "radial-gradient(circle at 20% 14%, rgba(249,115,22,0.20), transparent 46%), radial-gradient(circle at 82% 82%, rgba(147,51,234,0.16), transparent 48%), linear-gradient(165deg, #fff5eb 0%, #ffffff 60%, #f5edff 100%)", accent: "#ea580c", accent2: "#7c3aed", promaxBorder: "linear-gradient(135deg, #f97316 0%, #9333ea 60%, #f59e0b 100%)", fuelTop: "#fbbf24", fuelMid: "#ea580c", fuelBot: "#7c3aed", preview: ["#ffedd5", "#ea580c"] }),
    dark: makePalette("dark", { bgBase: "#13091a", bgGrad: "radial-gradient(circle at 20% 14%, rgba(249,115,22,0.30), transparent 46%), radial-gradient(circle at 82% 82%, rgba(147,51,234,0.30), transparent 50%), linear-gradient(160deg, #0d0612 0%, #1f0e2c 55%, #13091a 100%)", cardBg: "rgba(30, 14, 42, 0.88)", cardSolid: "#1e0e2a", glassBar: "rgba(20, 9, 28, 0.88)", textMain: "#fff7ed", textSub: "#fdba74", accent: "#f97316", accent2: "#a855f7", accentText: "#1c0802", promaxBorder: "linear-gradient(135deg, #f97316 0%, #a855f7 60%, #fde047 100%)", fuelTop: "#fde047", fuelMid: "#f97316", fuelBot: "#9333ea", preview: ["#1e0e2a", "#f97316"] })
  },
  {
    id: "christmas", name: "Christmas Frost", tier: "plus", tierLabel: "Plus!", icon: "🎄",
    missionText: "ทำเวรประจำบ้านครบ 5 รอบ", checkUnlock: (s) => (s.dutyDone || 0) >= 5,
    light: makePalette("light", { bgBase: "#f4fbf7", bgGrad: "radial-gradient(circle at 18% 12%, rgba(239,68,68,0.16), transparent 46%), radial-gradient(circle at 82% 80%, rgba(16,185,129,0.18), transparent 48%), linear-gradient(165deg, #f2fbf6 0%, #ffffff 60%, #fef2f2 100%)", accent: "#dc2626", accent2: "#059669", promaxBorder: "linear-gradient(135deg, #ef4444 0%, #f59e0b 50%, #10b981 100%)", fuelTop: "#fca5a5", fuelMid: "#dc2626", fuelBot: "#059669", preview: ["#fef2f2", "#dc2626"] }),
    dark: makePalette("dark", { bgBase: "#071915", bgGrad: "radial-gradient(circle at 18% 12%, rgba(239,68,68,0.28), transparent 46%), radial-gradient(circle at 82% 80%, rgba(16,185,129,0.28), transparent 50%), linear-gradient(160deg, #051310 0%, #0e2922 55%, #071915 100%)", cardBg: "rgba(14, 38, 32, 0.88)", cardSolid: "#0e2620", glassBar: "rgba(9, 25, 20, 0.88)", textMain: "#fef2f2", textSub: "#a7f3d0", accent: "#ef4444", accent2: "#34d399", accentText: "#ffffff", promaxBorder: "linear-gradient(135deg, #ef4444 0%, #fde047 50%, #10b981 100%)", fuelTop: "#fca5a5", fuelMid: "#ef4444", fuelBot: "#059669", preview: ["#0e2620", "#ef4444"] })
  },
  {
    id: "lunar", name: "Lunar Gold", tier: "plus", tierLabel: "Plus!", icon: "🏮",
    missionText: "แนบสลิปโอนเงินจริงครบ 6 ใบ", checkUnlock: (s) => (s.totalSlips || 0) >= 6,
    light: makePalette("light", { bgBase: "#fff6f2", bgGrad: "radial-gradient(circle at 18% 12%, rgba(220,38,38,0.18), transparent 46%), radial-gradient(circle at 82% 82%, rgba(245,158,11,0.20), transparent 48%), linear-gradient(165deg, #fff1eb 0%, #fffdf8 60%, #fef3c7 100%)", accent: "#dc2626", accent2: "#d97706", promaxBorder: "linear-gradient(135deg, #dc2626 0%, #f59e0b 55%, #fde047 100%)", fuelTop: "#fbbf24", fuelMid: "#dc2626", fuelBot: "#991b1b", preview: ["#fee2e2", "#dc2626"] }),
    dark: makePalette("dark", { bgBase: "#1d0708", bgGrad: "radial-gradient(circle at 18% 12%, rgba(239,68,68,0.32), transparent 46%), radial-gradient(circle at 82% 82%, rgba(251,191,36,0.24), transparent 50%), linear-gradient(160deg, #170506 0%, #2e0b0d 55%, #1d0708 100%)", cardBg: "rgba(46, 11, 13, 0.88)", cardSolid: "#2e0b0d", glassBar: "rgba(28, 7, 8, 0.88)", textMain: "#fef2f2", textSub: "#fcd34d", accent: "#fbbf24", accent2: "#ef4444", accentText: "#2b0606", promaxBorder: "linear-gradient(135deg, #ef4444 0%, #fbbf24 50%, #fde047 100%)", fuelTop: "#fde047", fuelMid: "#ef4444", fuelBot: "#991b1b", preview: ["#2e0b0d", "#fbbf24"] })
  },
  {
    id: "cyber", name: "Cyber Neon", tier: "promax", tierLabel: "Pro Max", icon: "⚡",
    missionText: "ปิดรอบค่าน้ำมันครบ 3 รอบ", checkUnlock: (s) => (s.fuelPaid || 0) >= 3,
    light: makePalette("light", { bgBase: "#f0f7ff", bgGrad: "radial-gradient(circle at 18% 12%, rgba(6,182,212,0.18), transparent 46%), radial-gradient(circle at 82% 82%, rgba(236,72,153,0.16), transparent 46%), linear-gradient(165deg, #eef6ff 0%, #f8fbff 60%, #f3eeff 100%)", accent: "#0891b2", accent2: "#db2777", promaxBorder: "linear-gradient(135deg, #06b6d4 0%, #8b5cf6 50%, #ec4899 100%)", fuelTop: "#22d3ee", fuelMid: "#0891b2", fuelBot: "#db2777", preview: ["#ecfeff", "#0891b2"] }),
    dark: makePalette("dark", { bgBase: "#050614", bgGrad: "radial-gradient(circle at 18% 12%, rgba(34,211,238,0.24), transparent 45%), radial-gradient(circle at 84% 80%, rgba(236,72,153,0.24), transparent 48%), linear-gradient(160deg, #040510 0%, #0d0f29 55%, #050614 100%)", cardBg: "rgba(13, 16, 38, 0.88)", cardSolid: "#0d1026", glassBar: "rgba(8, 10, 26, 0.88)", textMain: "#ecfeff", textSub: "#67e8f9", accent: "#22d3ee", accent2: "#ec4899", accentText: "#04131c", promaxBorder: "linear-gradient(135deg, #22d3ee 0%, #a855f7 50%, #ec4899 100%)", fuelTop: "#67e8f9", fuelMid: "#06b6d4", fuelBot: "#ec4899", preview: ["#0d1026", "#22d3ee"] })
  },
  {
    id: "obsidian", name: "Obsidian Gold", tier: "promax", tierLabel: "Pro Max", icon: "👑",
    missionText: "โอนจ่าย 6 ครั้ง + แนบสลิป 8 ใบ", checkUnlock: (s) => (s.fastPay || 0) >= 6 && (s.totalSlips || 0) >= 8,
    light: makePalette("light", { bgBase: "#fbf8f1", bgGrad: "radial-gradient(circle at 20% 10%, rgba(217,119,6,0.16), transparent 48%), linear-gradient(165deg, #faf6eb 0%, #fffdf8 60%, #f5ecd9 100%)", cardSolid: "#fffdf9", textMain: "#1c1509", textSub: "#78623e", accent: "#b45309", accent2: "#d97706", promaxBorder: "linear-gradient(135deg, #fde047 0%, #d97706 50%, #92400e 100%)", fuelTop: "#fbbf24", fuelMid: "#d97706", fuelBot: "#92400e", preview: ["#fef3c7", "#b45309"] }),
    dark: makePalette("dark", { bgBase: "#0b0a08", bgGrad: "radial-gradient(circle at 20% 10%, rgba(251,191,36,0.20), transparent 46%), linear-gradient(160deg, #090807 0%, #191510 55%, #0b0a08 100%)", cardBg: "rgba(24, 20, 15, 0.90)", cardSolid: "#18140f", glassBar: "rgba(15, 13, 10, 0.90)", textMain: "#fefce8", textSub: "#fcd34d", accent: "#fbbf24", accent2: "#f59e0b", accentText: "#1c1304", promaxBorder: "linear-gradient(135deg, #fef08a 0%, #f59e0b 45%, #78350f 75%, #fde047 100%)", fuelTop: "#fef08a", fuelMid: "#f59e0b", fuelBot: "#92400e", preview: ["#18140f", "#fbbf24"] })
  },
  {
    id: "prism", name: "Prism Vision", tier: "promax", tierLabel: "Pro Max", icon: "🌈",
    missionText: "ปลดล็อก 4 รางวัล + แนบสลิป 10 ใบ", checkUnlock: (s, subCount) => subCount >= 4 && (s.totalSlips || 0) >= 10,
    light: makePalette("light", { bgBase: "#f5f4ff", bgGrad: "radial-gradient(circle at 15% 15%, rgba(56,189,248,0.20), transparent 45%), radial-gradient(circle at 85% 20%, rgba(236,72,153,0.18), transparent 45%), linear-gradient(165deg, #f3f2ff 0%, #ffffff 60%, #eff8ff 100%)", textMain: "#120d2e", textSub: "#5b5280", accent: "#7c3aed", accent2: "#0284c7", promaxBorder: "linear-gradient(135deg, #0ea5e9 0%, #8b5cf6 33%, #ec4899 66%, #10b981 100%)", fuelTop: "#38bdf8", fuelMid: "#8b5cf6", fuelBot: "#ec4899", preview: ["#ede9fe", "#7c3aed"] }),
    dark: makePalette("dark", { bgBase: "#0c0a1d", bgGrad: "radial-gradient(circle at 15% 15%, rgba(56,189,248,0.26), transparent 45%), radial-gradient(circle at 85% 20%, rgba(236,72,153,0.24), transparent 45%), linear-gradient(160deg, #0a0818 0%, #161233 55%, #0c0a1d 100%)", cardBg: "rgba(22, 18, 48, 0.88)", cardSolid: "#161230", glassBar: "rgba(14, 11, 32, 0.88)", textMain: "#ffffff", textSub: "#c4b5fd", accent: "#a78bfa", accent2: "#38bdf8", accentText: "#0f0724", promaxBorder: "linear-gradient(135deg, #38bdf8 0%, #a855f7 33%, #ec4899 66%, #34d399 100%)", fuelTop: "#38bdf8", fuelMid: "#a855f7", fuelBot: "#ec4899", preview: ["#161230", "#a78bfa"] })
  }
];

const RARITY_STYLES = {
  Normal: "background: rgba(148,163,184,0.20); color: #94a3b8;",
  Uncommon: "background: rgba(52,211,153,0.18); color: #34d399;",
  Rare: "background: rgba(56,189,248,0.20); color: #38bdf8;",
  Epic: "background: rgba(168,85,247,0.22); color: #c084fc;",
  Legendary: "background: rgba(251,191,36,0.22); color: #fbbf24;",
  Mythic: "background: linear-gradient(135deg, rgba(236,72,153,0.28), rgba(56,189,248,0.28)); color: #f472b6;"
};

const ACHIEVEMENTS = [
  { id: "ach_fast_pay", rarity: "Uncommon", icon: "⚡", title: "นักจ่ายสายไว", desc: "โอนจ่ายบิลบ้านหรือกองกลางครบ 2 ครั้ง", reward: "กรอบอวตาร ⚡ สายฟ้าโอนไว", progress: (s) => [Math.min(2, s.fastPay || 0), 2], check: (s) => (s.fastPay || 0) >= 2 },
  { id: "ach_duty_2", rarity: "Uncommon", icon: "🧹", title: "มือใหม่หัดทำเวร", desc: "ทำเวรประจำบ้านสำเร็จครบ 2 รอบ", reward: "Shader FX 🔦 Spotlight Aura", progress: (s) => [Math.min(2, s.dutyDone || 0), 2], check: (s) => (s.dutyDone || 0) >= 2 },
  { id: "ach_full_bill", rarity: "Rare", icon: "🏠", title: "เคลียร์ครบจบในเดือนเดียว", desc: "จ่ายบิลบ้านครบทั้ง 4 หมวดอย่างน้อย 1 เดือน", reward: "Shader FX ✨ Ambient Edge Glow", progress: (s) => [Math.min(1, s.fullBill || 0), 1], check: (s) => (s.fullBill || 0) >= 1 },
  { id: "ach_advance_2", rarity: "Rare", icon: "💳", title: "ผู้สำรองจ่ายใจป้ำ", desc: "สำรองจ่ายซื้อของเข้าบ้านครบ 2 ครั้ง", reward: "กรอบ 👑 ป๋าเปย์ทองคำ + 🏮 Lantern Ember", progress: (s) => [Math.min(2, s.advanceCount || 0), 2], check: (s) => (s.advanceCount || 0) >= 2 },
  { id: "ach_duty_5", rarity: "Rare", icon: "✨", title: "ยอดนักเวรประจำบ้าน", desc: "ทำเวรประจำบ้านสำเร็จครบ 5 รอบ", reward: "🧊 Frosted Ceramic + กรอบ 🌸 + ❄️ Frost Rim", progress: (s) => [Math.min(5, s.dutyDone || 0), 5], check: (s) => (s.dutyDone || 0) >= 5 },
  { id: "ach_fuel_or_slips", rarity: "Epic", icon: "⛽", title: "สายซิ่งหรือสายสลิป", desc: "ปิดรอบค่าน้ำมันครบ 3 รอบ หรือแนบสลิปจริงรวม 6 ใบ", reward: "Shader FX ⚡ Cyber Scanline", progress: (s) => ((s.fuelPaid || 0) >= 3 ? [3, 3] : [Math.min(6, s.totalSlips || 0), 6]), check: (s) => (s.fuelPaid || 0) >= 3 || (s.totalSlips || 0) >= 6 },
  { id: "ach_slip_master", rarity: "Epic", icon: "🧾", title: "เจ้าพ่อหลักฐานสลิป", desc: "แนบสลิปโอนเงินจริงครบ 10 ใบ", reward: "Shader FX 🌌 Spatial Depth 3D", progress: (s) => [Math.min(10, s.totalSlips || 0), 10], check: (s) => (s.totalSlips || 0) >= 10 },
  { id: "ach_liquid_legend", rarity: "Legendary", icon: "💧", title: "ตำนานกระจกใส (Liquid Legend)", desc: "ปลดล็อกรางวัลย่อยครบ 4 รางวัล และแนบสลิปจริงครบ 8 ใบ", reward: "พื้นผิวหายาก 💧 Liquid Glass", isMeta: true, progress: (s, subCount) => [Math.min(4, subCount) + Math.min(8, s.totalSlips || 0), 12], check: (s, subCount) => subCount >= 4 && (s.totalSlips || 0) >= 8 },
  { id: "ach_mythic_king", rarity: "Mythic", icon: "👑", title: "ราชันย์แห่งบ้านพักเรา", desc: "ปลดล็อกรางวัลย่อยครบ 6 รางวัล", reward: "🪩 Holographic Foil + กรอบ 🌌 ไซเบอร์ฮาโล", isMeta: true, progress: (_s, subCount) => [Math.min(6, subCount), 6], check: (_s, subCount) => subCount >= 6 }
];

const SURFACE_OPTIONS = [
  { id: "default", rarity: "Normal", icon: "◻️", name: "Default Glass", desc: "กระจกมาตรฐานตามธีม (ฟรีตั้งแต่เริ่ม)", reqAch: null },
  { id: "ceramic", rarity: "Rare", icon: "🧊", name: "Frosted Ceramic", desc: "เซรามิกด้าน 3D นุ่มนวล", reqAch: "ach_duty_5" },
  { id: "liquid-glass", rarity: "Legendary", icon: "💧", name: "Liquid Glass", desc: "กระจกใสหักเหแสง + ขอบสะท้อน (หายาก)", reqAch: "ach_liquid_legend" },
  { id: "holo", rarity: "Mythic", icon: "🪩", name: "Holographic Foil", desc: "ฟอยล์โฮโลแกรมเหลือบรุ้ง (สูงสุด)", reqAch: "ach_mythic_king" }
];

const SHADER_FX_LIST = [
  { key: "aura", rarity: "Uncommon", attr: "data-fx-aura", icon: "🔦", name: "Spotlight Aura", desc: "วงแสงส่องสว่างใต้ปลายนิ้ว", reqAch: "ach_duty_2" },
  { key: "glow", rarity: "Rare", attr: "data-fx-glow", icon: "✨", name: "Ambient Edge Glow", desc: "แสงเรืองขอบการ์ดตามสีธีม", reqAch: "ach_full_bill" },
  { key: "lantern", rarity: "Rare", attr: "data-fx-lantern", icon: "🏮", name: "Lantern Ember", desc: "แสงโคมไฟอุ่นด้านล่างการ์ด", reqAch: "ach_advance_2" },
  { key: "frost", rarity: "Rare", attr: "data-fx-frost", icon: "❄️", name: "Frost Rim", desc: "ขอบน้ำแข็งเกาะด้านบนการ์ด", reqAch: "ach_duty_5" },
  { key: "scanline", rarity: "Epic", attr: "data-fx-scanline", icon: "⚡", name: "Cyber Scanline", desc: "เส้นสแกนดิจิทัล HUD", reqAch: "ach_fuel_or_slips" },
  { key: "spatial", rarity: "Epic", attr: "data-fx-spatial", icon: "🌌", name: "Spatial Depth 3D", desc: "เอียงการ์ด 3 มิติตามปลายนิ้ว", reqAch: "ach_slip_master" }
];

const AVATAR_FRAMES = [
  { id: "none", rarity: "Normal", name: "มาตรฐาน", cls: "frame-none", badge: "", reqAch: null },
  { id: "lightning", rarity: "Uncommon", name: "⚡ สายฟ้าโอนไว", cls: "frame-lightning", badge: "⚡", reqAch: "ach_fast_pay" },
  { id: "crown", rarity: "Rare", name: "👑 ป๋าเปย์ทองคำ", cls: "frame-crown", badge: "👑", reqAch: "ach_advance_2" },
  { id: "sakura", rarity: "Rare", name: "🌸 ซากุระเจ้าบ้าน", cls: "frame-sakura", badge: "🌸", reqAch: "ach_duty_5" },
  { id: "cyber", rarity: "Mythic", name: "🌌 ไซเบอร์ฮาโล", cls: "frame-cyber", badge: "🌌", reqAch: "ach_mythic_king" }
];

const BILL_COLORS = { rent: "#6366f1", water: "#06b6d4", electric: "#f59e0b", internet: "#10b981" };

// ==========================================================================
// 2. APP STATE & CALCULATORS (FUND, FUEL & REAL BANK)
// ==========================================================================
function getCurrentMonthKey(offsetMonths = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() + offsetMonths);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  const monthsTh = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  return `${monthsTh[(m - 1 + 12) % 12]} ${y}`;
}

function getThaiTodayStr() {
  const d = new Date();
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear() + 543}`;
}

function getCurrentTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function cleanList(arr) {
  return (Array.isArray(arr) ? arr : []).filter((x) => x && !x._empty);
}

function getCurrentWeekOfMonth(now = new Date()) {
  return Math.min(4, Math.max(1, Math.ceil(now.getDate() / 7)));
}

function getDefaultWeekForMonth(monthKey = state?.monthKey) {
  const curKey = getCurrentMonthKey(0);
  if (!monthKey || monthKey === curKey) return getCurrentWeekOfMonth();
  return monthKey < curKey ? 4 : 1;
}

const savedDeviceUserId = localStorage.getItem("sh_user_id");
const hasSavedIdentity = Boolean(savedDeviceUserId && MEMBERS.some((m) => m.id === savedDeviceUserId));
const initialWeek = getCurrentWeekOfMonth();

const state = {
  currentUserId: hasSavedIdentity ? savedDeviceUserId : MEMBERS[0].id,
  needsFirstTimeIdentity: !hasSavedIdentity,
  currentTab: "home",
  monthOffset: 0,
  monthKey: getCurrentMonthKey(0),
  monthData: null,
  allMonthsData: {},
  globalData: null,
  fundTab: "weekly",
  activeFundWeek: initialWeek,
  prevFundWeek: initialWeek,
  activeFuelWeek: initialWeek,
  prevFuelWeek: initialWeek,
  billsExpanded: false,
  showAllRoutines: false,
  homeFundExpanded: false,
  hideBankBalance: false,
  reconcileInput: "",
  fundChart: null,
  unsubMonth: null,
  unsubAllMonths: null,
  unsubGlobal: null
};

function getFuelRoundInfo(monthData, weekNum = state.activeFuelWeek) {
  const raw = monthData?.fuelRounds?.[String(weekNum)] || {};
  const totalAmount = Number(raw.totalAmount) || 0;
  const note = raw.note || "เติม E20 เต็มถัง • ปั๊ม ปตท.";
  const completed = Boolean(raw.completed);
  const paidMembers = raw.paidMembers || {};
  const perPerson = MEMBERS.length > 0 ? Math.round((totalAmount / MEMBERS.length) * 100) / 100 : 0;

  const paidCount = MEMBERS.filter((m) => Boolean(paidMembers[m.id]?.paid)).length;
  const collected = Math.round(
    MEMBERS.reduce((sum, m) => {
      const p = paidMembers[m.id];
      return p?.paid ? sum + (Number(p.amount) || perPerson) : sum;
    }, 0) * 100
  ) / 100;
  const remaining = completed ? 0 : Math.max(0, Math.round((totalAmount - collected) * 100) / 100);
  const fillPct = completed ? 100 : (MEMBERS.length > 0 ? Math.round((paidCount / MEMBERS.length) * 100) : 0);

  return { weekNum, totalAmount, note, completed, paidMembers, perPerson, paidCount, collected, remaining, fillPct };
}

function getDepositWeekNum(dep) {
  const direct = Number(dep?.weekNum);
  if (Number.isInteger(direct) && direct >= 1 && direct <= 4) return direct;
  const m = String(dep?.note || "").match(/สัปดาห์\s*(?:ที่\s*)?([1-4])/);
  return m ? Number(m[1]) : null;
}

function getDepositSlips(dep) {
  const weekNum = getDepositWeekNum(dep);
  const rawList = Array.isArray(dep?.slips)
    ? dep.slips
    : (dep?.slips && typeof dep.slips === "object" ? Object.values(dep.slips) : []);
  const out = [];
  const seen = new Set();
  rawList.forEach((s) => {
    const u = typeof s === "string" ? s : (s?.url || s?.slipUrl || "");
    if (!u || seen.has(u)) return;
    seen.add(u);
    out.push({
      url: u,
      date: (typeof s === "object" && s?.date) || dep?.date || "",
      slipTime: (typeof s === "object" && s?.slipTime) || dep?.slipTime || "",
      amount: (typeof s === "object" && Number(s?.amount)) || Number(dep?.amount) || 0,
      detail: (typeof s === "object" && s?.detail) || dep?.detail || "",
      category: (typeof s === "object" && s?.category) || "",
      weekNum,
      depositId: dep?.id || "",
      note: dep?.note || ""
    });
  });
  const single = dep?.slipUrl || dep?.url || "";
  if (single && !seen.has(single)) {
    out.unshift({
      url: single,
      date: dep?.date || "",
      slipTime: dep?.slipTime || "",
      amount: Number(dep?.amount) || 0,
      detail: dep?.detail || "",
      category: "",
      weekNum,
      depositId: dep?.id || "",
      note: dep?.note || ""
    });
  }
  return out;
}

function getWithdrawalSlips(w) {
  const rawList = Array.isArray(w?.slips)
    ? w.slips
    : (w?.slips && typeof w.slips === "object" ? Object.values(w.slips) : []);
  const out = [];
  const seen = new Set();
  rawList.forEach((s) => {
    const u = typeof s === "string" ? s : (s?.url || s?.slipUrl || "");
    if (!u || seen.has(u)) return;
    seen.add(u);
    out.push({
      url: u,
      date: (typeof s === "object" && s?.date) || w?.date || "",
      slipTime: (typeof s === "object" && s?.slipTime) || w?.slipTime || "",
      amount: (typeof s === "object" && Number(s?.amount)) || 0,
      imageHash: (typeof s === "object" && s?.imageHash) || "",
      detail: (typeof s === "object" && s?.detail) || "",
      category: (typeof s === "object" && s?.category) || w?.items?.[0]?.category || "",
      withdrawalId: w?.id || ""
    });
  });
  const single = w?.slipUrl || w?.url || "";
  if (single && !seen.has(single)) {
    out.unshift({
      url: single,
      date: w?.date || "",
      slipTime: w?.slipTime || "",
      amount: Number(w?.slipTotal ?? w?.amount) || 0,
      imageHash: w?.imageHash || "",
      detail: w?.summaryText || "",
      category: w?.items?.[0]?.category || "",
      withdrawalId: w?.id || ""
    });
  }
  return out;
}

function computeDepositDrivenFund(monthData) {
  const rate = Number(monthData?.weeklyTargetPerPerson) || 150;
  const weeklyTargets = getWeeklyTargets(monthData);
  const isCustomWeekly = isCustomWeeklyTargets(weeklyTargets);
  const getWeekRate = (weekNum) => weeklyTargets[`w${weekNum}`] ?? rate;
  const generalDeposits = cleanList(monthData?.fundDeposits).filter(
    (d) => d.purpose !== "settle" && (Number(d.amount) > 0 || getDepositSlips(d).length > 0)
  );
  const withdrawals = cleanList(monthData?.fundWithdrawals).filter((w) => Number(w.amount) > 0);
  const fundReimbursements = cleanList(monthData?.settlements).filter(
    (s) => s.fromId === "fund" && s.deductFromFund && Number(s.amount) > 0
  );
  const totalWithdrawals = Math.round(
    (withdrawals.reduce((s, w) => s + Number(w.amount || 0), 0) +
      fundReimbursements.reduce((s, r) => s + Number(r.amount || 0), 0)) * 100
  ) / 100;

  const byMember = {};
  MEMBERS.forEach((m) => { byMember[m.id] = { total: 0, deposits: [] }; });
  generalDeposits.forEach((d) => {
    if (!byMember[d.memberId]) return;
    byMember[d.memberId].total = Math.round((byMember[d.memberId].total + (Number(d.amount) || 0)) * 100) / 100;
    byMember[d.memberId].deposits.push(d);
  });

  const totalCollected = Math.round(Object.values(byMember).reduce((s, x) => s + x.total, 0) * 100) / 100;
  const netBalance = Math.round((totalCollected - totalWithdrawals) * 100) / 100;

  const getWeekStatus = (memberId, weekNum) => {
    const memberDeposits = byMember[memberId]?.deposits || [];
    const deposited = byMember[memberId]?.total || 0;
    const weekRate = getWeekRate(weekNum);
    const neededCumulative = getCumulativeWeekTarget(monthData, weekNum);
    const isPaid = deposited >= neededCumulative;
    const totalOwedUpToWeek = isPaid ? 0 : Math.max(0, Math.round((neededCumulative - deposited) * 100) / 100);
    const remainingForWeek = isPaid
      ? 0
      : weekRate > 0
      ? Math.min(weekRate, totalOwedUpToWeek)
      : totalOwedUpToWeek;
    let unpaidWeeksCount = 0;
    if (!isPaid) {
      let runningCum = 0;
      for (let i = 1; i <= Math.min(4, weekNum); i++) {
        const wAmt = getWeekRate(i);
        runningCum = Math.round((runningCum + wAmt) * 100) / 100;
        if (wAmt > 0 && deposited < runningCum) unpaidWeeksCount += 1;
      }
    }

    const allSlips = [];
    const weekSlips = [];
    memberDeposits.forEach((dep) => {
      const depWk = getDepositWeekNum(dep);
      const slips = getDepositSlips(dep);
      slips.forEach((sl) => {
        allSlips.push(sl);
        if (depWk === weekNum) weekSlips.push(sl);
      });
    });

    const latestSlip = weekSlips.length > 0 ? weekSlips[weekSlips.length - 1].url : "";
    return {
      deposited,
      weekRate,
      neededCumulative,
      isPaid,
      remainingForWeek,
      totalOwedUpToWeek,
      unpaidWeeksCount,
      weekSlips,
      allSlips,
      latestSlip
    };
  };

  return {
    rate,
    weeklyTargets,
    isCustomWeekly,
    getWeekRate,
    totalCollected,
    totalWithdrawals,
    netBalance,
    generalDeposits,
    withdrawals,
    byMember,
    getWeekStatus
  };
}

// คำนวณยอดเงินในบัญชีจริง (Krungthai NEXT): เงินพักรอจ่ายบิล + กองกลางคงเหลือ + ค่าน้ำมันรอจ่าย
function computeRealBankSummary(monthData) {
  const billsSummary = calculateBillsSummary(monthData);
  const df = computeDepositDrivenFund(monthData);
  const payouts = monthData?.vendorPayouts || {};

  // 1) เงินค่าบ้านที่เพื่อนโอนเข้ามาแล้ว vs เงินที่จ่ายออกให้เจ้าของบ้าน/AIS แล้ว
  const billsCollectedFromMembers = Math.round(
    billsSummary.memberStatus.reduce((s, m) => s + (Number(m.paidAmount) || 0), 0) * 100
  ) / 100;

  const vendorPaidOut = Math.round(
    BILL_CATEGORIES.reduce((s, cat) => {
      const p = payouts[cat.key];
      if (!p?.paid) return s;
      return s + (Number(p.amount) || billsSummary.perCategory[cat.key].total || 0);
    }, 0) * 100
  ) / 100;

  const billsHolding = Math.round((billsCollectedFromMembers - vendorPaidOut) * 100) / 100;

  // 2) ค่าน้ำมันที่เพื่อนโอนมาแล้วแต่ยังไม่ปิดรอบ (รอจ่ายปั๊ม)
  let fuelHolding = 0;
  [1, 2, 3, 4].forEach((w) => {
    const info = getFuelRoundInfo(monthData, w);
    if (!info.completed) fuelHolding += info.collected;
  });
  fuelHolding = Math.round(fuelHolding * 100) / 100;

  // 3) ยอดที่ควรมีในบัญชีจริงตอนนี้
  const expectedBankBalance = Math.round((billsHolding + df.netBalance + fuelHolding) * 100) / 100;

  return {
    billsSummary,
    df,
    payouts,
    billsCollectedFromMembers,
    vendorPaidOut,
    billsHolding,
    fundHolding: df.netBalance,
    fuelHolding,
    expectedBankBalance
  };
}

// เริ่มนับยอดสะสมต่อเนื่องตั้งแต่เดือนธันวาคม 2026 เป็นต้นไป (ไม่รวมข้อมูลเก่าก่อน ธ.ค. 2026)
const CUMULATIVE_START_MONTH = "2026-12";

function getCumulativeMonthEntries(allMonthsData = {}, activeMonthKey = "", activeMonthData = null) {
  const merged = { ...(allMonthsData || {}) };
  if (activeMonthKey && activeMonthData) {
    merged[activeMonthKey] = activeMonthData;
  }
  return Object.keys(merged)
    .filter((k) => /^\d{4}-\d{2}$/.test(k) && k >= CUMULATIVE_START_MONTH && merged[k])
    .sort()
    .map((k) => [k, merged[k]]);
}

// คำนวณยอดเงินในบัญชีจริงแบบต่อเนื่องทบยอดตั้งแต่ ธ.ค. 2026 เป็นต้นไป (ไม่ขึ้นอยู่กับเดือนที่กำลังเปิดดู)
function computeCumulativeRealBankSummary(allMonthsData = {}, activeMonthKey = "", activeMonthData = null) {
  const entries = getCumulativeMonthEntries(allMonthsData, activeMonthKey, activeMonthData);

  const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
  let billsHolding = 0;
  let fundHolding = 0;
  let fuelHolding = 0;
  const monthBreakdown = [];

  entries.forEach(([mk, mData]) => {
    const s = computeRealBankSummary(mData);
    billsHolding = round2(billsHolding + s.billsHolding);
    fundHolding = round2(fundHolding + s.fundHolding);
    fuelHolding = round2(fuelHolding + s.fuelHolding);
    if (
      Math.abs(s.expectedBankBalance) > 0.005 ||
      s.billsCollectedFromMembers > 0 ||
      s.df.totalCollected > 0 ||
      s.df.totalWithdrawals > 0
    ) {
      monthBreakdown.push({
        monthKey: mk,
        billsHolding: s.billsHolding,
        fundHolding: s.fundHolding,
        fuelHolding: s.fuelHolding,
        netDelta: s.expectedBankBalance
      });
    }
  });

  const expectedBankBalance = round2(billsHolding + fundHolding + fuelHolding);
  return {
    billsHolding,
    fundHolding,
    fuelHolding,
    expectedBankBalance,
    monthCount: Math.max(1, monthBreakdown.length || entries.length),
    monthBreakdown
  };
}

// คำนวณยอดกองกลางสะสมต่อเนื่องตั้งแต่ ธ.ค. 2026 เป็นต้นไป
function computeCumulativeFundSummary(allMonthsData = {}, activeMonthKey = "", activeMonthData = null) {
  const entries = getCumulativeMonthEntries(allMonthsData, activeMonthKey, activeMonthData);
  const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
  let totalCollected = 0;
  let totalWithdrawals = 0;

  entries.forEach(([, mData]) => {
    const df = computeDepositDrivenFund(mData);
    totalCollected = round2(totalCollected + df.totalCollected);
    totalWithdrawals = round2(totalWithdrawals + df.totalWithdrawals);
  });

  return {
    totalCollected,
    totalWithdrawals,
    netBalance: round2(totalCollected - totalWithdrawals),
    monthCount: Math.max(1, entries.length)
  };
}

// คำนวณยอดสำรองจ่ายและรอเคลียร์สะสมต่อเนื่องตั้งแต่ ธ.ค. 2026 เป็นต้นไป
function computeCumulativeSettlementPlan(allMonthsData = {}, activeMonthKey = "", activeMonthData = null) {
  const entries = getCumulativeMonthEntries(allMonthsData, activeMonthKey, activeMonthData);
  const advances = [];
  const settlements = [];

  entries.forEach(([, mData]) => {
    advances.push(...cleanList(mData?.advances));
    settlements.push(...cleanList(mData?.settlements));
  });

  return calculateSettlementPlan({ advances, settlements });
}

function getUserPrefs(userId = state.currentUserId) {
  try {
    const raw = localStorage.getItem(`sh_prefs_v2_${userId}`);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {
    theme: "apple", mode: "dark", surface: "default", forceSurface: true, avatarFrame: "none",
    fx: { spatial: false, glow: false, aura: false, frost: false, lantern: false, scanline: false },
    liteMode: false
  };
}

function saveUserPrefs(prefs, userId = state.currentUserId) {
  localStorage.setItem(`sh_prefs_v2_${userId}`, JSON.stringify(prefs));
}

function getActiveMember() { return MEMBERS.find((m) => m.id === state.currentUserId) || MEMBERS[0]; }
function getMemberById(id) { return MEMBERS.find((m) => m.id === id) || MEMBERS[0]; }

function getMemberStats(userId = state.currentUserId) {
  return {
    fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0, fuelPaid: 0, totalSlips: 0,
    ...(state.globalData?.stats?.[userId] || {})
  };
}

function getUnlockedAchievementIds(userId = state.currentUserId) {
  const stats = getMemberStats(userId);
  const unlockedSub = [];
  ACHIEVEMENTS.forEach((a) => { if (!a.isMeta && a.check(stats, 0)) unlockedSub.push(a.id); });
  const unlockedAll = [...unlockedSub];
  ACHIEVEMENTS.forEach((a) => { if (a.isMeta && a.check(stats, unlockedSub.length)) unlockedAll.push(a.id); });
  return unlockedAll;
}

function isCosmeticUnlocked(reqAch, userId = state.currentUserId) {
  if (!reqAch) return true;
  return getUnlockedAchievementIds(userId).includes(reqAch);
}

function isThemeUnlocked(themeObj, userId = state.currentUserId) {
  if (!themeObj) return false;
  if (typeof themeObj.checkUnlock !== "function") return true;
  const stats = getMemberStats(userId);
  const unlocked = getUnlockedAchievementIds(userId);
  const subCount = ACHIEVEMENTS.filter((a) => !a.isMeta && unlocked.includes(a.id)).length;
  return Boolean(themeObj.checkUnlock(stats, subCount));
}

function getAchTitle(achId) {
  const found = ACHIEVEMENTS.find((a) => a.id === achId);
  return found ? `${found.icon} ${found.title}` : "รางวัลความสำเร็จ";
}

function copyText(text, label = "ข้อมูล") {
  playMicroSound("tap");
  navigator.clipboard?.writeText(text).catch(() => {});
  showIsland(`คัดลอก${label} (${text}) แล้ว`, "📋");
}

const DEFAULT_BANK_ADMIN_PIN = "gravitationalwave14092015";

function getBankAdminPin() {
  const saved = String(state.globalData?.bankInfo?.adminPin || "").trim();
  return saved.length >= 4 ? saved : DEFAULT_BANK_ADMIN_PIN;
}

function getHousePromptPayId() {
  const saved = String(state.globalData?.bankInfo?.promptPayId || "").replace(/[^0-9]/g, "");
  return saved.length === 10 || saved.length === 13 ? saved : HOUSE_PROMPTPAY_ID;
}

function maskPromptPayId(id = getHousePromptPayId()) {
  const clean = String(id || "").replace(/[^0-9]/g, "");
  if (clean.length <= 4) return clean;
  return `${"x".repeat(clean.length - 4)}${clean.slice(-4)}`;
}

function copyPromptPayId() {
  showIsland(`ปกปิดเลขพร้อมเพย์ (${maskPromptPayId()}) เพื่อความปลอดภัย กรุณาสแกน QR`, "🔒");
}

// ==========================================================================
// 3. CARD FX OVERLAY INJECTION & POINTER 3D TILT
// ==========================================================================
function syncCardEffects() {
  const layers = ["fx-glass-sheen", "fx-touch-aura", "fx-edge-glow", "fx-frost-rim", "fx-lantern-glow", "fx-scanline-hud"];
  document.querySelectorAll(".glass-card, .hero-card").forEach((card) => {
    layers.forEach((cls) => {
      if (!card.querySelector(`:scope > .${cls}`)) {
        const div = document.createElement("div");
        div.className = `fx-layer ${cls}`;
        card.prepend(div);
      }
    });
  });
}

let activePointerCard = null;
function updateCardPointer(card, clientX, clientY) {
  const prefs = getUserPrefs();
  if (prefs.liteMode) return;
  const rect = card.getBoundingClientRect();
  const px = Math.max(0, Math.min(rect.width, clientX - rect.left));
  const py = Math.max(0, Math.min(rect.height, clientY - rect.top));
  card.style.setProperty("--mx", `${px}px`);
  card.style.setProperty("--my", `${py}px`);

  if (prefs.fx?.spatial && isCosmeticUnlocked("ach_slip_master") && rect.width > 0 && rect.height > 0) {
    const rotY = ((px / rect.width) - 0.5) * 7;
    const rotX = -((py / rect.height) - 0.5) * 7;
    card.style.transform = `perspective(700px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(1.012)`;
  }
}

document.addEventListener("pointermove", (e) => {
  const rawCard = e.target.closest(".glass-card, .hero-card");
  const card = rawCard && rawCard.id !== "sheetPanel" ? rawCard : null;
  if (activePointerCard && activePointerCard !== card) {
    activePointerCard.classList.remove("is-pointer-active");
    activePointerCard.style.transform = "";
    activePointerCard = null;
  }
  if (card) {
    activePointerCard = card;
    card.classList.add("is-pointer-active");
    updateCardPointer(card, e.clientX, e.clientY);
  }
});

document.addEventListener("pointerup", () => {
  if (activePointerCard) {
    activePointerCard.classList.remove("is-pointer-active");
    activePointerCard.style.transform = "";
    activePointerCard = null;
  }
});

// ==========================================================================
// 4. DYNAMIC ISLAND, BOTTOM SHEET & SLIP VIEWER
// ==========================================================================
let diTimer = null;
function showIsland(text, icon = "✨") {
  const di = document.getElementById("dynamicIsland");
  if (!di) return;
  document.getElementById("diIcon").textContent = icon;
  document.getElementById("diText").textContent = text;
  di.classList.add("show");
  clearTimeout(diTimer);
  diTimer = setTimeout(() => di.classList.remove("show"), 2600);
}

function openSheet(title, htmlContent, subtitle = "") {
  const backdrop = document.getElementById("sheetBackdrop");
  const panel = document.getElementById("sheetPanel");
  const wasOpen = Boolean(backdrop && !backdrop.classList.contains("hidden") && !backdrop.classList.contains("sheet-closing"));
  document.getElementById("sheetTitle").textContent = title;
  const subEl = document.getElementById("sheetSubtitle");
  if (subtitle) { subEl.textContent = subtitle; subEl.classList.remove("hidden"); }
  else { subEl.classList.add("hidden"); }
  const bodyEl = document.getElementById("sheetBody");
  bodyEl.innerHTML = htmlContent;
  bodyEl.scrollTop = 0;
  if (wasOpen) {
    backdrop.classList.remove("hidden", "sheet-closing");
    backdrop.classList.add("sheet-open");
    if (panel) panel.style.transform = "translateY(0px)";
  } else {
    animateSpringSheetOpen(backdrop, panel);
  }
  syncCardEffects();
}

function closeSheet() {
  const backdrop = document.getElementById("sheetBackdrop");
  const panel = document.getElementById("sheetPanel");
  animateSpringSheetClose(backdrop, panel);
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function confirmActionDialog({
  icon = "⚠️",
  title = "ยืนยันการดำเนินการ",
  summary = "",
  details = [],
  impactText = "",
  confirmText = "ยืนยันลบ",
  cancelText = "ยกเลิก"
} = {}) {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirmActionModal");
    if (!modal) {
      const fallbackMsg = [title, summary, ...details.map((d) => `${d.label}: ${d.value}`), impactText].filter(Boolean).join("\n");
      resolve(window.confirm(fallbackMsg));
      return;
    }

    const iconEl = document.getElementById("confirmModalIcon");
    const titleEl = document.getElementById("confirmModalTitle");
    const summaryEl = document.getElementById("confirmModalSummary");
    const detailsEl = document.getElementById("confirmModalDetails");
    const impactEl = document.getElementById("confirmModalImpact");
    const cancelBtn = document.getElementById("confirmModalCancelBtn");
    const okBtn = document.getElementById("confirmModalOkBtn");

    iconEl.textContent = icon;
    titleEl.textContent = title;
    summaryEl.textContent = summary;

    const validDetails = (Array.isArray(details) ? details : []).filter((d) => d && d.label && d.value);
    if (validDetails.length > 0) {
      detailsEl.innerHTML = validDetails.map((d) => `
        <div class="flex items-start justify-between gap-2">
          <span class="t-muted flex-shrink-0">${escapeHtml(d.label)}</span>
          <span class="font-bold t-main text-right break-words">${escapeHtml(d.value)}</span>
        </div>`).join("");
      detailsEl.classList.remove("hidden");
    } else {
      detailsEl.innerHTML = "";
      detailsEl.classList.add("hidden");
    }

    if (impactText) {
      impactEl.textContent = impactText;
      impactEl.classList.remove("hidden");
    } else {
      impactEl.textContent = "";
      impactEl.classList.add("hidden");
    }

    cancelBtn.textContent = cancelText;
    okBtn.textContent = confirmText;

    const cleanup = (result) => {
      modal.classList.add("hidden");
      cancelBtn.removeEventListener("click", onCancel);
      okBtn.removeEventListener("click", onOk);
      modal.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey);
      resolve(result);
    };
    const onCancel = () => { playMicroSound("tap"); cleanup(false); };
    const onOk = () => { playMicroSound("alert"); cleanup(true); };
    const onBackdrop = (e) => { if (e.target === modal) onCancel(); };
    const onKey = (e) => { if (e.key === "Escape") onCancel(); };

    cancelBtn.addEventListener("click", onCancel);
    okBtn.addEventListener("click", onOk);
    modal.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);

    playMicroSound("alert");
    triggerHaptic([18, 28, 18]);
    modal.classList.remove("hidden");
    syncCardEffects();
  });
}

function openSlipViewer(slipUrl, title = "สลิปโอนเงิน", metaText = "", options = {}) {
  playMicroSound("tap");
  if (!slipUrl) return showIsland("รายการนี้ไม่ได้แนบรูปสลิปไว้", "📄");
  const { onDeleteSlip = null, onDeleteTx = null, deleteTxLabel = "🗑️ ลบรายการธุรกรรมนี้ทั้งหมด" } = options || {};
  openSheet(
    `🖼️ ${title}`,
    `<div class="space-y-3 text-center">
      ${metaText ? `<div class="text-xs t-muted">${metaText}</div>` : ""}
      <div class="apple-sub rounded-2xl p-2 flex items-center justify-center">
        <img src="${slipUrl}" alt="สลิปโอนเงิน" class="max-h-[56vh] rounded-xl object-contain" />
      </div>
      <div class="flex gap-2">
        <a href="${slipUrl}" target="_blank" rel="noopener noreferrer" class="btn-accent flex-1 py-2.5 rounded-2xl text-xs font-bold text-center">🔗 เปิดรูปสลิปขนาดเต็ม</a>
        ${onDeleteSlip ? `<button id="svDeleteSlipBtn" type="button" class="apple-sub px-3.5 py-2.5 rounded-2xl text-xs font-bold t-danger border active:scale-95 transition" style="border-color: rgba(239, 68, 68, 0.35);">🗑️ ลบสลิปนี้</button>` : ""}
      </div>
      ${onDeleteTx ? `<button id="svDeleteTxBtn" type="button" class="w-full apple-sub py-2.5 rounded-2xl text-xs font-bold t-danger border active:scale-95 transition" style="border-color: rgba(239, 68, 68, 0.35);">${deleteTxLabel}</button>` : ""}
    </div>`
  );
  const body = document.getElementById("sheetBody");
  if (onDeleteSlip) {
    body.querySelector("#svDeleteSlipBtn")?.addEventListener("click", () => onDeleteSlip(slipUrl));
  }
  if (onDeleteTx) {
    body.querySelector("#svDeleteTxBtn")?.addEventListener("click", () => onDeleteTx());
  }
}

function openMultiSlipViewer(slips = [], title = "สลิปโอนเงิน", metaText = "", options = {}) {
  playMicroSound("tap");
  const valid = (Array.isArray(slips) ? slips : []).filter((s) => s && (s.url || typeof s === "string"));
  if (valid.length === 0) return showIsland("รายการนี้ไม่ได้แนบรูปสลิปไว้", "📄");
  const { onDeleteSlip = null, onDeleteTx = null, deleteTxLabel = "🗑️ ลบรายการธุรกรรมนี้ทั้งหมด" } = options || {};
  if (valid.length === 1) {
    const u = typeof valid[0] === "string" ? valid[0] : valid[0].url;
    return openSlipViewer(u, title, metaText, {
      onDeleteSlip: onDeleteSlip ? () => onDeleteSlip(valid[0], 0) : null,
      onDeleteTx,
      deleteTxLabel
    });
  }
  openSheet(
    `🖼️ ${title} (${valid.length} สลิป)`,
    `<div class="space-y-3">
      ${metaText ? `<div class="text-xs t-muted text-center">${metaText}</div>` : ""}
      ${valid.map((s, idx) => {
        const u = typeof s === "string" ? s : s.url;
        const dt = typeof s === "object" ? [s.date, s.slipTime].filter(Boolean).join(" ") : "";
        const catLbl = typeof s === "object" && s.category ? getWithdrawCategoryLabel(s.category) : "";
        const detTxt = typeof s === "object" && s.detail ? s.detail : "";
        return `
          <div class="apple-sub rounded-2xl p-2.5 space-y-2">
            <div class="flex items-center justify-between text-[11px] gap-2">
              <span class="font-bold t-accent">สลิปที่ ${idx + 1}${catLbl ? ` • ${catLbl}` : ""}</span>
              <span class="t-muted">${dt || ""}</span>
            </div>
            ${detTxt ? `<div class="text-[11px] t-main bg-black/15 rounded-lg px-2 py-1">📝 ${escapeHtml(detTxt)}</div>` : ""}
            <img src="${u}" alt="สลิปที่ ${idx + 1}" class="max-h-64 rounded-xl mx-auto object-contain" />
            <div class="flex gap-2">
              <a href="${u}" target="_blank" rel="noopener noreferrer" class="apple-sub flex-1 text-center py-2 rounded-xl text-[11px] font-bold t-accent">🔗 เปิดรูปขนาดเต็ม</a>
              ${onDeleteSlip ? `<button type="button" data-msv-del-idx="${idx}" class="apple-sub px-3 py-2 rounded-xl text-[11px] font-bold t-danger border active:scale-95 transition" style="border-color: rgba(239, 68, 68, 0.35);">🗑️ ลบสลิปนี้</button>` : ""}
            </div>
          </div>`;
      }).join("")}
      ${onDeleteTx ? `<button id="msvDeleteTxBtn" type="button" class="w-full apple-sub py-2.5 rounded-2xl text-xs font-bold t-danger border active:scale-95 transition" style="border-color: rgba(239, 68, 68, 0.35);">${deleteTxLabel}</button>` : ""}
    </div>`
  );
  const body = document.getElementById("sheetBody");
  if (onDeleteSlip) {
    body.querySelectorAll("[data-msv-del-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-msv-del-idx"));
        onDeleteSlip(valid[idx], idx);
      });
    });
  }
  if (onDeleteTx) {
    body.querySelector("#msvDeleteTxBtn")?.addEventListener("click", () => onDeleteTx());
  }
}

function getWithdrawCategoryLabel(catId = "") {
  return WITHDRAW_CATEGORIES.find((c) => c.id === catId)?.label || "📦 อื่นๆ";
}

function formatSlipOcrBadgesHtml(entry, { showCategory = false } = {}) {
  if (!entry) return "";
  const pills = [];
  if (entry.ocrAmount) {
    pills.push(`<span class="px-1.5 py-0.5 rounded-md font-bold" style="background: rgba(52, 211, 153, 0.16); color: var(--success);">💰 ${formatBaht(entry.ocrAmount)}</span>`);
  }
  const dt = [entry.ocrDate, entry.ocrTime].filter(Boolean).join(" ");
  if (dt) {
    pills.push(`<span class="px-1.5 py-0.5 rounded-md font-semibold" style="background: var(--accent-soft); color: var(--accent);">🕒 ${escapeHtml(dt)}</span>`);
  }
  const det = entry.detail || entry.ocrDetail || "";
  if (det) {
    pills.push(`<span class="px-1.5 py-0.5 rounded-md t-main truncate max-w-[190px]" style="background: var(--card-sub);">📝 ${escapeHtml(det)}</span>`);
  }
  if (showCategory && (entry.category || entry.ocrCategory)) {
    const cid = entry.category || entry.ocrCategory;
    pills.push(`<span class="px-1.5 py-0.5 rounded-md font-bold" style="background: rgba(245, 158, 11, 0.18); color: var(--warning);">${getWithdrawCategoryLabel(cid)}</span>`);
  }
  if (pills.length === 0) {
    if (!entry.ocrDone) {
      const pct = entry.ocrProgress > 0 ? ` ${entry.ocrProgress}%` : "";
      return `<div class="text-[10px] t-muted mt-0.5">🔍 กำลังสแกนยอด • เวลา • รายละเอียด${pct}...</div>`;
    }
    return `<div class="text-[10px] t-muted mt-0.5">ℹ️ สแกนข้อความไม่ชัด กรอกข้อมูลเองได้</div>`;
  }
  return `<div class="flex flex-wrap gap-1 mt-1 text-[10px]">${pills.join("")}</div>`;
}

function groupSlipsByCategory(slips = []) {
  const map = new Map();
  (Array.isArray(slips) ? slips : []).forEach((s) => {
    const catId = s?.category || s?.ocrCategory || "other";
    if (!map.has(catId)) {
      map.set(catId, {
        category: catId,
        label: getWithdrawCategoryLabel(catId),
        slips: [],
        count: 0,
        totalAmount: 0,
        details: []
      });
    }
    const g = map.get(catId);
    g.slips.push(s);
    g.count += 1;
    g.totalAmount = Math.round((g.totalAmount + (Number(s?.amount || s?.ocrAmount) || 0)) * 100) / 100;
    const d = (s?.detail || s?.ocrDetail || "").trim();
    if (d && !g.details.includes(d)) g.details.push(d);
  });
  return Array.from(map.values());
}

// Fast parallel slip compression + ImgBB upload (never blocked by slow OCR)
function startSlipFileUpload(file, { onUpdate = () => {}, runOcr = true } = {}) {
  const entry = {
    id: `sl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    fileName: file?.name || "slip.jpg",
    dataUrl: "",
    url: "",
    imageHash: "",
    ocrAmount: null,
    ocrDate: "",
    ocrTime: "",
    ocrDetail: "",
    ocrCategory: "other",
    ocrConfidence: "low",
    ocrProgress: 0,
    detail: "",
    category: "other",
    userPickedCategory: false,
    userEditedDetail: false,
    uploading: true,
    uploadDone: false,
    ocrDone: !runOcr,
    readyPromise: null
  };

  entry.readyPromise = (async () => {
    const compressed = await compressSlipImage(file, 960, 0.78);
    entry.dataUrl = compressed.dataUrl;
    entry.imageHash = computeImageHash(compressed.base64);
    onUpdate(entry);

    // Start ImgBB upload immediately (in parallel with OCR)
    const uploadTask = (async () => {
      try {
        const up = await uploadSlipToImgBB(compressed.base64);
        entry.url = up.url;
      } catch (_) {
        try {
          const compact = await compressSlipImage(file, 640, 0.6);
          entry.url = compact.dataUrl;
        } catch (__) {
          entry.url = compressed.dataUrl;
        }
      } finally {
        entry.uploading = false;
        entry.uploadDone = true;
        onUpdate(entry);
      }
    })();

    // Run OCR in background without blocking uploadTask or confirm
    if (runOcr) {
      scanSlipAmount(compressed.dataUrl, (pct) => {
        if (Math.abs(pct - entry.ocrProgress) >= 20 || pct === 100) {
          entry.ocrProgress = pct;
          onUpdate(entry);
        }
      })
        .then((ocr) => {
          entry.ocrAmount = ocr?.amount || null;
          entry.ocrDate = ocr?.date || "";
          entry.ocrTime = ocr?.time || "";
          entry.ocrDetail = ocr?.detail || "";
          entry.ocrCategory = ocr?.category || "other";
          entry.ocrConfidence = ocr?.categoryConfidence || "low";
          if (!entry.userEditedDetail && entry.ocrDetail) entry.detail = entry.ocrDetail;
          if (!entry.userPickedCategory && entry.ocrCategory) entry.category = entry.ocrCategory;
          entry.ocrProgress = 100;
          entry.ocrDone = true;
          onUpdate(entry);
        })
        .catch(() => {
          entry.ocrDone = true;
          onUpdate(entry);
        });
    }

    await uploadTask;
    return entry;
  })();

  return entry;
}

function createMultiSlipUploader(containerEl, {
  label = "📎 แนบสลิปโอนเงิน (เพิ่มได้มากกว่า 1 ใบ)",
  buttonLabelEmpty = "+ เลือกรูปสลิป / เพิ่มสลิปอีกใบ",
  showOcrSuggest = false,
  onUseOcrAmount = null,
  onUpdate = null
} = {}) {
  const attachedSlips = [];
  let latestOcrTotal = 0;

  containerEl.innerHTML = `
    <div class="space-y-2">
      ${showOcrSuggest ? `
        <div data-msu-ocr-box class="hidden apple-sub rounded-2xl px-3 py-2 flex items-center justify-between gap-2 border" style="border-color: var(--accent);">
          <span data-msu-ocr-text class="text-[11px] font-bold t-accent"></span>
          ${onUseOcrAmount ? `<button data-msu-use-ocr type="button" class="btn-accent px-2.5 py-1 rounded-lg text-[10px] font-bold flex-shrink-0">ใช้ยอดนี้</button>` : ""}
        </div>` : ""}
      <div class="flex items-center justify-between gap-2">
        <span class="text-[11px] font-bold t-muted">${label}</span>
        <span data-msu-count class="text-[10px] font-bold t-accent">0 สลิป</span>
      </div>
      <input data-msu-input type="file" accept="image/*" multiple class="hidden" />
      <button data-msu-pick type="button" class="w-full apple-sub py-2.5 px-3 rounded-xl text-xs font-bold t-accent border border-dashed active:scale-95 transition" style="border-color: var(--accent);">${buttonLabelEmpty}</button>
      <div data-msu-list class="space-y-2"></div>
    </div>
  `;

  const fileInput = containerEl.querySelector("[data-msu-input]");
  const pickBtn = containerEl.querySelector("[data-msu-pick]");
  const countBadgeEl = containerEl.querySelector("[data-msu-count]");
  const listEl = containerEl.querySelector("[data-msu-list]");
  const ocrBox = containerEl.querySelector("[data-msu-ocr-box]");
  const ocrText = containerEl.querySelector("[data-msu-ocr-text]");
  const useOcrBtn = containerEl.querySelector("[data-msu-use-ocr]");

  useOcrBtn?.addEventListener("click", () => {
    if (latestOcrTotal > 0 && typeof onUseOcrAmount === "function") {
      playMicroSound("tap");
      onUseOcrAmount(latestOcrTotal);
    }
  });

  const render = () => {
    countBadgeEl.textContent = `${attachedSlips.length} สลิป`;
    pickBtn.textContent = attachedSlips.length > 0
      ? `+ เพิ่มสลิปอีกใบ (แนบแล้ว ${attachedSlips.length} ใบ)`
      : "+ เลือกรูปสลิป (เลือกได้หลายใบ)";

    const ocrAmounts = attachedSlips.map((s) => Number(s.ocrAmount) || 0).filter((v) => v > 0);
    latestOcrTotal = ocrAmounts.length > 0
      ? Math.round(ocrAmounts.reduce((a, b) => a + b, 0) * 100) / 100
      : 0;

    if (ocrBox && ocrText) {
      if (ocrAmounts.length > 0) {
        ocrText.textContent = ocrAmounts.length > 1
          ? `🔍 รวมจาก ${ocrAmounts.length} สลิป: ${formatBaht(latestOcrTotal)}`
          : `🔍 อ่านยอดจากสลิปได้: ${formatBaht(latestOcrTotal)}`;
        ocrBox.classList.remove("hidden");
      } else {
        ocrBox.classList.add("hidden");
      }
    }

    listEl.innerHTML = attachedSlips.map((s, idx) => `
      <div class="apple-sub rounded-xl p-2 flex items-start gap-2.5">
        ${s.dataUrl
          ? `<img src="${s.dataUrl}" alt="สลิป ${idx + 1}" class="w-12 h-12 rounded-lg object-cover flex-shrink-0 border" style="border-color: var(--card-border);" />`
          : `<div class="w-12 h-12 rounded-lg apple-sub flex items-center justify-center text-base flex-shrink-0">🖼️</div>`}
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-1">
            <span class="text-xs font-bold t-main">สลิปที่ ${idx + 1}</span>
            <span class="text-[10px] font-semibold ${s.uploadDone ? "t-success" : "t-accent"} flex-shrink-0">${s.uploadDone ? "✅ พร้อม" : "⏳ อัปโหลด"}</span>
          </div>
          ${formatSlipOcrBadgesHtml(s)}
        </div>
        <button type="button" data-msu-remove="${s.id}" class="apple-sub w-7 h-7 rounded-lg text-xs font-bold t-danger flex-shrink-0">✕</button>
      </div>`).join("");

    listEl.querySelectorAll("[data-msu-remove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playMicroSound("tap");
        const sid = btn.getAttribute("data-msu-remove");
        const i = attachedSlips.findIndex((x) => x.id === sid);
        if (i !== -1) attachedSlips.splice(i, 1);
        render();
      });
    });

    if (typeof onUpdate === "function") {
      onUpdate({
        attachedSlips,
        latestOcrTotal,
        firstOcrDate: attachedSlips.find((s) => s.ocrDate)?.ocrDate || "",
        firstOcrTime: attachedSlips.find((s) => s.ocrTime)?.ocrTime || "",
        firstOcrDetail: attachedSlips.find((s) => s.detail || s.ocrDetail)?.detail || attachedSlips.find((s) => s.ocrDetail)?.ocrDetail || ""
      });
    }
  };

  pickBtn.addEventListener("click", () => {
    playMicroSound("tap");
    fileInput.value = "";
    fileInput.click();
  });

  fileInput.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    files.forEach((file) => {
      const entry = startSlipFileUpload(file, { onUpdate: render, runOcr: true });
      attachedSlips.push(entry);
    });
    render();
  });

  const prepareAndValidate = async ({ fallbackDate = getThaiTodayStr(), fallbackTime = getCurrentTimeStr() } = {}) => {
    if (attachedSlips.length > 0) {
      await Promise.all(attachedSlips.map((s) => s.readyPromise));
    }
    const existingHashes = state.monthData?.slipHashes || [];
    const newHashes = [];
    for (const s of attachedSlips) {
      if (!s.imageHash) continue;
      const fp = buildSlipFingerprint({ imageHash: s.imageHash });
      if (isDuplicateSlip(existingHashes, fp) || newHashes.includes(fp)) {
        playMicroSound("alert");
        triggerHaptic([35, 45, 35]);
        showIsland("🚨 ตรวจพบรูปสลิปซ้ำกับที่เคยแนบในเดือนนี้!", "🚫");
        return { duplicate: true };
      }
      newHashes.push(fp);
    }

    const slipsPayload = attachedSlips
      .filter((s) => s.url)
      .map((s) => ({
        url: s.url,
        date: s.ocrDate || fallbackDate,
        slipTime: s.ocrTime || fallbackTime,
        amount: Number(s.ocrAmount) || 0,
        imageHash: s.imageHash || "",
        detail: (s.detail || s.ocrDetail || "").trim()
      }));

    return {
      duplicate: false,
      slipsPayload,
      newHashes,
      existingHashes,
      primaryUrl: slipsPayload[0]?.url || "",
      primaryDate: slipsPayload[0]?.date || fallbackDate,
      primaryTime: slipsPayload[0]?.slipTime || fallbackTime,
      primaryDetail: slipsPayload[0]?.detail || ""
    };
  };

  return {
    getSlips: () => attachedSlips,
    prepareAndValidate,
    render
  };
}

function avatarHTML(emoji, frameId = "none", sizeCls = "w-10 h-10 text-lg") {
  const f = AVATAR_FRAMES.find((x) => x.id === frameId) || AVATAR_FRAMES[0];
  return `<span class="avatar-wrap ${f.cls} ${sizeCls}" style="background: var(--accent-soft); color: var(--accent);">${emoji}${f.badge ? `<span class="frame-badge-icon">${f.badge}</span>` : ""}</span>`;
}

// ==========================================================================
// 5. APPLY THEME, MODE, SURFACE & SHADER FX
// ==========================================================================
function applyAppearance() {
  const prefs = getUserPrefs();
  const requestedTheme = THEMES.find((t) => t.id === prefs.theme) || THEMES[0];
  const themeObj = isThemeUnlocked(requestedTheme) ? requestedTheme : THEMES[0];
  const mode = prefs.mode === "light" ? "light" : "dark";
  const pal = themeObj[mode];
  const root = document.documentElement;
  const body = document.body;

  const activeSurfObj = SURFACE_OPTIONS.find((s) => s.id === prefs.surface) || SURFACE_OPTIONS[0];
  const effectiveSurface = isCosmeticUnlocked(activeSurfObj.reqAch) ? activeSurfObj.id : "default";
  const activeFrameObj = AVATAR_FRAMES.find((f) => f.id === prefs.avatarFrame) || AVATAR_FRAMES[0];
  const effectiveFrame = isCosmeticUnlocked(activeFrameObj.reqAch) ? activeFrameObj.id : "none";

  root.setAttribute("data-theme", themeObj.id);
  root.setAttribute("data-mode", mode);
  root.setAttribute("data-surface", effectiveSurface);
  body.setAttribute("data-surface", effectiveSurface);

  if (prefs.forceSurface && (themeObj.tier === "promax" || themeObj.tier === "plus")) {
    body.setAttribute("data-force-surface", "1");
  } else {
    body.removeAttribute("data-force-surface");
  }

  SHADER_FX_LIST.forEach((fx) => {
    const val = prefs.fx?.[fx.key] && isCosmeticUnlocked(fx.reqAch) ? "1" : "0";
    root.setAttribute(fx.attr, val);
    body.setAttribute(fx.attr, val);
  });

  const cssVars = {
    "--bg-base": pal.bgBase, "--bg-grad": pal.bgGrad, "--card-bg": pal.cardBg,
    "--card-solid": pal.cardSolid, "--card-sub": pal.cardSub, "--card-border": pal.cardBorder,
    "--glass-bar": pal.glassBar, "--text-main": pal.textMain, "--text-sub": pal.textSub,
    "--accent": pal.accent, "--accent-2": pal.accent2, "--accent-soft": pal.accentSoft,
    "--accent-text": pal.accentText, "--success": pal.success, "--warning": pal.warning,
    "--danger": pal.danger, "--fuel-top": pal.fuelTop, "--fuel-mid": pal.fuelMid,
    "--fuel-bot": pal.fuelBot, "--promax-border": pal.promaxBorder,
    "--promax-glow": pal.promaxGlow, "--track-bg": pal.trackBg
  };
  Object.entries(cssVars).forEach(([k, v]) => root.style.setProperty(k, v));

  body.classList.remove("tier-normal", "tier-premium", "tier-pro", "tier-promax", "tier-plus");
  body.classList.add(`tier-${themeObj.tier}`);
  body.classList.toggle("lite-mode", Boolean(prefs.liteMode));

  const me = getActiveMember();
  const f = AVATAR_FRAMES.find((x) => x.id === effectiveFrame) || AVATAR_FRAMES[0];
  const surf = SURFACE_OPTIONS.find((s) => s.id === effectiveSurface) || SURFACE_OPTIONS[0];
  const modeShort = mode === "light" ? "Light" : "Dark";
  const fxCount = SHADER_FX_LIST.filter((x) => prefs.fx?.[x.key] && isCosmeticUnlocked(x.reqAch)).length;

  document.getElementById("pillName").textContent = me.name;
  document.getElementById("pillAvatarWrap").className = `avatar-wrap ${f.cls} w-7 h-7 text-xs font-bold`;
  document.getElementById("pillAvatar").textContent = me.emoji;

  const homeWrap = document.getElementById("homeAvatarWrap");
  homeWrap.className = `avatar-wrap ${f.cls} w-12 h-12 text-2xl active:scale-95 transition`;
  homeWrap.innerHTML = `<span id="homeAvatarIcon">${me.emoji}</span>${f.badge ? `<span class="frame-badge-icon" style="font-size:13px;">${f.badge}</span>` : ""}`;

  document.getElementById("homeGreeting").textContent = `สวัสดี, ${me.name} 👋`;
  document.getElementById("btnModeToggle").textContent = mode === "light" ? "☀️" : "🌙";
  document.getElementById("quickSurfaceIcon").textContent = surf.icon;
  document.getElementById("quickSurfaceLabel").textContent = surf.id === "liquid-glass" ? "Glass" : surf.name.split(" ")[0];
  document.getElementById("headerTierPill").textContent = `${themeObj.icon} ${themeObj.name} • ${themeObj.tierLabel} • ${modeShort}`;
  document.getElementById("headerSurfacePill").textContent = `${surf.icon} ${surf.name}${fxCount ? ` +${fxCount}FX` : ""}`;
  document.getElementById("homeActiveFxBadge").textContent = `${surf.icon} ${surf.name}${fxCount ? ` • ${fxCount} FX` : ""}`;
  document.getElementById("moreThemeSub").textContent = `${themeObj.name} (${modeShort}) • ${surf.name}`;
  document.getElementById("moreMemberSub").textContent = `${me.emoji} ${me.name} (จำไว้ในเครื่องนี้)`;
  document.getElementById("moreLiteBtn").textContent = prefs.liteMode ? "เปิดอยู่" : "ปิดอยู่";
  document.getElementById("btnLiteToggle").textContent = prefs.liteMode ? "🔋" : "⚡";
  document.getElementById("splashThemeLabel").textContent = `${themeObj.icon} ${themeObj.name} • ${modeShort} Mode • ${surf.name}`;

  rebuildBackgroundParticles();
  renderAllViews();
  syncCardEffects();
}

// ==========================================================================
// 6. IDENTITY MODAL ("คุณคือใคร?")
// ==========================================================================
function openIdentityModal(isMandatory = false) {
  const modal = document.getElementById("identityModal");
  const closeBtn = document.getElementById("identityCloseBtn");
  const list = document.getElementById("identityList");

  closeBtn.classList.toggle("hidden", isMandatory);
  modal.dataset.mandatory = isMandatory ? "1" : "0";

  list.innerHTML = MEMBERS.map((m) => {
    const isSel = !isMandatory && m.id === state.currentUserId;
    const mPrefs = getUserPrefs(m.id);
    const fObj = AVATAR_FRAMES.find((x) => x.id === mPrefs.avatarFrame) || AVATAR_FRAMES[0];
    const safeFrame = isCosmeticUnlocked(fObj.reqAch, m.id) ? fObj.id : "none";
    return `
      <button type="button" data-pick-identity="${m.id}" class="apple-sub p-3.5 rounded-2xl flex flex-col items-center gap-2 active:scale-95 transition border-2" style="border-color: ${isSel ? "var(--accent)" : "var(--card-border)"};">
        ${avatarHTML(m.emoji, safeFrame, "w-12 h-12 text-2xl")}
        <div class="text-center">
          <div class="text-xs font-extrabold t-main">${m.name}</div>
          <div class="text-[10px] t-muted mt-0.5">${isSel ? "กำลังใช้งาน" : "แตะเพื่อเลือก"}</div>
        </div>
        ${isSel ? `<span class="text-[9px] font-bold px-2 py-0.5 rounded-full" style="background:var(--accent); color:var(--accent-text);">✓ คุณ</span>` : ""}
      </button>`;
  }).join("");

  list.querySelectorAll("[data-pick-identity]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosenId = btn.getAttribute("data-pick-identity");
      state.currentUserId = chosenId;
      state.needsFirstTimeIdentity = false;
      localStorage.setItem("sh_user_id", chosenId);
      modal.classList.add("hidden");
      playMicroSound("success");
      spawnCelebration("confetti", 26);
      applyAppearance();
      const chosen = getActiveMember();
      showIsland(`ยินดีต้อนรับ ${chosen.emoji} ${chosen.name} (จำไว้ในเครื่องนี้แล้ว)`, "👋");
    });
  });

  modal.classList.remove("hidden");
  syncCardEffects();
}

// ==========================================================================
// 7. DELETE TRANSACTION & DELETE SLIP (พร้อมแจ้งเตือนรายละเอียดและผลกระทบชัดเจน)
// ==========================================================================
function describeTransactionForDelete(type, txId) {
  const details = [];
  let title = "ลบรายการธุรกรรม";
  let summary = "คุณกำลังจะลบรายการนี้ออกจากระบบ";
  let impactText = "⚠️ การลบรายการนี้ไม่สามารถกู้คืนได้";

  if (type === "deposit") {
    const item = cleanList(state.monthData?.fundDeposits).find((x) => x.id === txId);
    const m = getMemberById(item?.memberId);
    const slips = item ? getDepositSlips(item) : [];
    const wk = item ? getDepositWeekNum(item) : null;
    title = "ยืนยันลบรายการโอนเข้ากองกลาง";
    summary = "ระบบกำลังจะลบรายการโอนเข้ากองกลางนี้ทั้งรายการ (รวมยอดเงินและสลิปที่ผูกอยู่ทั้งหมด)";
    details.push(
      { label: "ประเภท", value: `📥 โอนเข้ากองกลาง${wk ? ` (สัปดาห์ที่ ${wk})` : ""}` },
      { label: "ผู้โอน", value: `${m.emoji} ${m.name}` },
      { label: "จำนวนเงิน", value: Number(item?.amount) > 0 ? `+${formatBaht(item.amount)}` : "0 ฿ (แนบเฉพาะสลิป)" },
      { label: "วันที่ / หมายเหตุ", value: `${item?.date || "-"} • ${item?.note || "-"}` },
      { label: "สลิปที่แนบ", value: `${slips.length} ใบ` }
    );
    impactText = Number(item?.amount) > 0
      ? `⚠️ ผลกระทบ: ยอดกองกลางคงเหลือจะลดลง ${formatBaht(item.amount)} ทันที และสถานะสัปดาห์ของ ${m.name} อาจเปลี่ยนกลับเป็นค้างชำระ (สลิปทั้ง ${slips.length} ใบจะถูกลบไปด้วย) หากต้องการแค่เปลี่ยนรูปสลิปผิด แนะนำให้กด "ลบสลิปนี้" แทน`
      : "⚠️ ผลกระทบ: รายการแนบสลิปนี้จะถูกลบออกทั้งหมด (ไม่กระทบยอดเงินกองกลาง)";
  } else if (type === "withdrawal") {
    const item = cleanList(state.monthData?.fundWithdrawals).find((x) => x.id === txId);
    const m = getMemberById(item?.memberId);
    const slips = item ? getWithdrawalSlips(item) : [];
    title = "ยืนยันลบรายการเบิกเงินกองกลาง";
    summary = "ระบบกำลังจะลบรายการเบิกเงินกองกลางนี้ทั้งรายการ (รวมยอดเบิกและสลิปใบเสร็จทั้งหมด)";
    details.push(
      { label: "ประเภท", value: "💸 เบิกเงินจากกองกลาง" },
      { label: "ผู้เบิก", value: `${m.emoji} ${m.name}` },
      { label: "รายการสินค้า", value: item?.summaryText || "เบิกกองกลาง" },
      { label: "จำนวนเงินเบิก", value: `-${formatBaht(item?.amount || 0)}` },
      { label: "วันที่ / สลิป", value: `${item?.date || "-"} • ${slips.length} ใบ` }
    );
    impactText = `⚠️ ผลกระทบ: ยอดเงินกองกลางคงเหลือจะเพิ่มขึ้นคืนกลับ +${formatBaht(item?.amount || 0)} ทันที และสลิปใบเสร็จทั้ง ${slips.length} ใบจะถูกลบออก ไม่สามารถกู้คืนได้`;
  } else if (type === "bill") {
    const cur = cleanList(state.monthData?.billTransactions?.length ? state.monthData.billTransactions : state.monthData?.billSlips);
    const item = cur.find((x) => x.id === txId);
    const m = getMemberById(item?.memberId);
    title = "ยืนยันลบรายการจ่ายบิลบ้าน";
    summary = "ระบบกำลังจะลบประวัติการโอนจ่ายบิลบ้านรายการนี้";
    details.push(
      { label: "ประเภท", value: "🏠 จ่ายบิลบ้าน" },
      { label: "ผู้จ่าย", value: `${m.emoji} ${m.name}` },
      { label: "รายละเอียด", value: item?.label || "จ่ายบิลบ้าน" },
      { label: "จำนวนเงิน", value: formatBaht(item?.amount || 0) },
      { label: "วันที่", value: item?.date || "-" }
    );
    impactText = "⚠️ ผลกระทบ: ประวัติและสลิปของรายการจ่ายบิลนี้จะถูกลบออกจากเดือนนี้ ไม่สามารถกู้คืนได้";
  } else if (type === "advance") {
    const item = cleanList(state.monthData?.advances).find((x) => x.id === txId);
    const m = getMemberById(item?.payerId);
    title = "ยืนยันลบรายการสำรองจ่าย";
    summary = "ระบบกำลังจะลบรายการสำรองจ่ายนี้และคำนวณยอดเคลียร์ใหม่";
    details.push(
      { label: "ประเภท", value: "🛒 สำรองจ่าย" },
      { label: "ผู้สำรองจ่าย", value: `${m.emoji} ${m.name}` },
      { label: "รายการ", value: item?.title || "ค่าใช้จ่าย" },
      { label: "จำนวนเงิน", value: formatBaht(item?.amount || 0) },
      { label: "วันที่", value: item?.date || "-" }
    );
    impactText = `⚠️ ผลกระทบ: ยอดสำรองจ่าย ${formatBaht(item?.amount || 0)} จะถูกลบออก และยอดที่ต้องคืนจากกองกลางจะถูกคำนวณใหม่ทันที`;
  } else if (type === "settlement") {
    const item = cleanList(state.monthData?.settlements).find((x) => x.id === txId);
    title = "ยืนยันลบรายการคืนเงินสำรองจ่าย";
    summary = "ระบบกำลังจะลบรายการคืนเงินสำรองจ่ายจากกองกลางนี้";
    details.push(
      { label: "ประเภท", value: "🏦 คืนสำรองจ่ายจากกองกลาง" },
      { label: "รายละเอียด", value: item?.note || "-" },
      { label: "จำนวนเงิน", value: formatBaht(item?.amount || 0) },
      { label: "วันที่", value: item?.date || "-" }
    );
    impactText = item?.deductFromFund
      ? `⚠️ ผลกระทบ: ยอดคืนเงิน ${formatBaht(item?.amount || 0)} จะถูกคืนกลับเข้ายอดกองกลาง และกลับมาค้างคืนให้ผู้สำรองจ่ายตามเดิม`
      : `⚠️ ผลกระทบ: ยอดเคลียร์คืน ${formatBaht(item?.amount || 0)} จะถูกยกเลิกและกลับมาค้างเคลียร์ตามเดิม`;
  } else if (type === "fuel") {
    const [wkStr, memberId] = String(txId).split("::");
    const p = state.monthData?.fuelRounds?.[wkStr]?.paidMembers?.[memberId];
    const m = getMemberById(memberId);
    title = "ยืนยันลบรายการจ่ายค่าน้ำมัน";
    summary = `ระบบกำลังจะลบการจ่ายค่าน้ำมันสัปดาห์ที่ ${wkStr} ของ ${m.name}`;
    details.push(
      { label: "ประเภท", value: `⛽ ค่าน้ำมัน สัปดาห์ที่ ${wkStr}` },
      { label: "ผู้จ่าย", value: `${m.emoji} ${m.name}` },
      { label: "จำนวนเงิน", value: formatBaht(p?.amount || 0) },
      { label: "วันที่", value: p?.date || "-" }
    );
    impactText = `⚠️ ผลกระทบ: สถานะค่าน้ำมันสัปดาห์ที่ ${wkStr} ของ ${m.name} จะเปลี่ยนกลับเป็น "ยังไม่ได้จ่าย" และสลิปจะถูกลบออก`;
  }

  return { title, summary, details, impactText };
}

async function deleteTransaction(type, txId, { onDeleted = null, rowEl = null } = {}) {
  if (!state.monthData || !txId) return false;
  const info = describeTransactionForDelete(type, txId);
  const ok = await confirmActionDialog({
    icon: "🗑️",
    title: info.title,
    summary: info.summary,
    details: info.details,
    impactText: info.impactText,
    confirmText: "ยืนยันลบรายการนี้",
    cancelText: "ยกเลิก"
  });
  if (!ok) return false;

  try {
    if (rowEl) {
      playMicroSound("tap");
      await animateListTrimCollapse(rowEl);
    }

    const placeholder = [{ id: "_empty", amount: 0, _empty: true }];
    if (type === "deposit") {
      const res = await deleteFundDeposit(state.monthKey, txId);
      state.monthData.fundDeposits = res.fundDeposits;
    } else if (type === "withdrawal") {
      const res = await deleteFundWithdrawal(state.monthKey, txId);
      state.monthData.fundWithdrawals = res.fundWithdrawals;
    } else {
      const patch = {};
      if (type === "bill") {
        const cur = cleanList(state.monthData.billTransactions?.length ? state.monthData.billTransactions : state.monthData.billSlips);
        const next = cur.filter((x) => x.id !== txId);
        patch.billTransactions = next.length > 0 ? next : placeholder;
        patch.billSlips = patch.billTransactions;
      } else if (type === "advance") {
        const next = cleanList(state.monthData.advances).filter((x) => x.id !== txId);
        patch.advances = next.length > 0 ? next : placeholder;
      } else if (type === "settlement") {
        const next = cleanList(state.monthData.settlements).filter((x) => x.id !== txId);
        patch.settlements = next.length > 0 ? next : placeholder;
      } else if (type === "fuel") {
        const [wkStr, memberId] = String(txId).split("::");
        const fuelRounds = structuredClone(state.monthData.fuelRounds || {});
        if (fuelRounds[wkStr]?.paidMembers?.[memberId]) {
          delete fuelRounds[wkStr].paidMembers[memberId];
          patch.fuelRounds = fuelRounds;
        }
      }
      await updateMonthField(state.monthKey, patch);
    }

    renderAllViews();
    showIsland("ลบรายการธุรกรรมเรียบร้อยแล้ว", "🗑️");
    if (typeof onDeleted === "function") onDeleted();
    return true;
  } catch (err) {
    console.error("deleteTransaction failed:", err);
    renderAllViews();
    showIsland("ลบรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", "⚠️");
    return false;
  }
}

async function deleteSlipFromTransaction(type, txId, slipUrl, { slipLabel = "", onDeleted = null, rowEl = null } = {}) {
  if (!state.monthData || !txId || !slipUrl) return false;

  const details = [];
  let title = "ยืนยันลบรูปสลิปนี้";
  let summary = "คุณกำลังจะลบรูปสลิปที่แนบผิดออกจากรายการนี้";
  let impactText = "ℹ️ ระบบจะลบเฉพาะรูปสลิปนี้ออกเท่านั้น ยอดเงินของรายการจะยังคงอยู่เหมือนเดิม และคุณสามารถแนบสลิปใหม่แทนได้ทันที";

  if (type === "deposit") {
    const dep = cleanList(state.monthData.fundDeposits).find((d) => d.id === txId);
    const m = getMemberById(dep?.memberId);
    const wk = dep ? getDepositWeekNum(dep) : null;
    const slips = dep ? getDepositSlips(dep) : [];
    const isEmptyAfter = Number(dep?.amount) <= 0 && slips.length <= 1;
    details.push(
      { label: "รายการ", value: `📥 โอนเข้ากองกลาง${wk ? ` (สัปดาห์ที่ ${wk})` : ""}` },
      { label: "เจ้าของสลิป", value: `${m.emoji} ${m.name}` },
      { label: "สลิปที่จะลบ", value: slipLabel || `1 จาก ${slips.length} ใบ` },
      { label: "ยอดโอนของรายการ", value: Number(dep?.amount) > 0 ? formatBaht(dep.amount) : "0 ฿ (แนบเฉพาะสลิป)" }
    );
    impactText = isEmptyAfter
      ? "⚠️ รายการนี้เป็นรายการแนบสลิปอย่างเดียว (0 ฿) และเหลือสลิปนี้เป็นใบสุดท้าย เมื่อลบแล้วรายการนี้จะถูกลบออกไปด้วย (ไม่กระทบยอดเงิน)"
      : `ℹ️ ระบบจะลบเฉพาะรูปสลิปนี้ออก ยอดเงินโอน ${formatBaht(dep?.amount || 0)} ของ ${m.name} จะยังคงอยู่เหมือนเดิม และสามารถแนบสลิปที่ถูกต้องเพิ่มได้ทันที`;
  } else if (type === "withdrawal") {
    const w = cleanList(state.monthData.fundWithdrawals).find((x) => x.id === txId);
    const m = getMemberById(w?.memberId);
    const slips = w ? getWithdrawalSlips(w) : [];
    details.push(
      { label: "รายการ", value: `💸 เบิกกองกลาง • ${w?.summaryText || "-"}` },
      { label: "ผู้เบิก", value: `${m.emoji} ${m.name}` },
      { label: "สลิปที่จะลบ", value: slipLabel || `1 จาก ${slips.length} ใบ` },
      { label: "ยอดเบิกของรายการ", value: `-${formatBaht(w?.amount || 0)}` }
    );
    impactText = `ℹ️ ระบบจะลบเฉพาะรูปสลิปใบเสร็จนี้ออก ยอดเบิกเงิน -${formatBaht(w?.amount || 0)} จะยังคงอยู่เหมือนเดิม และคุณสามารถแนบสลิปใบเสร็จใหม่เพิ่มได้ทันที`;
  } else {
    const typeName = type === "bill" ? "🏠 จ่ายบิลบ้าน" : type === "advance" ? "🛒 สำรองจ่าย" : type === "settlement" ? "⚖️ โอนคืนสำรองจ่าย" : "⛽ ค่าน้ำมัน";
    details.push(
      { label: "รายการ", value: typeName },
      { label: "การดำเนินการ", value: "ลบรูปสลิปที่แนบไว้ออก" }
    );
  }

  const ok = await confirmActionDialog({
    icon: "🖼️",
    title,
    summary,
    details,
    impactText,
    confirmText: "ยืนยันลบสลิปนี้",
    cancelText: "ยกเลิก"
  });
  if (!ok) return false;

  try {
    if (rowEl) {
      playMicroSound("tap");
      await animateListTrimCollapse(rowEl);
    }

    if (type === "deposit") {
      const res = await removeSlipFromFundDeposit(state.monthKey, { depositId: txId, slipUrl });
      state.monthData.fundDeposits = res.fundDeposits;
    } else if (type === "withdrawal") {
      const res = await removeSlipFromFundWithdrawal(state.monthKey, { withdrawalId: txId, slipUrl });
      state.monthData.fundWithdrawals = res.fundWithdrawals;
    } else if (type === "bill") {
      const cur = cleanList(state.monthData.billTransactions?.length ? state.monthData.billTransactions : state.monthData.billSlips);
      const next = cur.map((x) => (x.id === txId ? { ...x, slipUrl: "", url: "" } : x));
      await updateMonthField(state.monthKey, { billTransactions: next, billSlips: next });
    } else if (type === "advance") {
      const next = cleanList(state.monthData.advances).map((x) => (x.id === txId ? { ...x, slipUrl: "", url: "" } : x));
      await updateMonthField(state.monthKey, { advances: next });
    } else if (type === "settlement") {
      const next = cleanList(state.monthData.settlements).map((x) => (x.id === txId ? { ...x, slipUrl: "", url: "" } : x));
      await updateMonthField(state.monthKey, { settlements: next });
    } else if (type === "fuel") {
      const [wkStr, memberId] = String(txId).split("::");
      const fuelRounds = structuredClone(state.monthData.fuelRounds || {});
      if (fuelRounds[wkStr]?.paidMembers?.[memberId]) {
        fuelRounds[wkStr].paidMembers[memberId].slipUrl = "";
        await updateMonthField(state.monthKey, { fuelRounds });
      }
    }

    renderAllViews();
    showIsland("ลบรูปสลิปเรียบร้อยแล้ว", "🗑️");
    if (typeof onDeleted === "function") onDeleted();
    return true;
  } catch (err) {
    console.error("deleteSlipFromTransaction failed:", err);
    renderAllViews();
    showIsland("ลบรูปสลิปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", "⚠️");
    return false;
  }
}

// ==========================================================================
// 8. RENDER ALL 6 TABS (HOME, BILLS, FUND, FUEL, REAL BANK, MORE)
// ==========================================================================
function renderAllViews() {
  renderDateAndMonth();
  renderHomeTab();
  renderBillsTab();
  renderFundTab();
  renderFuelTab();
  renderBankTab();
  renderMoreTab();
  renderDockBadges();
  syncCardEffects();
}

function setSubtabActionDot(btnId, baseLabel, count) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.innerHTML = count > 0
    ? `${baseLabel}<span class="action-subtab-dot">!</span>`
    : baseLabel;
}

function renderDockBadges() {
  const meId = state.currentUserId;
  const curWk = getDefaultWeekForMonth(state.monthKey);

  // 1) Home badge: undone house routines owned by current user
  const routines = state.globalData?.routines || [];
  const orderedRoutines = getOrderedRoutines(routines);
  const myPendingDuties = orderedRoutines.filter((r) => !r.doneThisWeek && r.currentMember?.id === meId).length;

  // 2) Bills badge: unpaid bill categories for current user
  let myUnpaidBills = 0;
  if (state.monthData) {
    const billsSummary = calculateBillsSummary(state.monthData);
    const myBillRow = billsSummary.memberStatus?.find((x) => x.member.id === meId);
    if (myBillRow) {
      myUnpaidBills = BILL_CATEGORIES.filter(
        (cat) => (Number(myBillRow.categoryShares?.[cat.key]) || 0) > 0 && !myBillRow.categories?.[cat.key]
      ).length;
    }
  }

  // 3) Fund badge: unpaid weekly shared fund for current user up to current week + owed settlements
  let myFundWeeklyCount = 0;
  let mySettleOwedCount = 0;
  if (state.monthData) {
    const df = computeDepositDrivenFund(state.monthData);
    const myFundStatus = df.getWeekStatus(meId, curWk);
    if (!myFundStatus.isPaid) {
      myFundWeeklyCount = Math.max(1, myFundStatus.unpaidWeeksCount || 1);
    }
    const settle = computeCumulativeSettlementPlan(state.allMonthsData, state.monthKey, state.monthData);
    mySettleOwedCount = settle.transfers.filter((t) => t.from?.id === meId).length;
  }
  const myFundActions = myFundWeeklyCount + mySettleOwedCount;

  // 4) Fuel badge: unpaid active fuel rounds for current user
  let myUnpaidFuel = 0;
  if (state.monthData) {
    for (let w = 1; w <= 4; w++) {
      const fl = getFuelRoundInfo(state.monthData, w);
      if (fl.totalAmount > 0 && !fl.completed && !fl.paidMembers?.[meId]?.paid) {
        myUnpaidFuel += 1;
      }
    }
  }

  updateBadgePop(document.getElementById("dockBadge-home"), myPendingDuties);
  updateBadgePop(document.getElementById("dockBadge-bills"), myUnpaidBills);
  updateBadgePop(document.getElementById("dockBadge-fund"), myFundActions);
  updateBadgePop(document.getElementById("dockBadge-fuel"), myUnpaidFuel);
  updateBadgePop(document.getElementById("dockBadge-bank"), 0);
  updateBadgePop(document.getElementById("dockBadge-more"), 0);

  // Clean in-page '!' indicators paired with dock badges
  const payBillBtn = document.getElementById("openPaySheetBtn");
  if (payBillBtn) {
    payBillBtn.classList.toggle("action-target-btn", myUnpaidBills > 0);
    let pin = payBillBtn.querySelector(".action-pin-badge");
    if (myUnpaidBills > 0) {
      if (!pin) {
        pin = document.createElement("span");
        pin.className = "action-pin-badge";
        payBillBtn.appendChild(pin);
      }
      pin.textContent = "!";
    } else if (pin) {
      pin.remove();
    }
  }

  setSubtabActionDot("fundTab-weekly", "รายสัปดาห์", myFundWeeklyCount);
  setSubtabActionDot("fundTab-settle", "เคลียร์ยอด", mySettleOwedCount);
}

function renderDateAndMonth() {
  const now = new Date();
  document.getElementById("todayDateLabel").textContent = `${DAY_FULL_TH[now.getDay()]}ที่ ${now.getDate()} ${formatMonthLabel(getCurrentMonthKey(0))}`;
  const mLabel = formatMonthLabel(state.monthKey);
  document.getElementById("topMonthLabel").textContent = mLabel;
  document.querySelectorAll(".month-inline").forEach((el) => { el.textContent = mLabel; });
}

// --- TAB 1: HOME (CLEAN RESIDENT ACTIONS + CURRENT-WEEK SHARED FUND ALERT) ---
function renderHomeTab() {
  const curWk = getDefaultWeekForMonth(state.monthKey);
  const weekBadgeEl = document.getElementById("homeWeekBadge");
  if (weekBadgeEl) weekBadgeEl.textContent = `สัปดาห์ที่ ${curWk}`;

  const routines = state.globalData?.routines || [];
  const ordered = getOrderedRoutines(routines);
  const box = document.getElementById("homeRoutinesList");

  if (ordered.length === 0) {
    box.innerHTML = `<div class="apple-sub rounded-2xl p-3 text-center text-xs t-muted">ยังไม่มีเวรประจำบ้าน</div>`;
  } else {
    // Always surface any undone routine owned by current user directly (so Home badge matches visible action!)
    const myUndone = ordered.filter((r) => !r.doneThisWeek && r.currentMember.id === state.currentUserId);
    const featured = myUndone.length > 0 ? myUndone : [ordered[0]];
    const featuredIds = new Set(featured.map((r) => r.id));
    const others = ordered.filter((r) => !featuredIds.has(r.id));

    const renderFeaturedRoutineCard = (r) => {
      const isMine = r.currentMember.id === state.currentUserId;
      const dayTag = r.doneThisWeek
        ? "เสร็จแล้ว"
        : r.isToday
        ? "วันนี้"
        : `${DAY_NAMES_TH[r.dayOfWeek]} (อีก ${r.daysUntil} วัน)`;
      const nextText = r.nextQueue.map((m) => m.name).join(" ➔ ");

      let actionHtml = "";
      if (!r.doneThisWeek) {
        actionHtml = isMine
          ? `<div class="relative flex-shrink-0"><button data-complete-routine="${r.id}" type="button" class="btn-accent action-target-btn px-3 py-2 rounded-xl text-xs font-bold flex-shrink-0">ทำเลย ✓</button><span class="action-pin-badge">!</span></div>`
          : `<span class="apple-sub px-2.5 py-1.5 rounded-xl text-[10px] font-bold t-muted flex-shrink-0">🔒 คิว ${r.currentMember.name}</span>`;
      } else {
        actionHtml = `<button data-next-queue="${r.id}" type="button" class="apple-sub px-2.5 py-2 rounded-xl text-[11px] font-bold t-accent flex-shrink-0">⏭️ วนคิว</button>`;
      }

      return `
        <div class="apple-sub rounded-2xl p-3 space-y-2 border ${isMine && !r.doneThisWeek ? "my-card-highlight action-target-card" : ""}">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-10 h-10 rounded-2xl flex items-center justify-center text-xl flex-shrink-0" style="background: var(--accent-soft);">${r.icon || "📌"}</span>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="text-sm font-extrabold t-main truncate ${r.doneThisWeek ? "line-through opacity-60" : ""}">${r.title}</span>
                  <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0" style="background: var(--accent-soft); color: var(--accent);">${dayTag}</span>
                </div>
                <div class="text-[11px] font-bold mt-0.5 ${isMine && !r.doneThisWeek ? "t-warning" : "t-muted"}">
                  ${r.doneThisWeek
                    ? `✅ ${r.currentMember.emoji} ${r.currentMember.name} ทำเสร็จแล้ว`
                    : isMine
                    ? `🔥 เวรของคุณ (${r.currentMember.emoji} ${r.currentMember.name})`
                    : `${r.currentMember.emoji} ${r.currentMember.name} • ถัดไป ${nextText || "-"}`}
                </div>
              </div>
            </div>
            ${actionHtml}
          </div>
        </div>`;
    };

    box.innerHTML = `
      ${featured.map(renderFeaturedRoutineCard).join("")}
      ${others.length > 0
        ? `<button id="toggleOtherRoutinesBtn" type="button" class="w-full py-0.5 text-[11px] font-bold t-muted">${state.showAllRoutines ? "ซ่อน ▴" : `เวรอื่น ๆ (+${others.length}) ▾`}</button>`
        : ""}
      ${state.showAllRoutines && others.length > 0
        ? `<div class="space-y-1.5">${others.map((r) => {
            const isMine = r.currentMember.id === state.currentUserId;
            return `
            <div class="apple-sub rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
              <div class="min-w-0"><strong>${r.icon || "📌"} ${r.title}</strong><div class="text-[10px] t-muted">${DAY_NAMES_TH[r.dayOfWeek]} • ${r.currentMember.emoji} ${r.currentMember.name}</div></div>
              ${!r.doneThisWeek && isMine
                ? `<button data-complete-routine="${r.id}" type="button" class="btn-accent px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex-shrink-0">ทำเลย ✓</button>`
                : r.doneThisWeek
                ? `<button data-next-queue="${r.id}" type="button" class="apple-sub px-2 py-1 rounded-lg text-[10px] font-bold t-success flex-shrink-0">✅ เสร็จแล้ว</button>`
                : `<span class="text-[10px] font-bold t-muted flex-shrink-0">🔒 รอ ${r.currentMember.name}</span>`}
            </div>`;
          }).join("")}</div>`
        : ""}
    `;

    box.querySelectorAll("[data-complete-routine]").forEach((btn) => {
      btn.addEventListener("click", () => completeRoutine(btn.getAttribute("data-complete-routine"), btn));
    });
    box.querySelectorAll("[data-next-queue]").forEach((btn) => {
      btn.addEventListener("click", () => advanceRoutineQueue(btn.getAttribute("data-next-queue")));
    });
    box.querySelector("#toggleOtherRoutinesBtn")?.addEventListener("click", () => {
      playMicroSound("tap"); state.showAllRoutines = !state.showAllRoutines; renderHomeTab();
    });
  }

  // Upcoming Bill Due Reminder Card on Home (within 7 days or overdue unpaid)
  const billDueCard = document.getElementById("homeBillDueCard");
  if (billDueCard) {
    const dueAlerts = getUpcomingBillDueAlerts(state.monthData, state.globalData, state.currentUserId);
    if (dueAlerts.length === 0) {
      billDueCard.classList.add("hidden");
      billDueCard.innerHTML = "";
    } else {
      const hasUrgent = dueAlerts.some((a) => a.isOverdue || a.daysLeft <= 2);
      billDueCard.classList.remove("hidden");
      billDueCard.style.borderColor = hasUrgent ? "rgba(251, 113, 133, 0.55)" : "rgba(251, 191, 36, 0.45)";
      billDueCard.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold ${hasUrgent ? "t-danger" : "t-warning"}">⏰ ใกล้ครบกำหนดจ่ายบิล</span>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full apple-sub t-accent">${dueAlerts.length} รายการ</span>
        </div>
        <div class="space-y-1.5">
          ${dueAlerts.map((a) => `
            <div class="apple-sub rounded-xl px-3 py-2 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background: ${BILL_COLORS[a.key]};"></span>
                <div class="min-w-0">
                  <div class="text-xs font-bold t-main truncate">${a.label}${a.share > 0 ? ` • ${formatBaht(a.share)}` : ""}</div>
                  <div class="text-[10px] t-muted">จ่ายภายในวันที่ ${a.dueDay}${a.isNextMonth ? " (เดือนหน้า)" : " ของเดือนนี้"}</div>
                </div>
              </div>
              <span class="text-[10px] font-extrabold px-2 py-1 rounded-lg flex-shrink-0 ${a.isOverdue || a.daysLeft === 0 ? "t-danger" : "t-warning"}" style="background: ${a.isOverdue || a.daysLeft === 0 ? "rgba(251, 113, 133, 0.16)" : "rgba(251, 191, 36, 0.16)"};">${a.statusText}</span>
            </div>`).join("")}
        </div>
        <button id="homeDueJumpBillsBtn" type="button" class="w-full py-2 rounded-xl text-[11px] font-bold apple-sub t-accent active:scale-95 transition">ไปหน้าบิลบ้านเพื่อจ่าย ›</button>
      `;
      billDueCard.querySelector("#homeDueJumpBillsBtn")?.addEventListener("click", () => switchTab("bills"));
    }
  }

  // Weekly Shared Fund Card on Home: ALWAYS show cumulative balance (from Dec 2026+) + immediate unpaid prompt for current week
  const df = computeDepositDrivenFund(state.monthData);
  const cumFund = computeCumulativeFundSummary(state.allMonthsData, state.monthKey, state.monthData);
  const me = getActiveMember();
  const myStatus = df.getWeekStatus(me.id, curWk);
  const paidCount = MEMBERS.filter((m) => df.getWeekStatus(m.id, curWk).isPaid).length;

  document.getElementById("homeWeeklyFundCard").innerHTML = `
    <div class="flex items-start justify-between gap-2">
      <div>
        <div class="flex items-center gap-1.5">
          <span class="text-xs font-bold t-accent">💎 กองกลางคงเหลือ</span>
          <span class="text-[9px] font-bold px-2 py-0.5 rounded-full apple-sub t-accent">สัปดาห์ที่ ${curWk}</span>
        </div>
        <div class="text-3xl font-black t-main mt-0.5">${formatBaht(cumFund.netBalance)}</div>
      </div>
      <button id="goFundFromHomeBtn" type="button" class="apple-sub px-2.5 py-1.5 rounded-full text-[10px] font-bold t-accent active:scale-95 transition">ดูทั้งหมด ›</button>
    </div>

    ${!myStatus.isPaid
      ? `<div class="apple-sub rounded-2xl p-3 flex items-center justify-between gap-2.5 border" style="border-color: var(--warning); background: rgba(251, 191, 36, 0.10);">
          <div class="min-w-0">
            <div class="text-xs font-extrabold t-warning">🔔 สัปดาห์ที่ ${curWk} • จ่ายเงินกองกลาง</div>
            <div class="text-[11px] font-bold t-main mt-0.5">ค้าง ${formatBaht(myStatus.totalOwedUpToWeek)}${myStatus.unpaidWeeksCount > 1 ? ` (${myStatus.unpaidWeeksCount} สัปดาห์)` : ""}</div>
          </div>
          <button id="homeQuickPayFundBtn" type="button" class="btn-accent px-3.5 py-2 rounded-xl text-xs font-bold flex-shrink-0">จ่ายกองกลาง</button>
        </div>`
      : `<div class="apple-sub rounded-2xl px-3 py-2 flex items-center justify-between gap-2" style="border-color: rgba(52, 211, 153, 0.35);">
          <span class="text-xs font-bold t-success">✅ จ่ายกองกลางสัปดาห์ที่ ${curWk} แล้ว</span>
          <span class="text-[10px] t-muted">${paidCount}/${MEMBERS.length} คน</span>
        </div>`}

    <button id="toggleHomeFundBtn" type="button" class="w-full text-center text-[10px] font-bold t-muted active:opacity-70 transition">
      ${state.homeFundExpanded ? "ซ่อนสถานะเพื่อน ▴" : `สถานะสัปดาห์ที่ ${curWk} (${paidCount}/${MEMBERS.length} คน) ▾`}
    </button>

    ${state.homeFundExpanded ? `
      <div class="grid grid-cols-2 gap-1.5">
        ${MEMBERS.map((m) => {
          const st = df.getWeekStatus(m.id, curWk);
          return `<div class="apple-sub rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[11px]"><span class="font-bold t-main truncate">${m.emoji} ${m.name}</span><span class="${st.isPaid ? "t-success" : "t-warning"}">${st.isPaid ? "✅" : "🔔"}</span></div>`;
        }).join("")}
      </div>
    ` : ""}
  `;
  document.getElementById("toggleHomeFundBtn")?.addEventListener("click", () => {
    playMicroSound("tap"); state.homeFundExpanded = !state.homeFundExpanded; renderHomeTab(); syncCardEffects();
  });
  document.getElementById("goFundFromHomeBtn")?.addEventListener("click", () => switchTab("fund"));
  document.getElementById("homeQuickPayFundBtn")?.addEventListener("click", () => openWeeklyFundPaySheet(me.id, curWk, myStatus.totalOwedUpToWeek));

  const bills = calculateBillsSummary(state.monthData);
  const myBill = bills.memberStatus.find((x) => x.member.id === state.currentUserId);
  const billAmtEl = document.getElementById("homeTileBillsAmt");
  if (myBill && myBill.unpaidAmount > 0) {
    billAmtEl.textContent = `ค้าง ${formatBaht(myBill.unpaidAmount)}`;
    billAmtEl.className = "text-lg font-black t-warning";
    document.getElementById("homeTileBillsSub").textContent = "แตะเพื่อจ่ายบิล";
  } else {
    billAmtEl.textContent = "✅ จ่ายครบ";
    billAmtEl.className = "text-lg font-black t-success";
    document.getElementById("homeTileBillsSub").textContent = "ครบทั้ง 4 หมวดแล้ว";
  }

  const fl = getFuelRoundInfo(state.monthData, curWk);
  const myFuelPaid = Boolean(fl.paidMembers[me.id]?.paid);
  const fuelAmtEl = document.getElementById("homeTileFuelAmt");
  if (fl.totalAmount <= 0) {
    fuelAmtEl.textContent = "ยังไม่มีรอบ";
    fuelAmtEl.className = "text-base font-black t-muted";
    document.getElementById("homeTileFuelSub").textContent = `สัปดาห์ที่ ${curWk}`;
  } else if (fl.completed) {
    fuelAmtEl.textContent = "✅ ปิดรอบแล้ว";
    fuelAmtEl.className = "text-base font-black t-success";
    document.getElementById("homeTileFuelSub").textContent = `สัปดาห์ที่ ${curWk}`;
  } else if (myFuelPaid) {
    fuelAmtEl.textContent = "✅ โอนแล้ว";
    fuelAmtEl.className = "text-base font-black t-success";
    document.getElementById("homeTileFuelSub").textContent = `สัปดาห์ที่ ${curWk} • ${fl.paidCount}/${MEMBERS.length} คน`;
  } else {
    fuelAmtEl.textContent = `ค้าง ${formatBaht(fl.perPerson)}`;
    fuelAmtEl.className = "text-lg font-black t-warning";
    document.getElementById("homeTileFuelSub").textContent = `สัปดาห์ที่ ${curWk} • แตะเพื่อโอน`;
  }
}

function getBillDueDays(globalData = state.globalData) {
  return {
    ...DEFAULT_BILL_DUE_DAYS,
    ...(globalData?.billDueDays || {})
  };
}

function getUpcomingBillDueAlerts(monthData, globalData, memberId, now = new Date()) {
  if (!monthData) return [];
  const dueDays = getBillDueDays(globalData);
  const billsSummary = calculateBillsSummary(monthData);
  const myBillRow = billsSummary?.memberStatus?.find((x) => x.member.id === memberId);
  const payouts = monthData?.vendorPayouts || {};

  const mk = monthData.monthKey || state.monthKey || getCurrentMonthKey(0);
  const [viewY, viewM1] = mk.split("-").map(Number);
  if (!viewY || !viewM1) return [];
  const viewM = viewM1 - 1;
  const daysInViewMonth = new Date(viewY, viewM + 1, 0).getDate();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const alerts = [];
  BILL_CATEGORIES.forEach((cat) => {
    const dueDay = Number(dueDays[cat.key]) || 0;
    if (dueDay < 1 || dueDay > 31) return;

    const catTotal = Number(billsSummary?.perCategory?.[cat.key]?.total) || 0;
    const myShare = Number(myBillRow?.categoryShares?.[cat.key]) || 0;
    // แจ้งเตือนเฉพาะบิลที่มีการระบุยอดแล้ว (> 0) เท่านั้น
    if (catTotal <= 0 || myShare <= 0) return;

    const myPaid = Boolean(myBillRow?.categories?.[cat.key]);
    const vendorPaid = Boolean(payouts[cat.key]?.paid);
    if (myPaid || vendorPaid) return;

    const dueDate = new Date(viewY, viewM, Math.min(dueDay, daysInViewMonth));
    const diffDays = Math.round((dueDate - today) / 86400000);

    if (diffDays >= 0 && diffDays <= 7) {
      alerts.push({
        key: cat.key,
        label: cat.label,
        dueDay,
        daysLeft: diffDays,
        isOverdue: false,
        isNextMonth: false,
        share: myShare,
        statusText: diffDays === 0 ? "ครบกำหนดวันนี้!" : `อีก ${diffDays} วัน`
      });
    } else if (diffDays < 0) {
      alerts.push({
        key: cat.key,
        label: cat.label,
        dueDay,
        daysLeft: diffDays,
        isOverdue: true,
        isNextMonth: false,
        share: myShare,
        statusText: `เลยกำหนด ${Math.abs(diffDays)} วัน`
      });
    }
  });

  alerts.sort((a, b) => a.daysLeft - b.daysLeft);
  return alerts;
}

// --- TAB 2: BILLS (CLEAN RESIDENT VIEW — SETTINGS MOVED TO SETTINGS TAB) ---
function renderBillsTab() {
  const summary = calculateBillsSummary(state.monthData);
  const elSplit = summary.electric;
  const me = getActiveMember();
  const myBillStatus = summary.memberStatus.find((x) => x.member.id === state.currentUserId) || summary.memberStatus[0];
  const payouts = state.monthData?.vendorPayouts || {};
  const netPaidToVendor = Boolean(payouts.internet?.paid);
  const allVendorPaid = BILL_CATEGORIES.every((c) => summary.perCategory[c.key].total <= 0 || Boolean(payouts[c.key]?.paid));
  const rollover = state.monthData?.internetRollover || { enabled: false, prevAmount: 0, currentAmount: summary.perCategory.internet.total, prevLabel: "พ.ย.", dueDay: 28 };
  const dueDays = getBillDueDays();

  if (elSplit.enabled && myBillStatus) {
    document.getElementById("billsPerPersonHero").innerHTML = `${formatBaht(myBillStatus.totalDue)} <span class="text-sm font-semibold t-accent">(${me.name})</span>`;
    document.getElementById("billsTotalSub").textContent = `รวมทั้งบ้าน ${formatBaht(summary.totalBills)} • ⚡ ค่าไฟคิดตามสัดส่วน`;
  } else {
    document.getElementById("billsPerPersonHero").innerHTML = `${formatBaht(summary.totalPerPerson)} <span class="text-sm font-semibold t-accent">/คน</span>`;
    document.getElementById("billsTotalSub").textContent = `รวมทั้งบ้าน ${formatBaht(summary.totalBills)}`;
  }

  document.getElementById("billBreakdownList").innerHTML = BILL_CATEGORIES.map((cat) => {
    const info = summary.perCategory[cat.key];
    let lbl = cat.key === "internet" && rollover.enabled && !netPaidToVendor ? "ค่าเน็ต (ทบ 2 เดือน)" : cat.label;
    let displayAmt = info.perPerson;
    if (cat.key === "electric" && elSplit.enabled && myBillStatus?.electricDetail) {
      lbl = `ค่าไฟ (${formatWeight(myBillStatus.electricDetail.weight)})`;
      displayAmt = myBillStatus.electricDetail.amount;
    }
    const dueDay = Number(dueDays[cat.key]) || 0;
    return `
      <div class="apple-sub rounded-2xl p-2.5 flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background: ${BILL_COLORS[cat.key]};"></span>
          <div class="min-w-0">
            <div class="text-[11px] font-semibold t-main truncate">${lbl}</div>
            ${dueDay > 0 ? `<div class="text-[9px] t-muted">ภายในวันที่ ${dueDay}</div>` : ""}
          </div>
        </div>
        <span class="text-xs font-extrabold t-accent flex-shrink-0">${formatBaht(displayAmt)}</span>
      </div>`;
  }).join("");

  // Resident-only compact notice when Dynamic Electricity is active (hidden when OFF; settings live in Settings tab)
  const elCard = document.getElementById("electricDynamicCard");
  if (elCard) {
    if (elSplit.enabled) {
      elCard.classList.remove("hidden");
      elCard.innerHTML = `
        <div class="glass-card p-3 space-y-2 border" style="border-color: rgba(245, 158, 11, 0.45);">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold t-warning">⚡ ค่าไฟตามสัดส่วนการใช้งาน</span>
            <span class="text-[10px] font-bold t-muted">รวม ${formatBaht(elSplit.totalBill)}</span>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            ${elSplit.shares.map((sh) => {
              const isMe = sh.memberId === state.currentUserId;
              return `
                <div class="apple-sub rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1 ${isMe ? "border" : ""}" style="${isMe ? "border-color: var(--warning);" : ""}">
                  <span class="text-[11px] font-bold t-main truncate">${sh.member.emoji} ${sh.member.name}</span>
                  <span class="text-[11px] font-black t-accent flex-shrink-0">${formatBaht(sh.amount)}</span>
                </div>`;
            }).join("")}
          </div>
        </div>`;
    } else {
      elCard.classList.add("hidden");
      elCard.innerHTML = "";
    }
  }

  document.getElementById("billsLegendRow").innerHTML = BILL_CATEGORIES.map((cat) => `
    <span class="inline-flex items-center gap-1 text-[10px] font-semibold t-main">
      <span class="w-2.5 h-2.5 rounded-full" style="background: ${BILL_COLORS[cat.key]};"></span>${cat.label}
    </span>`).join("");

  // Compact resident-only status banner (no settings buttons here)
  let rolloverBannerHtml = "";
  if (allVendorPaid && summary.totalBills > 0) {
    rolloverBannerHtml = `
      <div class="glass-card px-3.5 py-2.5 flex items-center justify-between gap-2 border" style="border-color: var(--success);">
        <span class="text-xs font-extrabold t-success">✅ จ่ายบิลบ้านครบทุกหมวดแล้ว</span>
        <button id="goBankFromBillsBtn" type="button" class="apple-sub px-2.5 py-1 rounded-xl text-[10px] font-bold t-success flex-shrink-0">ดูสลิป ›</button>
      </div>`;
  } else if (netPaidToVendor) {
    rolloverBannerHtml = `
      <div class="glass-card px-3.5 py-2.5 flex items-center justify-between gap-2 border" style="border-color: var(--success);">
        <span class="text-xs font-bold t-success">✅ จ่ายค่าเน็ตแล้ว</span>
        ${payouts.internet.slipUrl ? `<button type="button" data-view-vendor-slip="${payouts.internet.slipUrl}" class="apple-sub px-2.5 py-1 rounded-xl text-[10px] font-bold t-accent">🖼️ สลิป</button>` : ""}
      </div>`;
  } else if (rollover.enabled) {
    rolloverBannerHtml = `
      <div class="glass-card px-3.5 py-2.5 flex items-center justify-between gap-2 border" style="border-color: var(--warning);">
        <span class="text-xs font-bold t-warning">🌐 ค่าเน็ตรวมยอดทบ 2 เดือน</span>
        <span class="text-xs font-black t-main flex-shrink-0">${formatBaht(summary.perCategory.internet.perPerson)}/คน</span>
      </div>`;
  }

  const sorted = [...summary.memberStatus].sort((a, b) => (a.member.id === state.currentUserId ? -1 : b.member.id === state.currentUserId ? 1 : 0));

  const listBox = document.getElementById("billsMembersList");
  listBox.innerHTML = rolloverBannerHtml + sorted.map((item) => {
    const isMe = item.member.id === state.currentUserId;
    const allPaid = item.unpaidAmount <= 0 && item.totalDue > 0;
    const mPrefs = getUserPrefs(item.member.id);
    const fObj = AVATAR_FRAMES.find((x) => x.id === mPrefs.avatarFrame) || AVATAR_FRAMES[0];
    const safeFrame = isCosmeticUnlocked(fObj.reqAch, item.member.id) ? fObj.id : "none";
    const elDetail = item.electricDetail;

    const dots = BILL_CATEGORIES.map((cat) => {
      const paid = Boolean(item.categories[cat.key]);
      const col = BILL_COLORS[cat.key];
      const catAmt = item.categoryShares?.[cat.key] ?? summary.perCategory[cat.key].perPerson;
      const detailNote = cat.key === "electric" && elSplit.enabled && elDetail
        ? ` (${formatWeight(elDetail.weight)})`
        : "";
      return `<button type="button" data-info-bill-label="${cat.label}" data-info-bill-amt="${catAmt}" data-info-bill-detail="${detailNote}" data-info-bill-paid="${paid ? "1" : "0"}" class="cat-dot"
        style="${paid ? `background:${col}; box-shadow:0 0 8px ${col}88;` : `background:transparent; border:1.5px dashed ${col}; color:${col};`}"
        title="${cat.label}">${paid ? "✓" : "•"}</button>`;
    }).join("");

    return `
      <div class="glass-card p-3 flex items-center justify-between gap-2.5 ${isMe ? "my-card-highlight" : ""}">
        <div class="flex items-center gap-2.5 min-w-0">
          ${avatarHTML(item.member.emoji, safeFrame, "w-10 h-10 text-lg")}
          <div class="min-w-0 space-y-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-sm font-extrabold t-main truncate">${item.member.name}</span>
              ${isMe ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="background:var(--accent); color:var(--accent-text);">คุณ</span>` : ""}
              ${elSplit.enabled && elDetail ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="background: rgba(245, 158, 11, 0.18); color: var(--warning);">⚡ ${formatWeight(elDetail.weight)}</span>` : ""}
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <div class="flex items-center gap-1">${dots}</div>
              <span class="text-[11px] font-bold ${allPaid ? "t-success" : "t-warning"}">${allPaid ? "✅ จ่ายครบ" : `ค้าง ${formatBaht(item.unpaidAmount)}`}</span>
            </div>
          </div>
        </div>
        <button type="button" data-open-house-pay="${item.member.id}" class="flex-shrink-0 px-3 py-2 rounded-xl text-xs font-bold active:scale-95 transition ${allPaid || !isMe ? "apple-sub t-muted" : "btn-accent"}">
          ${allPaid || !isMe ? "ดูสถานะ" : "จ่ายบิล"}
        </button>
      </div>`;
  }).join("");

  listBox.querySelector("#goBankFromBillsBtn")?.addEventListener("click", () => switchTab("bank"));
  listBox.querySelector("[data-view-vendor-slip]")?.addEventListener("click", (e) => openSlipViewer(e.currentTarget.getAttribute("data-view-vendor-slip"), "สลิปจ่ายค่าเน็ต AIS Fibre"));
  listBox.querySelectorAll("[data-info-bill-label]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playMicroSound("tap");
      const lbl = btn.getAttribute("data-info-bill-label");
      const amt = Number(btn.getAttribute("data-info-bill-amt")) || 0;
      const detail = btn.getAttribute("data-info-bill-detail") || "";
      const paid = btn.getAttribute("data-info-bill-paid") === "1";
      showIsland(`${lbl}: ${formatBaht(amt)}${detail} (${paid ? "จ่ายแล้ว" : "ค้างจ่าย"})`, paid ? "✅" : "⏳");
    });
  });
  listBox.querySelectorAll("[data-open-house-pay]").forEach((btn) => {
    btn.addEventListener("click", () => openHousePaySheet(btn.getAttribute("data-open-house-pay")));
  });
}

// --- TAB 3: FUND ---
function renderFundTab() {
  if (!state.monthData) return;
  const df = computeDepositDrivenFund(state.monthData);
  const cumFund = computeCumulativeFundSummary(state.allMonthsData, state.monthKey, state.monthData);
  const settle = computeCumulativeSettlementPlan(state.allMonthsData, state.monthKey, state.monthData);
  const pendingSettleAmt = settle.transfers.reduce((s, t) => s + t.amount, 0);

  document.getElementById("kpiBankCash").textContent = formatBaht(cumFund.netBalance);
  document.getElementById("kpiOwedBack").textContent = formatBaht(settle.totalAdvances);
  document.getElementById("kpiUsableCash").textContent = formatBaht(pendingSettleAmt);

  ["weekly", "settle", "history"].forEach((s) => {
    document.getElementById(`fundTab-${s}`).style.color = s === state.fundTab ? "var(--accent-text)" : "var(--text-sub)";
    document.getElementById(`fundView-${s}`).classList.toggle("hidden", s !== state.fundTab);
  });
  const fundSegPill = document.getElementById("fundSegPill");
  const activeFundTabBtn = document.getElementById(`fundTab-${state.fundTab}`);
  if (fundSegPill && fundSegPill.parentElement && activeFundTabBtn) {
    animateSplitPill(fundSegPill, fundSegPill.parentElement, activeFundTabBtn);
  }

  const wk = state.activeFundWeek;
  const curWk = getDefaultWeekForMonth(state.monthKey);
  const weekRate = df.getWeekRate(wk);
  const wkBox = document.getElementById("fundView-weekly");
  wkBox.innerHTML = `
    <div class="hero-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-xs font-bold t-accent">📅 กองกลาง • สัปดาห์ที่ ${wk}</span>
            ${wk === curWk ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="background: var(--accent-soft); color: var(--accent);">สัปดาห์นี้</span>` : ""}
            ${df.isCustomWeekly ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full apple-sub t-muted">ตั้งแยกสัปดาห์</span>` : ""}
          </div>
          <div class="text-2xl font-black t-main mt-0.5">
            ${weekRate > 0 ? `${formatBaht(weekRate)} <span class="text-xs font-bold t-muted">/ สัปดาห์ที่ ${wk}</span>` : `<span class="t-success">งดเก็บ</span> <span class="text-xs font-bold t-muted">(สัปดาห์ที่ ${wk})</span>`}
          </div>
        </div>
        <button id="openFundWithdrawBtn" type="button" class="btn-accent px-3 py-2 rounded-xl text-xs font-bold flex-shrink-0">💸 เบิกเงิน</button>
      </div>
      <div class="grid grid-cols-2 gap-2 text-center">
        <div class="apple-sub rounded-xl p-2"><div class="text-[10px] t-muted">เข้าเดือนนี้</div><div class="text-sm font-black t-success">${formatBaht(df.totalCollected)}</div></div>
        <div class="apple-sub rounded-xl p-2"><div class="text-[10px] t-muted">เบิกไปแล้ว</div><div class="text-sm font-black t-danger">${formatBaht(df.totalWithdrawals)}</div></div>
      </div>
      <div id="fundWeekTrack" class="seg-4">
        <div id="fundWeekPill" class="seg-4-pill"></div>
        ${[1, 2, 3, 4].map((w) => {
          const wAmt = df.getWeekRate(w);
          const subAmt = df.isCustomWeekly ? `<span class="block text-[9px] font-bold opacity-80 leading-none mt-0.5">${wAmt > 0 ? `${wAmt}฿` : "งด"}</span>` : "";
          return `<button type="button" data-select-week="${w}" class="seg-btn text-xs leading-tight" style="color: ${w === wk ? "var(--accent-text)" : "var(--text-sub)"};"><span>ส.${w}${w === curWk ? " •" : ""}</span>${subAmt}</button>`;
        }).join("")}
      </div>
    </div>

    <div class="space-y-2">
      ${MEMBERS.map((m) => {
        const st = df.getWeekStatus(m.id, wk);
        const isMe = m.id === state.currentUserId;
        const needsMyAction = isMe && !st.isPaid && wk <= curWk;
        const mPrefs = getUserPrefs(m.id);
        const fObj = AVATAR_FRAMES.find((x) => x.id === mPrefs.avatarFrame) || AVATAR_FRAMES[0];
        const safeFrame = isCosmeticUnlocked(fObj.reqAch, m.id) ? fObj.id : "none";
        const weekSlipCount = st.weekSlips.length;
        return `
          <div class="glass-card p-3 flex items-center justify-between gap-2 ${isMe ? "my-card-highlight" : ""} ${needsMyAction ? "action-target-card" : ""}">
            <div class="flex items-center gap-2.5 min-w-0">
              ${avatarHTML(m.emoji, safeFrame, "w-9 h-9 text-base")}
              <div class="min-w-0">
                <div class="text-sm font-bold t-main truncate">${m.name}</div>
                <div class="text-[11px] font-bold ${st.isPaid ? "t-success" : "t-warning"}">
                  ${st.isPaid
                    ? `✅ โอนแล้ว${weekSlipCount > 0 ? ` (${weekSlipCount} สลิป)` : ""}`
                    : `🔔 ค้าง ${formatBaht(st.remainingForWeek)}${weekSlipCount > 0 ? ` • ${weekSlipCount} สลิป` : ""}`}
                </div>
              </div>
            </div>
            <div class="flex items-center gap-1.5 flex-shrink-0">
              <button type="button" data-open-fund-slips="${m.id}" class="apple-sub px-2.5 py-2 rounded-xl text-[11px] font-bold t-accent active:scale-95 transition" title="ดูสลิป">${weekSlipCount > 1 ? `🖼️ ${weekSlipCount}` : "🖼️"}</button>
              ${st.isPaid
                ? (isMe ? `<button type="button" data-open-fund-slips="${m.id}" class="apple-sub px-2.5 py-1.5 rounded-xl text-[11px] font-bold t-success active:scale-95 transition">+ สลิป</button>` : "")
                : !isMe
                ? `<span class="apple-sub px-2.5 py-2 rounded-xl text-[10px] font-bold t-muted">รอเจ้าตัวโอน</span>`
                : needsMyAction
                ? `<div class="relative flex-shrink-0"><button type="button" data-pay-wf="${m.id}" data-pay-amt="${st.remainingForWeek}" class="btn-accent action-target-btn px-3 py-2 rounded-xl text-xs font-bold">โอน ${formatBaht(st.remainingForWeek)}</button><span class="action-pin-badge">!</span></div>`
                : `<button type="button" data-pay-wf="${m.id}" data-pay-amt="${st.remainingForWeek}" class="btn-accent px-3 py-2 rounded-xl text-xs font-bold">โอน ${formatBaht(st.remainingForWeek)}</button>`}
            </div>
          </div>`;
      }).join("")}
    </div>
  `;

  const fundWkTrack = wkBox.querySelector("#fundWeekTrack");
  const fundWkPill = wkBox.querySelector("#fundWeekPill");
  const prevFundWkBtn = fundWkTrack?.querySelector(`[data-select-week="${state.prevFundWeek}"]`);
  const curFundWkBtn = fundWkTrack?.querySelector(`[data-select-week="${wk}"]`);
  if (fundWkTrack && fundWkPill && curFundWkBtn) {
    if (state.prevFundWeek && state.prevFundWeek !== wk && prevFundWkBtn) {
      animateSplitPill(fundWkPill, fundWkTrack, prevFundWkBtn, { instant: true });
      requestAnimationFrame(() => animateSplitPill(fundWkPill, fundWkTrack, curFundWkBtn));
    } else {
      animateSplitPill(fundWkPill, fundWkTrack, curFundWkBtn, { instant: true });
    }
    state.prevFundWeek = wk;
    initDraggableTabBar(fundWkTrack, fundWkPill, "[data-select-week]", (btn) => {
      const nextWk = Number(btn.getAttribute("data-select-week"));
      if (nextWk && nextWk !== state.activeFundWeek) {
        playMicroSound("tap");
        state.prevFundWeek = state.activeFundWeek;
        state.activeFundWeek = nextWk;
        renderFundTab();
        syncCardEffects();
      }
    });
  }

  wkBox.querySelector("#openFundWithdrawBtn")?.addEventListener("click", openFundWithdrawSheet);
  wkBox.querySelectorAll("[data-select-week]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playMicroSound("tap");
      state.prevFundWeek = state.activeFundWeek;
      state.activeFundWeek = Number(btn.getAttribute("data-select-week"));
      renderFundTab();
      syncCardEffects();
    });
  });
  wkBox.querySelectorAll("[data-pay-wf]").forEach((btn) => {
    btn.addEventListener("click", () => openWeeklyFundPaySheet(btn.getAttribute("data-pay-wf"), wk, Number(btn.getAttribute("data-pay-amt"))));
  });
  wkBox.querySelectorAll("[data-open-fund-slips]").forEach((btn) => {
    btn.addEventListener("click", () => openMemberFundSlipsSheet(btn.getAttribute("data-open-fund-slips"), wk));
  });

  const stBox = document.getElementById("fundView-settle");
  const reimbList = settle.reimbursements || settle.transfers || [];
  stBox.innerHTML = `
    <div class="hero-card p-4 space-y-2.5">
      <div>
        <div class="text-xs font-bold t-accent">⚖️ เคลียร์ยอดสำรองจ่าย (คืนจากกองกลาง)</div>
        <div class="text-[11px] t-muted mt-0.5">รวมสำรองจ่ายสะสม ${formatBaht(settle.totalAdvances)} • กองกลางคงเหลือ <strong class="${cumFund.netBalance > 0 ? "t-success" : "t-danger"}">${formatBaht(cumFund.netBalance)}</strong></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button id="openFundWithdrawBtn2" type="button" class="apple-sub py-2.5 px-2 rounded-xl text-xs font-bold t-accent">💸 เบิกกองกลาง</button>
        <button id="addAdvanceBtn" type="button" class="btn-accent py-2.5 px-2 rounded-xl text-xs font-bold">+ สำรองจ่าย</button>
      </div>
    </div>
    <div class="space-y-2">
      ${reimbList.length === 0
        ? `<div class="glass-card p-4 text-center text-xs font-bold t-success">✨ ไม่มียอดค้างคืนสำรองจ่ายเดือนนี้</div>`
        : reimbList.map((r) => {
          const isMe = r.to.id === state.currentUserId;
          const itemTitles = (r.items || []).map((a) => a.title).filter(Boolean).slice(0, 3).join(", ");
          const paidPartText = r.totalReimbursed > 0 ? ` • คืนแล้ว ${formatBaht(r.totalReimbursed)}` : "";
          return `
          <div class="glass-card p-3.5 flex items-center justify-between gap-2.5 ${isMe ? "my-card-highlight" : ""}">
            <div class="min-w-0 flex-1">
              <div class="text-sm font-extrabold t-main truncate">${r.to.emoji} ${r.to.name} <span class="text-[11px] font-semibold t-muted">ต้องได้คืนจากกองกลาง</span></div>
              <div class="text-lg font-black t-warning mt-0.5">${formatBaht(r.amount)}</div>
              ${itemTitles || paidPartText ? `<div class="text-[10px] t-muted truncate mt-0.5">${escapeHtml(itemTitles)}${paidPartText}</div>` : ""}
            </div>
            <button type="button" data-settle-sheet="fund|${r.to.id}|${r.amount}" class="btn-accent px-3 py-2 rounded-xl text-xs font-bold flex-shrink-0">🏦 คืนจากกองกลาง</button>
          </div>`;
        }).join("")}
    </div>
  `;
  stBox.querySelector("#openFundWithdrawBtn2")?.addEventListener("click", openFundWithdrawSheet);
  stBox.querySelector("#addAdvanceBtn")?.addEventListener("click", openSlipOcrSheet);
  stBox.querySelectorAll("[data-settle-sheet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [fromId, toId, amt] = btn.getAttribute("data-settle-sheet").split("|");
      openSettlementPaySheet(fromId, toId, Number(amt));
    });
  });

  const bills = calculateBillsSummary(state.monthData);
  const totalOverview = bills.totalBills + df.totalCollected + df.totalWithdrawals + settle.totalAdvances;
  document.getElementById("fundDonutTotal").textContent = formatBaht(totalOverview);

  const historyItems = [];
  cleanList(state.monthData.fundDeposits).forEach((d) => {
    const m = getMemberById(d.memberId);
    const depSlips = getDepositSlips(d);
    const slipCountText = depSlips.length > 1 ? ` • ${depSlips.length} สลิป` : "";
    const dtLabel = [d.date, d.slipTime || depSlips[0]?.slipTime].filter(Boolean).join(" ") || "-";
    historyItems.push({
      id: d.id,
      type: "deposit",
      memberId: d.memberId,
      weekNum: getDepositWeekNum(d),
      icon: "📥",
      title: `${m.name} • ${d.note || "โอนเข้ากองกลาง"}`,
      sub: `${m.emoji} ${dtLabel}${slipCountText}`,
      amountText: Number(d.amount) > 0 ? `+${formatBaht(d.amount)}` : `${depSlips.length} สลิป`,
      amountCls: "t-success",
      slipUrl: depSlips[0]?.url || "",
      slips: depSlips
    });
  });
  cleanList(state.monthData.fundWithdrawals).forEach((w) => {
    const m = getMemberById(w.memberId);
    const wSlips = getWithdrawalSlips(w);
    const itemsDesc = Array.isArray(w.items) && w.items.length > 0 ? w.items.map((it) => `${it.name} (${formatBaht(it.amount)})`).join(", ") : (w.summaryText || "เบิกกองกลาง");
    const personalNote = Number(w.personalAmount) > 0 ? ` • หักส่วนตัว ${formatBaht(w.personalAmount)}` : "";
    const slipCountText = wSlips.length > 1 ? ` • ${wSlips.length} สลิป` : "";
    const dtLabel = [w.date, w.slipTime || wSlips[0]?.slipTime].filter(Boolean).join(" ") || "-";
    historyItems.push({
      id: w.id,
      type: "withdrawal",
      icon: "💸",
      title: `เบิกกองกลาง • ${itemsDesc}`,
      sub: `${m.emoji} ${m.name} • ${dtLabel}${personalNote}${slipCountText}`,
      amountText: `-${formatBaht(w.amount)}`,
      amountCls: "t-danger",
      slipUrl: wSlips[0]?.url || "",
      slips: wSlips
    });
  });
  const allBillSlips = cleanList(state.monthData.billTransactions?.length ? state.monthData.billTransactions : state.monthData.billSlips);
  allBillSlips.forEach((bt) => {
    const m = getMemberById(bt.memberId);
    historyItems.push({ id: bt.id, type: "bill", icon: "🏠", title: `${m.name} • ${bt.label || "จ่ายบิลบ้าน"}`, sub: `${m.emoji} ${bt.date || "-"}`, amountText: `+${formatBaht(bt.amount)}`, amountCls: "t-accent", slipUrl: bt.slipUrl || bt.url || "" });
  });
  Object.entries(state.monthData.fuelRounds || {}).forEach(([wkStr, r]) => {
    Object.entries(r?.paidMembers || {}).forEach(([mid, p]) => {
      if (!p?.paid) return;
      const m = getMemberById(mid);
      historyItems.push({ id: `${wkStr}::${mid}`, type: "fuel", icon: "⛽", title: `${m.name} • ค่าน้ำมัน ส.${wkStr}`, sub: `${m.emoji} ${p.date || "-"}`, amountText: `+${formatBaht(p.amount)}`, amountCls: "t-warning", slipUrl: p.slipUrl || "" });
    });
  });
  cleanList(state.monthData.advances).forEach((a) => {
    const m = getMemberById(a.payerId);
    const advSlips = getWithdrawalSlips(a);
    const slipCountText = advSlips.length > 1 ? ` • ${advSlips.length} สลิป` : "";
    const personalNote = Number(a.personalAmount) > 0 ? ` • หักส่วนตัว ${formatBaht(a.personalAmount)}` : "";
    const dtLabel = [a.date, a.slipTime || advSlips[0]?.slipTime].filter(Boolean).join(" ") || "-";
    historyItems.push({
      id: a.id,
      type: "advance",
      icon: "🛒",
      title: `สำรองจ่าย • ${a.title || a.summaryText || "ค่าใช้จ่าย"}`,
      sub: `${m.emoji} ${m.name} • ${dtLabel}${personalNote}${slipCountText}`,
      amountText: formatBaht(a.amount),
      amountCls: "t-warning",
      slipUrl: advSlips[0]?.url || "",
      slips: advSlips
    });
  });
  cleanList(state.monthData.settlements).forEach((s) => {
    const isFromFund = s.fromId === "fund";
    const fromLabel = isFromFund ? "กองกลาง" : (s.fromLabel || getMemberById(s.fromId).name);
    const toM = getMemberById(s.toId);
    historyItems.push({
      id: s.id,
      type: "settlement",
      icon: isFromFund ? "🏦" : "⚖️",
      title: s.note || `${fromLabel} ➔ ${s.toLabel || toM.name}`,
      sub: `${s.date || "-"}${s.slipTime ? ` ${s.slipTime}` : ""}`,
      amountText: isFromFund ? `-${formatBaht(s.amount)}` : formatBaht(s.amount),
      amountCls: isFromFund ? "t-danger" : "t-warning",
      slipUrl: s.slipUrl || s.url || ""
    });
  });

  const histEl = document.getElementById("fundHistoryList");
  const reversedHistory = historyItems.reverse();
  histEl.innerHTML = reversedHistory.length === 0
    ? `<div class="text-xs t-muted text-center py-3">ยังไม่มีรายการเดือนนี้</div>`
    : reversedHistory.map((h, idx) => {
        const slipCount = Array.isArray(h.slips) ? h.slips.length : (h.slipUrl ? 1 : 0);
        const showManageSlips = h.type === "withdrawal" || h.type === "deposit" || slipCount > 0;
        const slipBtnText = slipCount > 1 ? `🖼️ ${slipCount}` : slipCount === 1 ? "🖼️" : "+ สลิป";
        return `
          <div data-hist-row class="apple-sub rounded-2xl p-3 flex items-center justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="text-xs font-bold t-main truncate">${h.icon} ${h.title}</div>
              <div class="text-[10px] t-muted mt-0.5 leading-snug">${h.sub}</div>
            </div>
            <div class="flex items-center gap-1.5 flex-shrink-0">
              <div class="text-xs font-black ${h.amountCls}">${h.amountText}</div>
              ${showManageSlips ? `<button type="button" data-hist-slip-idx="${idx}" title="ดู / จัดการสลิป" class="apple-sub px-2 py-1 rounded-lg text-[10px] font-bold t-accent active:scale-90 transition">${slipBtnText}</button>` : ""}
              <button type="button" data-del-tx-type="${h.type}" data-del-tx-id="${h.id}" title="ลบรายการนี้" class="apple-sub px-2 py-1 rounded-lg text-[10px] font-bold t-danger active:scale-90 transition">🗑️</button>
            </div>
          </div>`;
      }).join("");

  histEl.querySelectorAll("[data-hist-slip-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const h = reversedHistory[Number(btn.getAttribute("data-hist-slip-idx"))];
      if (!h) return;
      if (h.type === "withdrawal") {
        openWithdrawalSlipsSheet(h.id);
        return;
      }
      if (h.type === "deposit" && (!Array.isArray(h.slips) || h.slips.length === 0)) {
        openMemberFundSlipsSheet(h.memberId, h.weekNum || state.activeFundWeek);
        return;
      }
      const viewerOptions = {
        onDeleteSlip: async (slipItem, sIdx) => {
          const urlToDel = typeof slipItem === "string" ? slipItem : slipItem?.url;
          if (!urlToDel) return;
          const total = Array.isArray(h.slips) && h.slips.length > 0 ? h.slips.length : 1;
          await deleteSlipFromTransaction(h.type, h.id, urlToDel, {
            slipLabel: total > 1 ? `สลิปที่ ${(sIdx ?? 0) + 1} จาก ${total} ใบ` : "1 ใบ",
            onDeleted: () => closeSheet()
          });
        },
        onDeleteTx: async () => {
          await deleteTransaction(h.type, h.id, { onDeleted: () => closeSheet() });
        }
      };
      if (Array.isArray(h.slips) && h.slips.length > 1) {
        openMultiSlipViewer(h.slips, h.title, `${h.sub} (${h.amountText})`, viewerOptions);
      } else {
        openSlipViewer(h.slipUrl, h.title, `${h.sub} (${h.amountText})`, viewerOptions);
      }
    });
  });
  histEl.querySelectorAll("[data-del-tx-id]").forEach((btn) =>
    btn.addEventListener("click", () =>
      deleteTransaction(btn.getAttribute("data-del-tx-type"), btn.getAttribute("data-del-tx-id"), {
        rowEl: btn.closest("[data-hist-row]")
      })
    )
  );

  if (state.currentTab === "fund" && state.fundTab === "history") {
    renderFundDonut(bills.totalBills, df.totalCollected, df.totalWithdrawals + settle.totalAdvances);
  }
}

function renderFundDonut(billsAmt, fundAmt, spendAmt) {
  const cv = document.getElementById("fundDonutCanvas");
  if (!cv || typeof window.Chart === "undefined") return;
  if (state.fundChart) state.fundChart.destroy();
  const prefs = getUserPrefs();
  const requestedTheme = THEMES.find((t) => t.id === prefs.theme) || THEMES[0];
  const themeObj = isThemeUnlocked(requestedTheme) ? requestedTheme : THEMES[0];
  const pal = themeObj[prefs.mode === "light" ? "light" : "dark"];

  state.fundChart = new window.Chart(cv.getContext("2d"), {
    type: "doughnut",
    data: {
      labels: ["บิลบ้าน", "กองกลางเข้า", "เบิก/สำรองจ่าย"],
      datasets: [{ data: [billsAmt || 1, fundAmt || 0, spendAmt || 0], backgroundColor: ["#6366f1", "#10b981", "#f59e0b"], borderWidth: 2, borderColor: pal.cardSolid, borderRadius: 6 }]
    },
    options: {
      cutout: "66%", responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: "right", labels: { color: pal.textMain, font: { family: "Kanit", size: 11 }, boxWidth: 10 } } }
    }
  });
}

// --- TAB 4: WEEKLY FUEL TANK (CLEAN RESIDENT VIEW — CONFIG MOVED TO SETTINGS TAB) ---
function renderFuelTab() {
  const fl = getFuelRoundInfo(state.monthData, state.activeFuelWeek);
  const curWk = getDefaultWeekForMonth(state.monthKey);
  const prefs = getUserPrefs();
  const requestedTheme = THEMES.find((t) => t.id === prefs.theme) || THEMES[0];
  const themeObj = isThemeUnlocked(requestedTheme) ? requestedTheme : THEMES[0];
  const pal = themeObj[prefs.mode === "light" ? "light" : "dark"];

  const fillPct = fl.fillPct;
  const isFull = fl.completed || fl.paidCount === MEMBERS.length;
  const fuelTop = isFull ? "#34d399" : pal.fuelTop;
  const fuelMid = isFull ? "#10b981" : pal.fuelMid;
  const fuelBot = isFull ? "#047857" : pal.fuelBot;
  const waveHex = encodeURIComponent(fuelTop);
  const waveSvg = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 20' preserveAspectRatio='none'%3E%3Cpath d='M0 10 Q 30 0 60 10 T 120 10 L 120 20 L 0 20 Z' fill='${waveHex}'/%3E%3C/svg%3E")`;

  let statusLabel = fl.totalAmount <= 0 ? "ยังไม่มีรอบน้ำมัน" : "รอสมาชิกโอน";
  if (fl.completed) statusLabel = "✨ ปิดรอบแล้ว";
  else if (fillPct === 100 && fl.totalAmount > 0) statusLabel = "โอนครบทุกคนแล้ว";
  else if (fillPct > 0) statusLabel = `โอนแล้ว ${fl.paidCount}/${MEMBERS.length} คน`;

  const badgeEl = document.getElementById("fuelPerPersonBadge");
  if (badgeEl) badgeEl.textContent = fl.totalAmount > 0 ? `${formatBaht(fl.perPerson)} / คน` : "-";

  const mainCard = document.getElementById("fuelMainCard");
  mainCard.innerHTML = `
    <div id="fuelWeekTrack" class="seg-4">
      <div id="fuelWeekPill" class="seg-4-pill"></div>
      ${[1, 2, 3, 4].map((w) => {
        const wInfo = getFuelRoundInfo(state.monthData, w);
        const active = w === fl.weekNum;
        return `<button type="button" data-fuel-week="${w}" class="seg-btn text-[11px]" style="color: ${active ? "var(--accent-text)" : "var(--text-sub)"};">ส.${w}${wInfo.completed ? " ✓" : w === curWk ? " •" : ""}</button>`;
      }).join("")}
    </div>
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="flex items-center gap-1.5">
          <span class="text-xs font-bold t-accent">⛽ ค่าน้ำมัน สัปดาห์ที่ ${fl.weekNum}</span>
          ${fl.weekNum === curWk ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="background: var(--accent-soft); color: var(--accent);">สัปดาห์นี้</span>` : ""}
        </div>
        <div class="text-[11px] t-muted mt-0.5 truncate">${fl.note}</div>
      </div>
      <div class="text-right flex-shrink-0">
        <div class="text-xl font-black t-main">${formatBaht(fl.totalAmount)}</div>
        <div class="text-[10px] t-muted">คนละ ${formatBaht(fl.perPerson)}</div>
      </div>
    </div>
    <div class="apple-sub rounded-2xl p-3.5 flex items-center gap-4">
      <div class="flex items-center gap-2 flex-shrink-0">
        <div class="flex flex-col justify-between h-[126px] text-[10px] font-extrabold t-muted py-1.5 select-none">
          <span class="${isFull ? "t-success" : ""}">F</span><span>1/2</span><span class="${fillPct === 0 ? "t-danger" : ""}">E</span>
        </div>
        <div class="relative">
          ${fl.completed ? `<span class="fuel-sparkle text-amber-300 text-base" style="top:-8px; right:-10px;">✨</span><span class="fuel-sparkle text-emerald-400 text-sm" style="bottom:8px; left:-12px; animation-delay:0.5s;">✦</span><span class="fuel-sparkle text-yellow-300 text-sm" style="top:40%; right:-14px; animation-delay:1s;">✨</span>` : ""}
          <div class="fuel-tank-cap"></div>
          <div class="fuel-tank-shell ${fl.completed ? "fuel-tank-completed" : ""}">
            <div class="fuel-tank-gloss"></div>
            <div class="absolute inset-x-0 top-1/4 border-t border-dashed border-white/20 z-10 pointer-events-none"></div>
            <div class="absolute inset-x-0 top-1/2 border-t border-dashed border-white/30 z-10 pointer-events-none"></div>
            <div class="absolute inset-x-0 top-3/4 border-t border-dashed border-white/20 z-10 pointer-events-none"></div>
            <div class="fuel-liquid" style="height:${fillPct}%; background: linear-gradient(180deg, ${fuelTop} 0%, ${fuelMid} 48%, ${fuelBot} 100%); box-shadow: 0 0 18px ${fuelMid}88;">
              ${fillPct > 0 && fillPct < 100 ? `<div class="fuel-wave" style="background-image: ${waveSvg};"></div><div class="fuel-wave fuel-wave-back" style="background-image: ${waveSvg};"></div>` : ""}
              ${fillPct > 10 ? `<span class="fuel-bubble" style="left:22%; width:6px; height:6px;"></span><span class="fuel-bubble" style="left:56%; width:5px; height:5px; animation-delay:0.8s;"></span><span class="fuel-bubble" style="left:74%; width:4px; height:4px; animation-delay:1.5s;"></span>` : ""}
            </div>
            <div class="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
              <span class="text-xl font-black text-white leading-none">${fl.completed ? "DONE" : fillPct + "%"}</span>
              <span class="text-[10px] font-bold text-white/90 mt-0.5">${fl.paidCount}/${MEMBERS.length} คน</span>
            </div>
          </div>
        </div>
      </div>
      <div class="flex-1 min-w-0 space-y-2">
        <div class="text-xs font-extrabold ${isFull ? "t-success" : "t-accent"}">${statusLabel}</div>
        <div class="space-y-1 text-[11px]">
          <div class="flex justify-between"><span class="t-muted">โอนแล้ว:</span><strong class="t-success">${formatBaht(fl.collected)}</strong></div>
          <div class="flex justify-between"><span class="t-muted">ค้างรับ:</span><strong class="${fl.remaining > 0 && !fl.completed ? "t-danger" : "t-success"}">${formatBaht(fl.remaining)}</strong></div>
        </div>
        <div class="w-full h-2 rounded-full overflow-hidden" style="background: var(--track-bg);">
          <div class="h-full rounded-full transition-all duration-700" style="width:${fillPct}%; background: linear-gradient(90deg, ${fuelMid}, ${fuelTop});"></div>
        </div>
      </div>
    </div>
    ${!fl.completed && fl.totalAmount > 0
      ? `<button id="confirmFuelBtn" type="button" class="w-full py-2.5 rounded-2xl text-xs font-bold active:scale-95 transition text-white shadow-lg" style="background: linear-gradient(135deg, #059669, #34d399);">✅ ยืนยันเติมน้ำมันเสร็จสิ้น</button>`
      : ""}
  `;

  const fuelWkTrack = mainCard.querySelector("#fuelWeekTrack");
  const fuelWkPill = mainCard.querySelector("#fuelWeekPill");
  const prevFuelWkBtn = fuelWkTrack?.querySelector(`[data-fuel-week="${state.prevFuelWeek}"]`);
  const curFuelWkBtn = fuelWkTrack?.querySelector(`[data-fuel-week="${fl.weekNum}"]`);
  if (fuelWkTrack && fuelWkPill && curFuelWkBtn) {
    if (state.prevFuelWeek && state.prevFuelWeek !== fl.weekNum && prevFuelWkBtn) {
      animateSplitPill(fuelWkPill, fuelWkTrack, prevFuelWkBtn, { instant: true });
      requestAnimationFrame(() => animateSplitPill(fuelWkPill, fuelWkTrack, curFuelWkBtn));
    } else {
      animateSplitPill(fuelWkPill, fuelWkTrack, curFuelWkBtn, { instant: true });
    }
    state.prevFuelWeek = fl.weekNum;
    initDraggableTabBar(fuelWkTrack, fuelWkPill, "[data-fuel-week]", (btn) => {
      const nextWk = Number(btn.getAttribute("data-fuel-week"));
      if (nextWk && nextWk !== state.activeFuelWeek) {
        playMicroSound("tap");
        state.prevFuelWeek = state.activeFuelWeek;
        state.activeFuelWeek = nextWk;
        renderFuelTab();
        syncCardEffects();
      }
    });
  }

  mainCard.querySelectorAll("[data-fuel-week]").forEach((btn) => btn.addEventListener("click", () => {
    playMicroSound("tap");
    state.prevFuelWeek = state.activeFuelWeek;
    state.activeFuelWeek = Number(btn.getAttribute("data-fuel-week"));
    renderFuelTab();
    syncCardEffects();
  }));
  const confirmFuelBtn = mainCard.querySelector("#confirmFuelBtn");
  if (confirmFuelBtn) {
    prepareSendMorphButton(confirmFuelBtn);
    confirmFuelBtn.addEventListener("click", async () => {
      if (!state.monthData) return;
      await runSendMorph(confirmFuelBtn, async () => {
        const fuelRounds = structuredClone(state.monthData.fuelRounds || {});
        fuelRounds[String(fl.weekNum)] = { weekNum: fl.weekNum, totalAmount: fl.totalAmount, note: fl.note, completed: true, paidMembers: fl.paidMembers };
        const stats = { ...(state.globalData?.stats || {}) };
        const uStat = getMemberStats(state.currentUserId);
        uStat.fuelPaid = (uStat.fuelPaid || 0) + 1;
        stats[state.currentUserId] = uStat;
        await Promise.all([updateMonthField(state.monthKey, { fuelRounds }), updateGlobalField({ stats })]);
        return true;
      });
      playMicroSound("success"); spawnCelebration("aurora", 36);
      showIsland(`เติมน้ำมัน สัปดาห์ที่ ${fl.weekNum} เสร็จสิ้นแล้ว!`, "⛽");
    });
  }

  const grid = document.getElementById("fuelMembersGrid");
  grid.innerHTML = MEMBERS.map((m) => {
    const payInfo = fl.paidMembers[m.id];
    const paid = Boolean(payInfo?.paid);
    const isMe = m.id === state.currentUserId;
    const needsMyFuelPay = isMe && !fl.completed && fl.totalAmount > 0 && !paid;
    const mPrefs = getUserPrefs(m.id);
    const fObj = AVATAR_FRAMES.find((x) => x.id === mPrefs.avatarFrame) || AVATAR_FRAMES[0];
    const safeFrame = isCosmeticUnlocked(fObj.reqAch, m.id) ? fObj.id : "none";
    return `
      <button type="button" data-fuel-pay-member="${m.id}" class="glass-card p-3.5 text-center space-y-2 active:scale-95 transition ${isMe ? "my-card-highlight" : ""} ${needsMyFuelPay ? "action-target-card action-target-btn" : ""}">
        ${needsMyFuelPay ? `<span class="action-pin-badge">!</span>` : ""}
        <div class="flex justify-center">${avatarHTML(m.emoji, safeFrame, "w-10 h-10 text-lg")}</div>
        <div class="text-xs font-extrabold t-main truncate">${m.name}</div>
        ${fl.completed
          ? `<div class="text-[10px] font-bold py-1.5 rounded-xl apple-sub ${paid ? "t-success" : "t-muted"}">${paid ? "✅ โอนแล้ว" : "🔒 ปิดรอบ"}</div>`
          : paid
          ? `<div class="text-[10px] font-bold py-1.5 rounded-xl apple-sub t-success">✅ โอนแล้ว</div>`
          : fl.totalAmount <= 0
          ? `<div class="text-[10px] font-bold py-1.5 rounded-xl apple-sub t-muted">ยังไม่มียอด</div>`
          : !isMe
          ? `<div class="text-[10px] font-bold py-1.5 rounded-xl apple-sub t-muted">รอเจ้าตัวโอน</div>`
          : `<div class="text-[10px] font-bold py-1.5 rounded-xl btn-accent">โอน ${formatBaht(fl.perPerson)}</div>`}
      </button>`;
  }).join("");

  grid.querySelectorAll("[data-fuel-pay-member]").forEach((btn) => btn.addEventListener("click", () => openFuelPaySheet(btn.getAttribute("data-fuel-pay-member"), fl.weekNum)));
}

// --- TAB 4.5: บัญชีจริง (KRUNGTHAI NEXT STYLE • ยอดสะสมต่อเนื่องทุกเดือน) ---
function renderBankTab() {
  const view = document.getElementById("view-bank");
  if (!view || !state.monthData) return;

  const monthBank = computeRealBankSummary(state.monthData);
  const bank = computeCumulativeRealBankSummary(state.allMonthsData, state.monthKey, state.monthData);
  const info = state.globalData?.bankInfo || { landlordName: "นางอุษณีย์ คูสกุลรัตน์", landlordBank: "กรุงศรี", landlordAccount: "1710006477", aisFibreId: "8807187389" };
  const mask = (v) => (state.hideBankBalance ? "฿ ••••••" : formatBaht(v));

  const recVal = parseFloat(state.reconcileInput);
  let reconcileHtml = "";
  if (Number.isFinite(recVal)) {
    const diff = Math.round((recVal - bank.expectedBankBalance) * 100) / 100;
    if (Math.abs(diff) < 0.01) {
      reconcileHtml = `<div class="text-xs font-extrabold t-success mt-2">✅ ยอดตรงเป๊ะ! เงินใน Krungthai NEXT ตรงกับระบบทุกบาท</div>`;
    } else if (diff > 0) {
      reconcileHtml = `<div class="text-xs font-bold t-accent mt-2">➕ เงินในบัญชีเกินอยู่ +${formatBaht(diff)} (อาจเป็นเงินส่วนตัวหมอ หรือมีเพื่อนโอนมาแล้วยังไม่ได้ลงบันทึก)</div>`;
    } else {
      reconcileHtml = `<div class="text-xs font-bold t-danger mt-2">⚠️ เงินในบัญชีขาดอยู่ -${formatBaht(Math.abs(diff))} (อาจจ่ายค่าของ/บิลไปแล้วแต่ลืมกดบันทึกออก)</div>`;
    }
  }

  view.innerHTML = `
    <!-- KRUNGTHAI NEXT INSPIRED HERO CARD (CONTINUOUS ACROSS ALL MONTHS) -->
    <div class="rounded-[26px] p-5 text-white shadow-xl space-y-4 relative overflow-hidden" style="background: linear-gradient(135deg, #009fe3 0%, #0066b3 55%, #003c71 100%); border: 1px solid rgba(255,255,255,0.28);">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-base font-black">🏦</span>
          <div>
            <div class="text-[11px] font-bold text-sky-100">Krungthai NEXT • บัญชีพักเงินบ้าน</div>
            <div class="text-[10px] text-sky-200 tracking-wider">พร้อมเพย์ ${maskPromptPayId()}</div>
          </div>
        </div>
        <button id="toggleHideBankBtn" type="button" class="px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold active:scale-90 transition">${state.hideBankBalance ? "🙈 ซ่อนอยู่" : "👁️ แสดงยอด"}</button>
      </div>

      <div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[11px] text-sky-100">ยอดเงินบ้านที่ควรมีในบัญชีตอนนี้</span>
          <span class="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">ทบยอดตั้งแต่ ธ.ค. 2026${bank.monthCount > 1 ? ` (${bank.monthCount} เดือน)` : ""}</span>
        </div>
        <div class="text-3xl font-black tracking-tight mt-0.5">${mask(bank.expectedBankBalance)}</div>
      </div>

      <div class="grid grid-cols-3 gap-2 pt-1">
        <div class="rounded-2xl bg-black/20 p-2.5 text-center">
          <div class="text-[9px] text-sky-200">🏠 พักรอจ่ายบิล</div>
          <div class="text-xs font-extrabold mt-0.5">${mask(bank.billsHolding)}</div>
        </div>
        <div class="rounded-2xl bg-black/20 p-2.5 text-center">
          <div class="text-[9px] text-sky-200">💎 กองกลางเหลือ</div>
          <div class="text-xs font-extrabold mt-0.5">${mask(bank.fundHolding)}</div>
        </div>
        <div class="rounded-2xl bg-black/20 p-2.5 text-center">
          <div class="text-[9px] text-sky-200">⛽ น้ำมันรอจ่าย</div>
          <div class="text-xs font-extrabold mt-0.5">${mask(bank.fuelHolding)}</div>
        </div>
      </div>
    </div>

    <!-- BANK RECONCILIATION BOX -->
    <div class="glass-card p-4 space-y-2">
      <div class="text-xs font-bold t-main">🔍 กระทบยอดกับแอป Krungthai NEXT จริง</div>
      <div class="flex gap-2">
        <input id="reconcileBankInput" type="number" step="0.01" value="${state.reconcileInput}" placeholder="กรอกยอดเงินจริงในแอปกรุงไทย (บาท)" class="flex-1 apple-sub rounded-xl px-3 py-2 text-xs font-bold t-main outline-none" />
        <button id="clearReconcileBtn" type="button" class="apple-sub px-3 py-2 rounded-xl text-xs font-bold t-muted">ล้าง</button>
      </div>
      ${reconcileHtml}
    </div>

    <!-- LANDLORD & AIS FIBRE SAVED INFO -->
    <div class="glass-card p-4 space-y-3">
      <div class="flex items-center justify-between">
        <span class="text-xs font-extrabold t-main">📋 บัญชีเจ้าของบ้าน &amp; รหัส AIS Fibre</span>
      </div>
      <div class="apple-sub rounded-2xl p-3 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[10px] t-muted">🏠 ${info.landlordName} (${info.landlordBank})</div>
          <div class="text-sm font-black t-main tracking-wide">${info.landlordAccount || "ยังไม่ได้ระบุเลขบัญชี"}</div>
        </div>
        ${info.landlordAccount ? `<button type="button" data-copy-val="${info.landlordAccount}" data-copy-lbl="เลขบัญชีเจ้าของบ้าน" class="btn-accent px-3 py-1.5 rounded-xl text-[11px] font-bold flex-shrink-0">📋 คัดลอก</button>` : ""}
      </div>
      <div class="apple-sub rounded-2xl p-3 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[10px] t-muted">🌐 รหัสสมาชิก AIS Fibre</div>
          <div class="text-sm font-black t-accent tracking-wide">${info.aisFibreId || "ยังไม่ได้ระบุรหัส"}</div>
        </div>
        ${info.aisFibreId ? `<button type="button" data-copy-val="${info.aisFibreId}" data-copy-lbl="รหัส AIS Fibre" class="btn-accent px-3 py-1.5 rounded-xl text-[11px] font-bold flex-shrink-0">📋 คัดลอก</button>` : ""}
      </div>
    </div>

    <!-- VENDOR PAYOUTS (จ่ายบิลออกให้เจ้าของบ้าน & AIS ของเดือนที่เลือกดู) -->
    <div class="space-y-2.5">
      <div class="px-1 flex items-center justify-between">
        <span class="text-xs font-bold t-muted">📤 สถานะจ่ายบิลออก (${formatMonthLabel(state.monthKey)})</span>
        <span class="text-[10px] t-accent font-bold">เก็บจากเพื่อนแล้ว ${formatBaht(monthBank.billsCollectedFromMembers)}</span>
      </div>
      ${BILL_CATEGORIES.map((cat) => {
        const totalCat = monthBank.billsSummary.perCategory[cat.key].total;
        const p = monthBank.payouts[cat.key] || { paid: false, amount: 0, date: "", time: "", slipUrl: "" };
        const pSlips = Array.isArray(p.slips) && p.slips.length > 0
          ? p.slips.filter((s) => s?.url)
          : (p.slipUrl ? [{ url: p.slipUrl, date: p.date || "", slipTime: p.time || "" }] : []);
        const paidCount = monthBank.billsSummary.memberStatus.filter((m) => Boolean(m.categories[cat.key])).length;
        return `
          <div class="glass-card p-3.5 flex items-center justify-between gap-2.5" style="border-color: ${p.paid ? "var(--success)" : "var(--card-border)"};">
            <div class="min-w-0 space-y-0.5">
              <div class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background:${BILL_COLORS[cat.key]};"></span>
                <span class="text-sm font-extrabold t-main">${cat.label}</span>
                <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full apple-sub t-muted">${paidCount}/${MEMBERS.length} คน</span>
              </div>
              <div class="text-xs font-bold ${p.paid ? "t-success" : "t-warning"}">
                ${p.paid ? `✅ จ่ายออกแล้ว ${formatBaht(p.amount || totalCat)}` : `⏳ รอจ่ายออก ${formatBaht(totalCat)}`}
              </div>
              ${p.paid ? `<div class="text-[10px] t-muted">⏰ ${p.date || "-"} ${p.time || ""}</div>` : ""}
            </div>
            <div class="flex items-center gap-1.5 flex-shrink-0">
              ${pSlips.length > 0 ? `<button type="button" data-bank-slip-cat="${cat.key}" class="apple-sub px-2.5 py-2 rounded-xl text-[11px] font-bold t-accent">🖼️${pSlips.length > 1 ? ` ${pSlips.length}` : " สลิป"}</button>` : ""}
              <button type="button" data-pay-vendor="${cat.key}" class="${p.paid ? "apple-sub t-muted" : "btn-accent"} px-3 py-2 rounded-xl text-xs font-bold active:scale-95 transition">
                ${p.paid ? "แก้ไข" : "แนบบิลจ่าย"}
              </button>
            </div>
          </div>`;
      }).join("")}
    </div>
  `;

  view.querySelector("#toggleHideBankBtn")?.addEventListener("click", () => {
    playMicroSound("tap"); state.hideBankBalance = !state.hideBankBalance; renderBankTab(); syncCardEffects();
  });
  view.querySelector("#reconcileBankInput")?.addEventListener("input", (e) => {
    state.reconcileInput = e.target.value; renderBankTab();
    const inp = document.getElementById("reconcileBankInput");
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  view.querySelector("#clearReconcileBtn")?.addEventListener("click", () => { state.reconcileInput = ""; renderBankTab(); });
  view.querySelectorAll("[data-copy-val]").forEach((b) => b.addEventListener("click", () => copyText(b.getAttribute("data-copy-val"), b.getAttribute("data-copy-lbl"))));
  view.querySelectorAll("[data-bank-slip-cat]").forEach((b) => {
    b.addEventListener("click", () => {
      const catKey = b.getAttribute("data-bank-slip-cat");
      const cat = BILL_CATEGORIES.find((c) => c.key === catKey);
      const p = monthBank.payouts[catKey] || {};
      const pSlips = Array.isArray(p.slips) && p.slips.length > 0
        ? p.slips.filter((s) => s?.url)
        : (p.slipUrl ? [{ url: p.slipUrl, date: p.date || "", slipTime: p.time || "" }] : []);
      if (pSlips.length > 1) {
        openMultiSlipViewer(pSlips, `สลิปจ่าย${cat?.label || ""}`);
      } else if (pSlips[0]?.url) {
        openSlipViewer(pSlips[0].url, `สลิปจ่าย${cat?.label || ""}`);
      }
    });
  });
  view.querySelectorAll("[data-pay-vendor]").forEach((b) => b.addEventListener("click", () => openVendorPayoutSheet(b.getAttribute("data-pay-vendor"))));
}

function openEditBankInfoSheet() {
  playMicroSound("tap");
  openSheet(
    "🔐 ยืนยันรหัสผ่านก่อนแก้ไขบัญชีบ้าน",
    `<div class="space-y-3">
      <div class="text-xs t-muted">กรุณากรอกรหัสผ่านผู้ดูแลเพื่อเข้าถึงเลขพร้อมเพย์, บัญชีเจ้าของบ้าน และรหัส AIS Fibre</div>
      <div class="apple-sub rounded-2xl p-3 space-y-1.5 border" style="border-color: var(--accent);">
        <div class="flex items-center justify-between gap-2">
          <label class="text-[11px] font-bold t-accent">🔑 รหัสผ่านผู้ดูแล</label>
          <button id="biTogglePinVisBtn" type="button" class="apple-sub px-2 py-0.5 rounded-lg text-[10px] font-bold t-muted">👁️ แสดงรหัส</button>
        </div>
        <input id="biPinInput" type="password" maxlength="64" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="กรอกรหัสผ่าน..." class="w-full rounded-xl px-3 py-2.5 text-center text-sm font-bold tracking-wider t-main outline-none" style="background: var(--card-solid);" />
      </div>
      <button id="biUnlockBtn" type="button" class="btn-accent w-full py-3 rounded-2xl text-sm font-bold">🔓 ปลดล็อกเพื่อแก้ไข</button>
    </div>`,
    `พร้อมเพย์ปัจจุบัน: ${maskPromptPayId()}`
  );
  const pinInput = document.getElementById("biPinInput");
  const togglePinBtn = document.getElementById("biTogglePinVisBtn");
  const unlockBtn = document.getElementById("biUnlockBtn");
  setTimeout(() => pinInput?.focus(), 60);

  togglePinBtn?.addEventListener("click", () => {
    playMicroSound("tap");
    const isHidden = pinInput.type === "password";
    pinInput.type = isHidden ? "text" : "password";
    togglePinBtn.textContent = isHidden ? "🙈 ซ่อนรหัส" : "👁️ แสดงรหัส";
  });

  const tryUnlock = () => {
    const entered = String(pinInput?.value || "").trim();
    const expected = getBankAdminPin();
    if (!entered || entered !== expected) {
      playMicroSound("alert");
      triggerHaptic([30, 40, 30]);
      if (unlockBtn) {
        unlockBtn.classList.remove("is-error");
        void unlockBtn.offsetWidth;
        unlockBtn.classList.add("is-error");
        setTimeout(() => unlockBtn.classList.remove("is-error"), 420);
      }
      if (pinInput) { pinInput.value = ""; pinInput.focus(); }
      return showIsland("❌ รหัสผ่านไม่ถูกต้อง", "🔒");
    }
    playMicroSound("success");
    openEditBankInfoSheetUnlocked();
  };

  unlockBtn?.addEventListener("click", tryUnlock);
  pinInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); tryUnlock(); }
  });
}

function openEditBankInfoSheetUnlocked() {
  const info = state.globalData?.bankInfo || { promptPayId: HOUSE_PROMPTPAY_ID, landlordName: "", landlordBank: "", landlordAccount: "", aisFibreId: "", adminPin: DEFAULT_BANK_ADMIN_PIN };
  const curPromptPay = getHousePromptPayId();
  openSheet(
    "✏️ แก้ไขพร้อมเพย์ & ข้อมูลบัญชีบ้าน",
    `<div class="space-y-3">
      <div class="apple-sub rounded-2xl p-3 space-y-1.5 border" style="border-color: var(--accent);">
        <div class="flex items-center justify-between gap-2">
          <label class="text-[11px] font-bold t-accent">📱 เลขพร้อมเพย์บัญชีพักเงินบ้าน (QR ทุกหน้า)</label>
          <button id="biTogglePpVisBtn" type="button" class="apple-sub px-2 py-0.5 rounded-lg text-[10px] font-bold t-muted">👁️ แสดงเลข</button>
        </div>
        <input id="biPromptPayId" type="password" inputmode="numeric" maxlength="15" autocomplete="off" placeholder="เบอร์มือถือ 10 หลัก หรือบัตร ปชช. 13 หลัก" class="w-full rounded-xl px-3 py-2 text-base font-black t-accent outline-none tracking-wider" style="background: var(--card-solid);" value="${curPromptPay}" />
        <div class="text-[10px] t-muted">แสดงหน้าเว็บเป็น <strong class="t-main">${maskPromptPayId(curPromptPay)}</strong> (ปกปิดเหลือ 4 ตัวท้ายอัตโนมัติ)</div>
      </div>
      <div><label class="text-[11px] t-muted">ชื่อเจ้าของบ้าน</label><input id="biLandlordName" class="w-full apple-sub rounded-xl px-3 py-2 text-xs t-main outline-none mt-1" value="${info.landlordName || ""}" /></div>
      <div><label class="text-[11px] t-muted">ธนาคาร</label><input id="biLandlordBank" class="w-full apple-sub rounded-xl px-3 py-2 text-xs t-main outline-none mt-1" value="${info.landlordBank || ""}" /></div>
      <div><label class="text-[11px] t-muted">เลขบัญชีธนาคารเจ้าของบ้าน</label><input id="biLandlordAcc" class="w-full apple-sub rounded-xl px-3 py-2 text-sm font-bold t-main outline-none mt-1" value="${info.landlordAccount || ""}" /></div>
      <div><label class="text-[11px] t-muted">รหัสสมาชิก AIS Fibre</label><input id="biAisId" class="w-full apple-sub rounded-xl px-3 py-2 text-sm font-bold t-accent outline-none mt-1" value="${info.aisFibreId || ""}" /></div>
      <div class="pt-1 border-t" style="border-color: var(--card-border);">
        <label class="text-[11px] t-muted">🔑 เปลี่ยนรหัสผ่านหน้านี้ (4–64 ตัวอักษร • เว้นว่างหากไม่เปลี่ยน)</label>
        <input id="biNewPinInput" type="password" maxlength="64" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="เว้นว่าง = ใช้รหัสเดิม" class="w-full apple-sub rounded-xl px-3 py-2 text-xs font-bold t-main outline-none mt-1" />
      </div>
      <button id="saveBankInfoBtn" type="button" class="btn-accent w-full py-3 rounded-2xl text-sm font-bold">💾 บันทึกข้อมูลบัญชี</button>
    </div>`
  );
  const ppInput = document.getElementById("biPromptPayId");
  const toggleBtn = document.getElementById("biTogglePpVisBtn");
  toggleBtn?.addEventListener("click", () => {
    playMicroSound("tap");
    const isHidden = ppInput.type === "password";
    ppInput.type = isHidden ? "tel" : "password";
    toggleBtn.textContent = isHidden ? "🙈 ซ่อนเลข" : "👁️ แสดงเลข";
  });
  document.getElementById("saveBankInfoBtn")?.addEventListener("click", async () => {
    const rawPp = String(ppInput?.value || "").replace(/[^0-9]/g, "");
    if (rawPp.length !== 10 && rawPp.length !== 13) {
      playMicroSound("alert");
      return showIsland("กรุณากรอกเลขพร้อมเพย์ 10 หลัก (เบอร์โทร) หรือ 13 หลัก (บัตร ปชช.)", "⚠️");
    }
    const newPinRaw = String(document.getElementById("biNewPinInput")?.value || "").trim();
    if (newPinRaw && (newPinRaw.length < 4 || newPinRaw.length > 64)) {
      playMicroSound("alert");
      return showIsland("รหัสผ่านใหม่ต้องมีความยาว 4–64 ตัวอักษร", "⚠️");
    }
    const bankInfo = {
      promptPayId: rawPp,
      landlordName: document.getElementById("biLandlordName").value.trim(),
      landlordBank: document.getElementById("biLandlordBank").value.trim(),
      landlordAccount: document.getElementById("biLandlordAcc").value.trim(),
      aisFibreId: document.getElementById("biAisId").value.trim(),
      adminPin: newPinRaw || getBankAdminPin()
    };
    playMicroSound("success"); closeSheet();
    if (state.globalData) state.globalData.bankInfo = bankInfo;
    renderAllViews();
    showIsland(`บันทึกเลขพร้อมเพย์ ${maskPromptPayId(rawPp)} และข้อมูลบัญชีแล้ว`, "🏦");
    await updateGlobalField({ bankInfo });
  });
}

function extractTimeFromSlipText(rawText = "") {
  const text = String(rawText || "");
  // จับรูปแบบเวลาในสลิปไทย เช่น 15:04, 15:04 น., 15.04 น., 09:30:12
  const m1 = text.match(/\b([01]?\d|2[0-3])\s*:\s*([0-5]\d)(?:\s*:\s*[0-5]\d)?\b/);
  if (m1) return `${m1[1].padStart(2, "0")}:${m1[2]}`;
  const m2 = text.match(/\b([01]?\d|2[0-3])\.([0-5]\d)\s*(?:น\.?|น)\b/);
  if (m2) return `${m2[1].padStart(2, "0")}:${m2[2]}`;
  return "";
}

function openVendorPayoutSheet(catKey) {
  playMicroSound("tap");
  const cat = BILL_CATEGORIES.find((c) => c.key === catKey) || BILL_CATEGORIES[0];
  const billsSummary = calculateBillsSummary(state.monthData);
  const curPayout = state.monthData?.vendorPayouts?.[catKey] || { paid: false, amount: 0, date: "", time: "", slipUrl: "" };
  const defaultAmt = curPayout.amount || billsSummary.perCategory[catKey]?.total || 0;
  const existingSlips = Array.isArray(curPayout.slips) && curPayout.slips.length > 0
    ? curPayout.slips.filter((s) => s?.url)
    : (curPayout.slipUrl ? [{ url: curPayout.slipUrl, date: curPayout.date || "", slipTime: curPayout.time || "" }] : []);
  let scannedSlipTime = curPayout.scannedTime || "";
  let userEditedDate = false;
  let isSaving = false;

  openSheet(
    `📤 บันทึกจ่าย${cat.label}ออก`,
    `<div class="space-y-3">
      <div>
        <label class="text-[11px] t-muted">ยอดที่โอนจ่ายออกจริง (บาท)</label>
        <input id="vpAmtInput" type="number" step="0.01" value="${defaultAmt}" class="w-full apple-sub rounded-xl px-3 py-2 text-base font-black t-accent outline-none mt-1" />
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="text-[11px] t-muted">วันที่โอน</label>
          <input id="vpDateInput" type="text" value="${curPayout.date || getThaiTodayStr()}" class="w-full apple-sub rounded-xl px-3 py-2 text-xs t-main outline-none mt-1" />
        </div>
        <div>
          <label class="text-[11px] t-muted">เวลาที่โอน (HH:MM)</label>
          <input id="vpTimeInput" type="text" value="${curPayout.time || getCurrentTimeStr()}" placeholder="เช่น 15:04" class="w-full apple-sub rounded-xl px-3 py-2 text-xs font-bold t-main outline-none mt-1" />
        </div>
      </div>

      <div id="vpTimeMatchBox" class="hidden rounded-2xl p-2.5 text-[11px] font-bold"></div>

      <div id="vpSlipUploaderBox"></div>

      ${existingSlips.length > 0 ? `
        <div class="space-y-1.5 pt-1 border-t" style="border-color: var(--card-border);">
          <div class="text-[11px] font-bold t-muted">🖼️ สลิปที่บันทึกไว้แล้ว (${existingSlips.length} ใบ):</div>
          <div class="grid grid-cols-2 gap-2">
            ${existingSlips.map((s, idx) => `<a href="${s.url}" target="_blank" rel="noopener noreferrer" class="apple-sub rounded-xl p-1.5 block text-center"><img src="${s.url}" alt="สลิป ${idx + 1}" class="max-h-28 rounded-lg mx-auto object-contain" /></a>`).join("")}
          </div>
        </div>` : ""}

      <button id="vpSaveBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">✅ ยืนยันจ่าย${cat.label}เรียบร้อยแล้ว</button>
      ${curPayout.paid ? `<button id="vpCancelPaidBtn" type="button" class="w-full py-2.5 rounded-2xl text-xs font-bold apple-sub t-danger">↩️ ยกเลิกสถานะจ่ายแล้ว</button>` : ""}
    </div>`
  );

  const body = document.getElementById("sheetBody");
  const amtInput = body.querySelector("#vpAmtInput");
  const dateInput = body.querySelector("#vpDateInput");
  const timeInput = body.querySelector("#vpTimeInput");
  const matchBox = body.querySelector("#vpTimeMatchBox");

  dateInput.addEventListener("input", () => { userEditedDate = true; });

  const updateTimeComparison = () => {
    if (!scannedSlipTime) {
      matchBox.classList.add("hidden");
      return;
    }
    const entered = timeInput.value.trim().replace(".", ":");
    const normEntered = entered.match(/^(\d{1,2}):(\d{2})/)
      ? `${entered.split(":")[0].padStart(2, "0")}:${entered.split(":")[1].slice(0, 2)}`
      : entered;

    matchBox.classList.remove("hidden");
    if (normEntered === scannedSlipTime) {
      matchBox.style.cssText = "background: rgba(52,211,153,0.16); border: 1px solid var(--success); color: var(--success);";
      matchBox.innerHTML = `✅ เวลาที่กรอก (${normEntered}) ตรงกับเวลาในสลิป (${scannedSlipTime})`;
    } else {
      matchBox.style.cssText = "background: rgba(251,191,36,0.16); border: 1px solid var(--warning); color: var(--warning);";
      matchBox.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span>⚠️ เวลาไม่ตรงกับสลิป (ในสลิป: <strong>${scannedSlipTime}</strong>)</span>
          <button id="vpUseSlipTimeBtn" type="button" class="px-2 py-1 rounded-lg text-[10px] font-extrabold flex-shrink-0" style="background: var(--accent); color: var(--accent-text);">ใช้เวลาสลิป</button>
        </div>`;
      matchBox.querySelector("#vpUseSlipTimeBtn")?.addEventListener("click", () => {
        playMicroSound("tap");
        timeInput.value = scannedSlipTime;
        updateTimeComparison();
      });
    }
  };

  timeInput.addEventListener("input", updateTimeComparison);
  updateTimeComparison();

  const uploader = createMultiSlipUploader(body.querySelector("#vpSlipUploaderBox"), {
    label: "📎 แนบสลิปการโอนจ่าย (เพิ่มได้มากกว่า 1 ใบ • สแกน OCR อัตโนมัติ)",
    showOcrSuggest: true,
    onUseOcrAmount: (total) => {
      amtInput.value = total;
      showIsland(`ตั้งยอดเป็น ${formatBaht(total)} ตามสลิปแล้ว`, "🔍");
    },
    onUpdate: ({ latestOcrTotal, firstOcrDate, firstOcrTime }) => {
      if (latestOcrTotal > 0 && !Number(amtInput.value)) amtInput.value = latestOcrTotal;
      if (firstOcrDate && !userEditedDate) dateInput.value = firstOcrDate;
      if (firstOcrTime) {
        scannedSlipTime = firstOcrTime;
        updateTimeComparison();
      }
    }
  });

  const vpSaveBtn = body.querySelector("#vpSaveBtn");
  prepareSendMorphButton(vpSaveBtn);
  vpSaveBtn.addEventListener("click", async () => {
    if (isSaving) return;
    isSaving = true;
    try {
      const ok = await runSendMorph(vpSaveBtn, async () => {
        const res = await uploader.prepareAndValidate({
          fallbackDate: dateInput.value.trim() || getThaiTodayStr(),
          fallbackTime: timeInput.value.trim() || getCurrentTimeStr()
        });
        if (res.duplicate) return false;

        const mergedSlips = [...existingSlips, ...res.slipsPayload];
        const amount = parseFloat(amtInput.value) || 0;
        const vendorPayouts = structuredClone(state.monthData?.vendorPayouts || {});
        vendorPayouts[catKey] = {
          paid: true,
          amount,
          date: dateInput.value.trim() || res.primaryDate,
          time: timeInput.value.trim() || scannedSlipTime || res.primaryTime,
          scannedTime: scannedSlipTime,
          detail: res.primaryDetail || curPayout.detail || "",
          slips: mergedSlips,
          slipUrl: mergedSlips[0]?.url || ""
        };
        const patch = {
          vendorPayouts,
          slipHashes: [...res.existingHashes, ...res.newHashes]
        };
        if (catKey === "internet" && state.monthData?.internetRollover?.enabled) {
          patch.internetRollover = { ...state.monthData.internetRollover, enabled: false };
        }
        await updateMonthField(state.monthKey, patch);
        return amount;
      });
      if (ok === false) {
        isSaving = false;
        return;
      }
      playMicroSound("success"); spawnCelebration("confetti", 30); closeSheet();
      showIsland(`บันทึกจ่าย${cat.label} (${formatBaht(ok)}) เรียบร้อย!`, "🏦");
    } catch (err) {
      console.error("save vendor payout failed:", err);
      isSaving = false;
      showIsland("บันทึกไม่สำเร็จ กรุณาลองใหม่", "⚠️");
    }
  });

  body.querySelector("#vpCancelPaidBtn")?.addEventListener("click", async () => {
    const vendorPayouts = structuredClone(state.monthData?.vendorPayouts || {});
    vendorPayouts[catKey] = { paid: false, amount: 0, date: "", time: "", scannedTime: "", slips: [], slipUrl: "" };
    playMicroSound("alert"); closeSheet();
    showIsland(`ยกเลิกสถานะจ่าย${cat.label}แล้ว`, "↩️");
    await updateMonthField(state.monthKey, { vendorPayouts });
  });
}

function renderMoreTab() {
  const curWk = getDefaultWeekForMonth(state.monthKey);
  const bills = calculateBillsSummary(state.monthData);
  const rollover = state.monthData?.internetRollover || { enabled: false };
  const rate = Number(state.monthData?.weeklyTargetPerPerson) || 150;
  const fuelCur = getFuelRoundInfo(state.monthData, curWk);
  const bankInfo = state.globalData?.bankInfo || {};

  const billsSub = document.getElementById("moreBillsSub");
  if (billsSub) billsSub.textContent = `รวม ${formatBaht(bills.totalBills)} • เดือน ${state.monthKey}`;

  const elSub = document.getElementById("moreElectricSub");
  if (elSub) {
    const cfg = normalizeElectricConfig(state.monthData?.electricConfig, MEMBERS, state.monthKey);
    const baseText = cfg.baseMode === "amount" ? `ฐานคงที่ ${formatBaht(cfg.baseAmount)}` : `ฐาน ${cfg.basePercent}%`;
    elSub.textContent = cfg.enabled
      ? `เปิดอยู่ (${baseText} + Weight) • ${state.monthKey}`
      : `ปิดอยู่ (หารเท่ากัน) • ${state.monthKey}`;
  }

  const rollSub = document.getElementById("moreRolloverSub");
  if (rollSub) {
    rollSub.textContent = rollover.enabled
      ? `เปิดทบยอด 2 เดือน (${formatBaht(bills.perCategory.internet.total)})`
      : `ปิดอยู่ • เดือนนี้ ${formatBaht(bills.perCategory.internet.total)}`;
  }

  const rateSub = document.getElementById("moreFundRateSub");
  if (rateSub) {
    const wt = getWeeklyTargets(state.monthData);
    if (isCustomWeeklyTargets(wt)) {
      const perPersonMonth = Math.round((wt.w1 + wt.w2 + wt.w3 + wt.w4) * 100) / 100;
      rateSub.textContent = `${wt.w1}/${wt.w2}/${wt.w3}/${wt.w4} ฿ (รวม ${formatBaht(perPersonMonth)}/คน)`;
    } else {
      rateSub.textContent = `${formatBaht(wt.w1)} / คน / สัปดาห์`;
    }
  }

  const fuelSub = document.getElementById("moreFuelConfigSub");
  if (fuelSub) {
    fuelSub.textContent = fuelCur.totalAmount > 0
      ? `สัปดาห์ที่ ${curWk} • ${formatBaht(fuelCur.totalAmount)}${fuelCur.completed ? " (ปิดรอบแล้ว)" : ""}`
      : `สัปดาห์ที่ ${curWk} • ยังไม่ได้ตั้งยอด`;
  }

  const bankSub = document.getElementById("moreBankInfoSub");
  if (bankSub) bankSub.textContent = `พร้อมเพย์ ${maskPromptPayId()} • 🔒 ล็อกรหัสผ่าน`;

  const unlocked = getUnlockedAchievementIds();
  document.getElementById("moreAchSub").textContent = `ปลดล็อกแล้ว ${unlocked.length}/${ACHIEVEMENTS.length} รางวัล`;
  const rCount = (state.globalData?.routines || []).length;
  document.getElementById("moreRoutineSub").textContent = `${rCount} รายการ • วนคิวอัตโนมัติ`;
}

// ==========================================================================
// 9. FUEL, FUND RATE, WITHDRAWAL, ROLLOVER, BILL & COSMETIC SHEETS
// ==========================================================================
function openEditFundRateSheet() {
  playMicroSound("tap");
  const curWk = getDefaultWeekForMonth(state.monthKey);
  const curTargets = getWeeklyTargets(state.monthData);
  const curRate = curTargets.w1 || Number(state.monthData?.weeklyTargetPerPerson) || 150;
  let mode = isCustomWeeklyTargets(curTargets) ? "custom" : "fixed";
  const weekDraft = { ...curTargets };

  const QUICK_PATTERNS = [
    { label: "100 / 100 / 100 / 50", vals: [100, 100, 100, 50] },
    { label: "100 / 100 / 50 / 100", vals: [100, 100, 50, 100] },
    { label: "150 / 150 / 100 / 100", vals: [150, 150, 100, 100] }
  ];

  openSheet(
    "💎 ตั้งยอดเก็บกองกลางรายสัปดาห์",
    `<div class="space-y-3">
      <div class="grid grid-cols-2 gap-1.5 apple-sub p-1 rounded-2xl">
        <button id="efrModeFixedBtn" type="button" class="py-2 rounded-xl text-xs font-bold transition ${mode === "fixed" ? "btn-accent" : "t-muted"}">เท่ากันทุกสัปดาห์</button>
        <button id="efrModeCustomBtn" type="button" class="py-2 rounded-xl text-xs font-bold transition ${mode === "custom" ? "btn-accent" : "t-muted"}">กำหนดแยกแต่ละสัปดาห์</button>
      </div>

      <div id="efrFixedBox" class="space-y-2.5 ${mode === "fixed" ? "" : "hidden"}">
        <div>
          <label class="text-[11px] font-bold t-muted">ยอดเก็บต่อคน / สัปดาห์ (บาท)</label>
          <input id="efrRateInput" type="number" inputmode="decimal" step="10" min="0" value="${curRate}" class="w-full apple-sub rounded-xl px-3 py-2.5 text-lg font-black t-accent outline-none mt-1" />
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${[50, 100, 150, 200, 250, 300].map((v) => `<button type="button" data-efr-preset="${v}" class="px-3 py-1.5 rounded-xl text-xs font-bold ${v === curRate ? "btn-accent" : "apple-sub t-main"}">${v} ฿</button>`).join("")}
        </div>
      </div>

      <div id="efrCustomBox" class="space-y-2.5 ${mode === "custom" ? "" : "hidden"}">
        <div class="text-[11px] t-muted">กำหนดยอดต่อคนของแต่ละสัปดาห์ (ใส่ <strong class="t-main">0</strong> ได้หากงดเก็บสัปดาห์นั้น)</div>
        <div class="grid grid-cols-2 gap-2">
          ${[1, 2, 3, 4].map((w) => `
            <div class="apple-sub rounded-2xl p-2.5 space-y-1">
              <div class="flex items-center justify-between gap-1">
                <label class="text-[11px] font-bold t-main">สัปดาห์ที่ ${w}</label>
                ${w === curWk ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="background: var(--accent-soft); color: var(--accent);">สัปดาห์นี้</span>` : ""}
              </div>
              <div class="flex items-center gap-1">
                <input type="number" inputmode="decimal" step="10" min="0" data-efr-week="${w}" value="${weekDraft[`w${w}`]}" class="w-full rounded-xl px-2.5 py-1.5 text-base font-black t-accent outline-none text-right" style="background: var(--card-solid);" />
                <span class="text-xs font-bold t-muted">฿</span>
              </div>
            </div>`).join("")}
        </div>
        <div class="space-y-1.5">
          <div class="text-[10px] font-bold t-muted">สูตรลัด (แตะเพื่อกรอกอัตโนมัติ)</div>
          <div class="flex flex-wrap gap-1.5">
            ${QUICK_PATTERNS.map((p, idx) => `<button type="button" data-efr-pattern="${idx}" class="apple-sub px-2.5 py-1.5 rounded-xl text-[11px] font-bold t-main active:scale-95 transition">${p.label}</button>`).join("")}
            <button id="efrCopyW1Btn" type="button" class="apple-sub px-2.5 py-1.5 rounded-xl text-[11px] font-bold t-accent active:scale-95 transition">📋 คัดลอก ส.1 ทุกสัปดาห์</button>
          </div>
        </div>
      </div>

      <div class="apple-sub rounded-2xl p-3 space-y-1.5 text-xs">
        <div class="flex justify-between items-center">
          <span class="t-muted">รวมต่อคน (4 สัปดาห์):</span>
          <strong id="efrPerPersonPreview" class="t-main"></strong>
        </div>
        <div id="efrBreakdownPreview" class="text-[10px] t-muted text-right"></div>
        <div class="flex justify-between items-center pt-1 border-t" style="border-color: var(--card-border);">
          <span class="t-muted">ทั้งบ้าน (${MEMBERS.length} คน) รวมเดือนนี้:</span>
          <strong id="efrMonthlyPreview" class="t-accent text-sm"></strong>
        </div>
      </div>

      <button id="efrSaveBtn" type="button" class="btn-accent w-full py-3 rounded-2xl text-sm font-bold">💾 บันทึกยอดกองกลางเดือน ${state.monthKey}</button>
    </div>`,
    `เดือน ${formatMonthLabel(state.monthKey)} (${state.monthKey})`
  );

  const body = document.getElementById("sheetBody");
  const modeFixedBtn = body.querySelector("#efrModeFixedBtn");
  const modeCustomBtn = body.querySelector("#efrModeCustomBtn");
  const fixedBox = body.querySelector("#efrFixedBox");
  const customBox = body.querySelector("#efrCustomBox");
  const inp = body.querySelector("#efrRateInput");
  const perPersonEl = body.querySelector("#efrPerPersonPreview");
  const breakdownEl = body.querySelector("#efrBreakdownPreview");
  const preview = body.querySelector("#efrMonthlyPreview");

  const getCurrentTargets = () => {
    const round2 = (v) => Math.max(0, Math.round((Number(v) || 0) * 100) / 100);
    if (mode === "fixed") {
      const v = round2(parseFloat(inp.value));
      return { w1: v, w2: v, w3: v, w4: v };
    }
    const out = {};
    [1, 2, 3, 4].forEach((w) => {
      const el = body.querySelector(`[data-efr-week="${w}"]`);
      out[`w${w}`] = round2(parseFloat(el?.value));
    });
    return out;
  };

  const syncPreview = () => {
    const t = getCurrentTargets();
    const perPerson = Math.round((t.w1 + t.w2 + t.w3 + t.w4) * 100) / 100;
    perPersonEl.textContent = formatBaht(perPerson);
    breakdownEl.textContent = `ส.1 (${t.w1}) + ส.2 (${t.w2}) + ส.3 (${t.w3}) + ส.4 (${t.w4})`;
    preview.textContent = formatBaht(perPerson * MEMBERS.length);

    if (mode === "fixed") {
      const val = t.w1;
      body.querySelectorAll("[data-efr-preset]").forEach((b) => {
        const pv = Number(b.getAttribute("data-efr-preset"));
        b.className = `px-3 py-1.5 rounded-xl text-xs font-bold ${pv === val ? "btn-accent" : "apple-sub t-main"}`;
      });
    }
  };

  const setMode = (nextMode) => {
    mode = nextMode;
    modeFixedBtn.className = `py-2 rounded-xl text-xs font-bold transition ${mode === "fixed" ? "btn-accent" : "t-muted"}`;
    modeCustomBtn.className = `py-2 rounded-xl text-xs font-bold transition ${mode === "custom" ? "btn-accent" : "t-muted"}`;
    fixedBox.classList.toggle("hidden", mode !== "fixed");
    customBox.classList.toggle("hidden", mode !== "custom");
    if (mode === "custom") {
      // Sync week inputs from fixed input only if all 4 were previously equal
      const curT = [1, 2, 3, 4].map((w) => Number(body.querySelector(`[data-efr-week="${w}"]`)?.value) || 0);
      if (new Set(curT).size === 1) {
        const fv = Math.max(0, parseFloat(inp.value) || 0);
        [1, 2, 3, 4].forEach((w) => {
          const el = body.querySelector(`[data-efr-week="${w}"]`);
          if (el) el.value = fv;
        });
      }
    }
    syncPreview();
  };

  modeFixedBtn.addEventListener("click", () => { playMicroSound("tap"); setMode("fixed"); });
  modeCustomBtn.addEventListener("click", () => { playMicroSound("tap"); setMode("custom"); });

  inp.addEventListener("focus", () => inp.select());
  inp.addEventListener("input", syncPreview);
  body.querySelectorAll("[data-efr-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playMicroSound("tap");
      inp.value = btn.getAttribute("data-efr-preset");
      syncPreview();
    });
  });

  body.querySelectorAll("[data-efr-week]").forEach((el) => {
    el.addEventListener("focus", () => el.select());
    el.addEventListener("input", syncPreview);
  });

  body.querySelectorAll("[data-efr-pattern]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playMicroSound("tap");
      const pat = QUICK_PATTERNS[Number(btn.getAttribute("data-efr-pattern"))];
      if (!pat) return;
      pat.vals.forEach((v, idx) => {
        const el = body.querySelector(`[data-efr-week="${idx + 1}"]`);
        if (el) el.value = v;
      });
      syncPreview();
    });
  });

  body.querySelector("#efrCopyW1Btn")?.addEventListener("click", () => {
    playMicroSound("tap");
    const w1Val = Math.max(0, parseFloat(body.querySelector('[data-efr-week="1"]')?.value) || 0);
    [2, 3, 4].forEach((w) => {
      const el = body.querySelector(`[data-efr-week="${w}"]`);
      if (el) el.value = w1Val;
    });
    syncPreview();
  });

  syncPreview();

  body.querySelector("#efrSaveBtn").addEventListener("click", async () => {
    const nextTargets = getCurrentTargets();
    const totalPerPerson = Math.round((nextTargets.w1 + nextTargets.w2 + nextTargets.w3 + nextTargets.w4) * 100) / 100;
    if (totalPerPerson <= 0) {
      playMicroSound("alert");
      return showIsland("กรุณากำหนดยอดรวมอย่างน้อย 1 สัปดาห์มากกว่า 0 บาท", "⚠️");
    }
    const baseRate = nextTargets.w1 > 0 ? nextTargets.w1 : (Object.values(nextTargets).find((v) => v > 0) || 100);
    playMicroSound("success");
    closeSheet();
    try {
      await updateMonthField(state.monthKey, {
        weeklyTargetPerPerson: baseRate,
        weeklyTargets: nextTargets
      });
      if (state.monthData) {
        state.monthData.weeklyTargetPerPerson = baseRate;
        state.monthData.weeklyTargets = nextTargets;
      }
      renderAllViews();
      if (isCustomWeeklyTargets(nextTargets)) {
        showIsland(`ตั้งกองกลางรายสัปดาห์เป็น ${nextTargets.w1}/${nextTargets.w2}/${nextTargets.w3}/${nextTargets.w4} ฿ แล้ว`, "💎");
      } else {
        showIsland(`ตั้งกองกลางเป็น ${formatBaht(nextTargets.w1)}/สัปดาห์แล้ว`, "💎");
      }
    } catch (err) {
      console.error("save fund rate failed:", err);
      showIsland("บันทึกยอดกองกลางไม่สำเร็จ", "⚠️");
    }
  });
}

function openFuelConfigHubSheet(initialWeek = getDefaultWeekForMonth(state.monthKey)) {
  playMicroSound("tap");
  let selectedWk = initialWeek;

  const renderHub = () => {
    const fl = getFuelRoundInfo(state.monthData, selectedWk);
    openSheet(
      `⛽ ตั้งยอดค่าน้ำมัน (${formatMonthLabel(state.monthKey)})`,
      `<div class="space-y-3">
        <div class="flex gap-1.5">
          ${[1, 2, 3, 4].map((w) => {
            const wInfo = getFuelRoundInfo(state.monthData, w);
            return `<button type="button" data-fch-week="${w}" class="flex-1 py-2 rounded-xl text-xs font-bold ${w === selectedWk ? "btn-accent" : "apple-sub t-muted"}">ส.${w}${wInfo.completed ? " ✓" : ""}</button>`;
          }).join("")}
        </div>
        <div>
          <label class="text-[11px] font-bold t-muted">ยอดรวมค่าน้ำมัน สัปดาห์ที่ ${selectedWk} (บาท)</label>
          <input id="efTotalInput" type="number" inputmode="decimal" step="0.01" min="0" value="${fl.totalAmount}" placeholder="เช่น 1000" class="w-full apple-sub rounded-xl px-3 py-2.5 text-base font-black t-accent outline-none mt-1" />
        </div>
        <div>
          <label class="text-[11px] font-bold t-muted">รายละเอียด / ปั๊มที่เติม</label>
          <input id="efNoteInput" type="text" value="${fl.note}" class="w-full apple-sub rounded-xl px-3 py-2.5 text-xs t-main outline-none mt-1" />
        </div>
        <div class="apple-sub rounded-xl p-3 flex justify-between text-xs">
          <span class="t-muted">หาร ${MEMBERS.length} คน ตกคนละ:</span>
          <strong id="efPerPersonPreview" class="t-accent">${formatBaht(fl.perPerson)}</strong>
        </div>
        <button id="efSaveBtn" type="button" class="btn-accent w-full py-3 rounded-2xl text-sm font-bold">💾 บันทึกค่าน้ำมัน สัปดาห์ที่ ${selectedWk}</button>
        ${fl.completed
          ? `<button id="efReopenBtn" type="button" class="apple-sub w-full py-2.5 rounded-2xl text-xs font-bold t-warning">🔄 เปิดรอบสัปดาห์ที่ ${selectedWk} ใหม่</button>`
          : ""}
      </div>`,
      `สัปดาห์ที่ ${selectedWk} • ${fl.completed ? "ปิดรอบแล้ว" : "เปิดรับโอนอยู่"}`
    );

    const body = document.getElementById("sheetBody");
    const totalEl = body.querySelector("#efTotalInput");
    totalEl.addEventListener("focus", () => totalEl.select());
    totalEl.addEventListener("input", () => {
      body.querySelector("#efPerPersonPreview").textContent = formatBaht((parseFloat(totalEl.value) || 0) / MEMBERS.length);
    });
    body.querySelectorAll("[data-fch-week]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playMicroSound("tap");
        selectedWk = Number(btn.getAttribute("data-fch-week"));
        renderHub();
      });
    });
    body.querySelector("#efSaveBtn").addEventListener("click", async () => {
      const totalAmount = Math.max(0, parseFloat(totalEl.value) || 0);
      const note = body.querySelector("#efNoteInput").value.trim() || "เติมน้ำมันประจำสัปดาห์";
      const fuelRounds = structuredClone(state.monthData?.fuelRounds || {});
      fuelRounds[String(selectedWk)] = { weekNum: selectedWk, totalAmount, note, completed: fl.completed, paidMembers: fl.paidMembers };
      playMicroSound("success"); closeSheet();
      try {
        await updateMonthField(state.monthKey, { fuelRounds });
        showIsland(`ตั้งค่าน้ำมัน สัปดาห์ที่ ${selectedWk} = ${formatBaht(totalAmount)}`, "⛽");
      } catch (err) {
        console.error("save fuel round failed:", err);
        showIsland("บันทึกค่าน้ำมันไม่สำเร็จ", "⚠️");
      }
    });
    body.querySelector("#efReopenBtn")?.addEventListener("click", async () => {
      const fuelRounds = structuredClone(state.monthData?.fuelRounds || {});
      fuelRounds[String(selectedWk)] = { weekNum: selectedWk, totalAmount: fl.totalAmount, note: fl.note, completed: false, paidMembers: fl.paidMembers };
      playMicroSound("tap"); closeSheet();
      await updateMonthField(state.monthKey, { fuelRounds });
      showIsland(`เปิดรอบค่าน้ำมัน สัปดาห์ที่ ${selectedWk} ใหม่แล้ว`, "🔄");
    });
  };

  renderHub();
}

function openEditFuelRoundSheet(weekNum) {
  openFuelConfigHubSheet(weekNum);
}

function openFuelPaySheet(memberId, weekNum) {
  playMicroSound("tap");
  const member = getMemberById(memberId);
  const isOwner = member.id === state.currentUserId;
  const fl = getFuelRoundInfo(state.monthData, weekNum);
  const existingPay = fl.paidMembers[memberId];

  if (fl.totalAmount <= 0 && !existingPay?.paid) {
    return showIsland(`ยังไม่ได้ตั้งยอดค่าน้ำมันสัปดาห์ที่ ${weekNum} (ตั้งค่าได้ในแท็บ ⚙️ ตั้งค่า)`, "⛽");
  }
  if (existingPay?.paid) {
    const savedSlips = Array.isArray(existingPay.slips) && existingPay.slips.length > 0
      ? existingPay.slips.filter((s) => s?.url)
      : (existingPay.slipUrl ? [{ url: existingPay.slipUrl, date: existingPay.date || "", slipTime: existingPay.slipTime || "" }] : []);
    openSheet(
      `⛽ สถานะโอนค่าน้ำมัน สัปดาห์ที่ ${weekNum}`,
      `<div class="space-y-3 text-center">
        <div class="apple-sub rounded-2xl p-3.5"><div class="text-sm font-extrabold t-success">✅ ${member.emoji} ${member.name} โอนครบแล้ว</div><div class="text-xl font-black t-main mt-1">${formatBaht(existingPay.amount || fl.perPerson)}</div><div class="text-[10px] t-muted mt-0.5">วันที่บันทึก: ${existingPay.date || "-"}${existingPay.slipTime ? ` ${existingPay.slipTime}` : ""}</div></div>
        ${savedSlips.length > 0
          ? `<div class="space-y-2">${savedSlips.map((s, idx) => `
              <div class="apple-sub rounded-2xl p-2 space-y-1.5">
                ${savedSlips.length > 1 ? `<div class="text-[10px] font-bold t-muted">สลิปที่ ${idx + 1}</div>` : ""}
                <img src="${s.url}" alt="สลิปค่าน้ำมัน" class="max-h-56 rounded-xl mx-auto object-contain" />
              </div>`).join("")}</div>`
          : `<div class="text-xs t-muted">ไม่ได้แนบรูปสลิปไว้</div>`}
        ${!fl.completed && isOwner ? `<button id="fpUndoBtn" type="button" class="w-full py-2.5 rounded-2xl text-xs font-bold apple-sub t-danger">↩️ ยกเลิกสถานะโอนของ ${member.name}</button>` : ""}
      </div>`
    );
    document.getElementById("fpUndoBtn")?.addEventListener("click", async () => {
      const fuelRounds = structuredClone(state.monthData?.fuelRounds || {});
      if (fuelRounds[String(weekNum)]?.paidMembers?.[memberId]) delete fuelRounds[String(weekNum)].paidMembers[memberId];
      playMicroSound("alert"); closeSheet(); showIsland(`ยกเลิกสถานะโอนของ ${member.name} แล้ว`, "↩️");
      await updateMonthField(state.monthKey, { fuelRounds });
    });
    return;
  }
  if (fl.completed) return showIsland("รอบนี้ปิดแล้ว กดปุ่ม 'เปิดรอบนี้ใหม่' หากต้องการแก้ไข", "🔒");
  if (!isOwner) {
    playMicroSound("alert");
    return showIsland(`ไม่สามารถจ่ายค่าน้ำมันแทน ${member.name} ได้ กรุณาสลับแอคเคาท์เป็นเจ้าตัวก่อน`, "🔒");
  }

  let isSaving = false;
  openSheet(
    `⛽ โอนค่าน้ำมัน สัปดาห์ที่ ${weekNum}`,
    `<div class="apple-sub rounded-2xl p-3.5 flex items-center justify-between"><div><div class="text-xs font-bold t-accent">ยอดค่าน้ำมันที่ต้องโอน</div><div class="text-[10px] t-muted">${fl.note}</div></div><div class="text-2xl font-black t-accent">${formatBaht(fl.perPerson)}</div></div>
    <div class="apple-sub rounded-2xl p-3.5 flex items-center gap-3.5"><div id="fpQrCanvas" class="bg-white p-2 rounded-xl flex-shrink-0 shadow-sm [&_img]:w-24 [&_img]:h-24 [&_canvas]:w-24 [&_canvas]:h-24"></div><div class="min-w-0 flex-1 space-y-1"><div class="text-xs font-bold t-main">📱 PromptPay QR (ฝังยอดเป๊ะ)</div><div class="text-[11px] t-muted">พร้อมเพย์: <strong class="t-main tracking-wider">${maskPromptPayId()}</strong></div><div class="text-[10px] t-accent font-semibold pt-0.5">🔒 ปกปิดเลขเพื่อความปลอดภัย • สแกน QR เพื่อโอน</div></div></div>
    <div id="fpSlipUploaderBox"></div>
    <button id="fpConfirmBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">✅ ยืนยันโอนค่าน้ำมัน ${formatBaht(fl.perPerson)}</button>`,
    `ผู้โอน: ${member.emoji} ${member.name}`
  );
  const body = document.getElementById("sheetBody");
  setTimeout(() => renderPromptPayQr(body.querySelector("#fpQrCanvas"), fl.perPerson, getHousePromptPayId()), 40);
  body.querySelector("#fpCopyPpBtn")?.addEventListener("click", copyPromptPayId);

  const uploader = createMultiSlipUploader(body.querySelector("#fpSlipUploaderBox"), {
    label: `📎 แนบสลิปโอนค่าน้ำมันของ ${member.name} (เพิ่มได้มากกว่า 1 ใบ)`,
    showOcrSuggest: true
  });

  const confirmBtn = body.querySelector("#fpConfirmBtn");
  prepareSendMorphButton(confirmBtn);
  confirmBtn.addEventListener("click", async () => {
    if (isSaving) return;
    if (member.id !== state.currentUserId) {
      playMicroSound("alert");
      return showIsland(`ไม่สามารถจ่ายค่าน้ำมันแทน ${member.name} ได้ กรุณาสลับแอคเคาท์ก่อน`, "🔒");
    }
    isSaving = true;
    try {
      const slipCount = await runSendMorph(confirmBtn, async () => {
        const res = await uploader.prepareAndValidate();
        if (res.duplicate) return false;

        const fuelRounds = structuredClone(state.monthData?.fuelRounds || {});
        const curRound = fuelRounds[String(weekNum)] || { weekNum, totalAmount: fl.totalAmount, note: fl.note, completed: false, paidMembers: {} };
        if (!curRound.paidMembers) curRound.paidMembers = {};
        curRound.paidMembers[memberId] = {
          paid: true,
          amount: fl.perPerson,
          date: res.primaryDate,
          slipTime: res.primaryTime,
          detail: res.primaryDetail,
          slips: res.slipsPayload,
          slipUrl: res.primaryUrl,
          url: res.primaryUrl
        };
        fuelRounds[String(weekNum)] = curRound;
        const stats = { ...(state.globalData?.stats || {}) };
        const uStat = getMemberStats(memberId);
        uStat.fastPay = (uStat.fastPay || 0) + 1;
        if (res.slipsPayload.length > 0) uStat.totalSlips = (uStat.totalSlips || 0) + res.slipsPayload.length;
        stats[memberId] = uStat;
        const nextHashes = [...res.existingHashes, ...res.newHashes];
        await Promise.all([
          updateMonthField(state.monthKey, { fuelRounds, slipHashes: nextHashes }),
          updateGlobalField({ stats })
        ]);
        return res.slipsPayload.length;
      });
      if (slipCount === false) {
        isSaving = false;
        return;
      }
      playMicroSound("success"); spawnCelebration("confetti", 28); closeSheet();
      const slipNote = slipCount > 0 ? ` (${slipCount} สลิป)` : "";
      showIsland(`${member.name} เติมเข้าถัง +${formatBaht(fl.perPerson)}${slipNote} แล้ว!`, "⛽");
    } catch (err) {
      console.error("save fuel payment failed:", err);
      isSaving = false;
      showIsland("บันทึกค่าน้ำมันไม่สำเร็จ กรุณาลองใหม่", "⚠️");
    }
  });
}

function openFundWithdrawSheet(opts = {}) {
  const isAdvance = opts?.mode === "advance";
  playMicroSound("tap");
  const attachedSlips = [];
  let isSaving = false;
  let batchMode = "separate"; // When >1 slip: "separate" (1 slip = 1 tx) | "combined" (all slips = 1 tx)
  let userPickedMode = false;
  let userEditedItems = false;
  let userEditedSlipTotal = false;
  let userEditedDate = false;
  let userEditedTime = false;
  let draftItems = [{ name: "", category: "supplies", amount: "" }];

  const defaultToday = getThaiTodayStr();
  const defaultNow = getCurrentTimeStr();

  openSheet(
    isAdvance ? "🧾 บันทึกสำรองจ่ายส่วนตัว" : "💸 เบิกเงินจากกองกลาง",
    `<div class="space-y-3">
      <div><label class="text-[11px] font-bold t-muted">${isAdvance ? "👤 ใครเป็นคนสำรองจ่าย?" : "👤 ใครเป็นคนเบิกเงิน?"}</label><select id="fwMemberSelect" class="w-full apple-sub rounded-xl px-3 py-2 text-xs font-bold t-main outline-none mt-1" style="background: var(--card-solid);">${MEMBERS.map((m) => `<option value="${m.id}" ${m.id === state.currentUserId ? "selected" : ""}>${m.emoji} ${m.name}</option>`).join("")}</select></div>

      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <label class="text-[11px] font-bold t-muted">📎 แนบสลิปใบเสร็จ (สแกนยอด • เวลา • รายละเอียด &amp; จัดกลุ่มอัตโนมัติ)</label>
          <span id="fwSlipCountBadge" class="text-[10px] font-bold t-accent">0 สลิป</span>
        </div>
        <input id="fwSlipInput" type="file" accept="image/*" multiple class="hidden" />
        <button id="fwPickSlipBtn" type="button" class="w-full apple-sub py-2.5 px-3 rounded-xl text-xs font-bold t-accent border border-dashed active:scale-95 transition" style="border-color: var(--accent);">+ เลือกรูปสลิป / ใบเสร็จ (เลือกได้หลายใบ)</button>
        <div id="fwOcrStatus" class="text-[11px] t-accent font-semibold hidden"></div>

        <!-- Mode switcher shown automatically when 2+ slips are attached -->
        <div id="fwModeToggleBox" class="hidden apple-sub rounded-2xl p-2 space-y-1.5 border" style="border-color: var(--card-border);">
          <div class="text-[10px] font-bold t-muted px-1">เลือกรูปแบบการบันทึกหลายสลิป:</div>
          <div id="fwModeTrack" class="seg-2">
            <div id="fwModePill" class="seg-2-pill"></div>
            <button id="fwModeSeparateBtn" type="button" class="seg-btn text-[11px]">🧾 แยกทีละสลิป</button>
            <button id="fwModeCombinedBtn" type="button" class="seg-btn text-[11px]">📦 รวมเป็น 1 รายการ</button>
          </div>
        </div>

        <div id="fwSlipGroupSummary" class="hidden apple-sub rounded-2xl p-3 space-y-2 border" style="border-color: var(--accent);"></div>
        <div id="fwSlipPreviewList" class="space-y-2"></div>
      </div>

      <!-- Single-transaction fields (shown for 0-1 slip or "combined" mode) -->
      <div id="fwSingleTxSection" class="space-y-3">
        <div class="grid grid-cols-3 gap-2">
          <div><label class="text-[11px] font-bold t-muted">ยอดรวมสลิป (฿)</label><input id="fwSlipTotal" type="number" step="0.01" placeholder="451.25" class="w-full apple-sub rounded-xl px-2.5 py-2 text-sm font-bold t-main outline-none mt-1" /></div>
          <div><label class="text-[11px] font-bold t-muted">วันที่ทำรายการ</label><input id="fwDateInput" type="text" value="${defaultToday}" class="w-full apple-sub rounded-xl px-2.5 py-2 text-xs font-semibold t-main outline-none mt-1" /></div>
          <div><label class="text-[11px] font-bold t-muted">เวลาที่เกิดรายการ</label><input id="fwTimeInput" type="text" value="${defaultNow}" placeholder="HH:mm" class="w-full apple-sub rounded-xl px-2.5 py-2 text-xs font-semibold t-main outline-none mt-1" /></div>
        </div>

        <div class="apple-sub rounded-2xl p-3 space-y-2"><label class="flex items-center gap-2 cursor-pointer"><input id="fwHasPersonal" type="checkbox" class="w-4 h-4 accent-sky-400" /><span class="text-xs font-bold t-warning">✂️ แยกเงินส่วนตัวออกจากบิลนี้ (ซื้อของตัวเองรวมในสลิป)</span></label><div id="fwPersonalFields" class="hidden grid grid-cols-2 gap-2 pt-1"><input id="fwPersonalAmt" type="number" step="0.01" placeholder="ยอดส่วนตัว (เช่น 75)" class="apple-sub rounded-xl px-2.5 py-2 text-xs font-bold t-warning outline-none" /><input id="fwPersonalNote" type="text" placeholder="รายละเอียดของส่วนตัว" class="apple-sub rounded-xl px-2.5 py-2 text-xs t-main outline-none" /></div></div>
        <div class="space-y-2"><div class="flex items-center justify-between"><span class="text-xs font-bold t-main">🛒 รายการสินค้าที่ซื้อเข้าบ้าน</span><button id="fwAddItemBtn" type="button" class="px-2.5 py-1 rounded-xl text-[11px] font-bold" style="background: var(--accent-soft); color: var(--accent);">+ เพิ่มสินค้า</button></div><div id="fwItemsContainer" class="space-y-2"></div></div>
      </div>

      <div class="apple-sub rounded-2xl p-3.5 space-y-1">
        <div class="flex justify-between text-xs"><span id="fwItemsSumLabel" class="t-muted">ยอดรวมสินค้าที่ระบุ:</span><strong id="fwItemsSumText" class="t-main">0 ฿</strong></div>
        <div class="flex justify-between text-sm font-black pt-1 border-t" style="border-color: var(--card-border);"><span id="fwNetLabel" class="t-accent">${isAdvance ? "ยอดสำรองจ่ายจริง (รอคืนจากกองกลาง):" : "ยอดเบิกกองกลางจริง:"}</span><span id="fwNetAmountText" class="t-accent">0 ฿</span></div>
      </div>
      <button id="fwSaveBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">${isAdvance ? "✅ ยืนยันบันทึกสำรองจ่าย" : "✅ ยืนยันเบิกเงินจากกองกลาง"}</button>
    </div>`,
    isAdvance ? "ออกเงินส่วนตัวไปก่อน • รอรับเงินคืนจากกองกลาง" : ""
  );

  const body = document.getElementById("sheetBody");
  const slipInput = body.querySelector("#fwSlipInput");
  const pickSlipBtn = body.querySelector("#fwPickSlipBtn");
  const slipCountBadge = body.querySelector("#fwSlipCountBadge");
  const ocrStatusEl = body.querySelector("#fwOcrStatus");
  const modeToggleBox = body.querySelector("#fwModeToggleBox");
  const modeTrackEl = body.querySelector("#fwModeTrack");
  const modePillEl = body.querySelector("#fwModePill");
  const modeSeparateBtn = body.querySelector("#fwModeSeparateBtn");
  const modeCombinedBtn = body.querySelector("#fwModeCombinedBtn");
  const groupSummaryEl = body.querySelector("#fwSlipGroupSummary");
  const previewListEl = body.querySelector("#fwSlipPreviewList");
  const singleTxSection = body.querySelector("#fwSingleTxSection");
  const slipTotalEl = body.querySelector("#fwSlipTotal");
  const dateInputEl = body.querySelector("#fwDateInput");
  const timeInputEl = body.querySelector("#fwTimeInput");
  const hasPersonalEl = body.querySelector("#fwHasPersonal");
  const personalFieldsEl = body.querySelector("#fwPersonalFields");
  const personalAmtEl = body.querySelector("#fwPersonalAmt");
  const itemsContainer = body.querySelector("#fwItemsContainer");
  const itemsSumLabel = body.querySelector("#fwItemsSumLabel");
  const itemsSumText = body.querySelector("#fwItemsSumText");
  const netLabel = body.querySelector("#fwNetLabel");
  const netAmountText = body.querySelector("#fwNetAmountText");
  const saveBtn = body.querySelector("#fwSaveBtn");
  prepareSendMorphButton(saveBtn);

  const isSeparateMode = () => attachedSlips.length > 1 && batchMode === "separate";

  const getSlipEffectiveAmount = (s) => {
    const val = parseFloat(s.amount);
    if (Number.isFinite(val) && val > 0) return Math.round(val * 100) / 100;
    const ocr = Number(s.ocrAmount) || 0;
    return ocr > 0 ? Math.round(ocr * 100) / 100 : 0;
  };

  const getAttachedSlipsTotal = () =>
    Math.round(attachedSlips.reduce((sum, s) => sum + getSlipEffectiveAmount(s), 0) * 100) / 100;

  const syncCombinedHeaderFromSlips = () => {
    if (attachedSlips.length === 0) return;
    const total = getAttachedSlipsTotal();
    if (!userEditedSlipTotal && total > 0) {
      slipTotalEl.value = total;
    }
    const dates = attachedSlips.map((s) => s.date || s.ocrDate).filter(Boolean);
    if (!userEditedDate && dates.length > 0) {
      dateInputEl.value = dates[0];
    }
    const times = Array.from(new Set(attachedSlips.map((s) => s.time || s.ocrTime).filter(Boolean))).sort();
    if (!userEditedTime && times.length > 0) {
      timeInputEl.value = times.length > 1 ? `${times[0]}–${times[times.length - 1]}` : times[0];
    }
  };

  const calcNet = () => {
    if (isSeparateMode()) {
      const batchTotal = getAttachedSlipsTotal();
      itemsSumLabel.textContent = "จำนวนรายการที่จะบันทึก:";
      itemsSumText.textContent = `${attachedSlips.length} รายการ (แยกตามวัน-เวลาสลิป)`;
      netLabel.textContent = isAdvance ? "ยอดสำรองจ่ายรวมทั้งหมด:" : "ยอดเบิกกองกลางรวมทั้งหมด:";
      netAmountText.textContent = formatBaht(batchTotal);
      if (!isSaving) {
        const actionWord = isAdvance ? "สำรองจ่าย" : "เบิกเงิน";
        setSendMorphLabel(
          saveBtn,
          batchTotal > 0
            ? `✅ ยืนยัน${actionWord} ${attachedSlips.length} รายการ (รวม ${formatBaht(batchTotal)})`
            : `✅ ยืนยัน${actionWord} ${attachedSlips.length} รายการ`
        );
      }
      return { itemsSum: batchTotal, slipTotal: batchTotal, personalAmt: 0, netAmount: batchTotal };
    }

    const itemsSum = Math.round(draftItems.reduce((s, it) => s + (parseFloat(it.amount) || 0), 0) * 100) / 100;
    const slipTotal = parseFloat(slipTotalEl.value) || 0;
    const personalAmt = hasPersonalEl.checked ? (parseFloat(personalAmtEl.value) || 0) : 0;
    const netFromSlip = slipTotal > 0 ? Math.max(0, Math.round((slipTotal - personalAmt) * 100) / 100) : itemsSum;
    itemsSumLabel.textContent = "ยอดรวมสินค้าที่ระบุ:";
    itemsSumText.textContent = formatBaht(itemsSum);
    netLabel.textContent = isAdvance ? "ยอดสำรองจ่ายจริง (รอคืนจากกองกลาง):" : "ยอดเบิกกองกลางจริง:";
    netAmountText.textContent = formatBaht(netFromSlip);
    if (!isSaving) {
      setSendMorphLabel(saveBtn, isAdvance ? "✅ ยืนยันบันทึกสำรองจ่าย" : "✅ ยืนยันเบิกเงินจากกองกลาง");
    }
    return { itemsSum, slipTotal: slipTotal || itemsSum, personalAmt, netAmount: netFromSlip };
  };

  const updateModeUI = () => {
    const hasMulti = attachedSlips.length > 1;
    modeToggleBox.classList.toggle("hidden", !hasMulti);
    singleTxSection.classList.toggle("hidden", isSeparateMode());

    if (hasMulti) {
      modeSeparateBtn.textContent = `🧾 แยกทีละสลิป (${attachedSlips.length})`;
      modeSeparateBtn.style.color = batchMode === "separate" ? "var(--accent-text)" : "var(--text-sub)";
      modeCombinedBtn.style.color = batchMode === "combined" ? "var(--accent-text)" : "var(--text-sub)";
      animateSplitPill(modePillEl, modeTrackEl, batchMode === "separate" ? modeSeparateBtn : modeCombinedBtn);
    }
    calcNet();
  };

  const applyGroupedSlipsToItems = (force = false) => {
    if (isSeparateMode()) return;
    if (!force && userEditedItems) return;
    if (attachedSlips.length === 0) return;
    const groups = groupSlipsByCategory(attachedSlips);
    const nextItems = groups.map((g) => ({
      category: g.category,
      name: g.details.length > 0 ? g.details.join(", ") : g.label.replace(/^[^\s]+\s+/, ""),
      amount: g.totalAmount > 0 ? String(g.totalAmount) : ""
    }));
    if (nextItems.length > 0) {
      draftItems = nextItems;
      renderItemRows();
    }
  };

  const renderGroupSummary = () => {
    if (attachedSlips.length > 0) {
      const groups = groupSlipsByCategory(attachedSlips);
      const totalAll = getAttachedSlipsTotal();
      groupSummaryEl.classList.remove("hidden");
      groupSummaryEl.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-extrabold t-accent">🏷️ จัดกลุ่มสลิปอัตโนมัติ (${groups.length} กลุ่ม${totalAll > 0 ? ` • รวม ${formatBaht(totalAll)}` : ""})</span>
          ${!isSeparateMode() ? `<button id="fwApplyGroupsBtn" type="button" class="px-2 py-1 rounded-lg text-[10px] font-bold" style="background: var(--accent-soft); color: var(--accent);">✨ ใส่ลงรายการสินค้า</button>` : ""}
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${groups.map((g) => `
            <span class="apple-sub px-2 py-1 rounded-xl text-[10px] font-bold t-main">
              ${g.label} • ${g.count} ใบ${g.totalAmount > 0 ? ` (${formatBaht(g.totalAmount)})` : ""}
            </span>`).join("")}
        </div>`;
      groupSummaryEl.querySelector("#fwApplyGroupsBtn")?.addEventListener("click", () => {
        playMicroSound("tap");
        userEditedItems = false;
        applyGroupedSlipsToItems(true);
        renderGroupSummary();
        showIsland("จัดกลุ่มสลิปลงรายการสินค้าแล้ว", "🏷️");
      });
    } else {
      groupSummaryEl.classList.add("hidden");
      groupSummaryEl.innerHTML = "";
    }
  };

  const renderSlipPreviews = () => {
    updateModeUI();
    slipCountBadge.textContent = `${attachedSlips.length} สลิป`;
    pickSlipBtn.textContent = attachedSlips.length > 0
      ? `+ เพิ่มสลิป / ใบเสร็จอีกใบ (แนบแล้ว ${attachedSlips.length} ใบ)`
      : "+ เลือกรูปสลิป / ใบเสร็จ (เลือกได้หลายใบ)";

    const ocrSum = getAttachedSlipsTotal();
    const anyUploading = attachedSlips.some((s) => !s.uploadDone);

    if (ocrSum > 0 && !isSeparateMode()) {
      ocrStatusEl.classList.remove("hidden");
      ocrStatusEl.innerHTML = `<button id="fwUseOcrSumBtn" type="button" class="underline font-bold">✨ สแกนยอดรวมจากสลิปได้ ${formatBaht(ocrSum)} — แตะเพื่อกรอกลงช่องยอดรวม</button>`;
      ocrStatusEl.querySelector("#fwUseOcrSumBtn")?.addEventListener("click", () => {
        userEditedSlipTotal = false;
        slipTotalEl.value = ocrSum;
        calcNet();
      });
    } else if (anyUploading) {
      ocrStatusEl.classList.remove("hidden");
      ocrStatusEl.textContent = "⏳ กำลังย่อภาพ อัปโหลด และสแกนสลิป...";
    } else if (attachedSlips.length > 0) {
      ocrStatusEl.classList.remove("hidden");
      ocrStatusEl.textContent = isSeparateMode()
        ? `✅ อัปโหลดครบ ${attachedSlips.length} สลิป • แยกบันทึกเป็น ${attachedSlips.length} รายการตามวัน-เวลาแต่ละสลิป`
        : `✅ อัปโหลดสลิปครบ ${attachedSlips.length} ใบแล้ว`;
    } else {
      ocrStatusEl.classList.add("hidden");
      ocrStatusEl.textContent = "";
    }

    renderGroupSummary();

    const sepMode = isSeparateMode();
    previewListEl.innerHTML = attachedSlips.map((s, idx) => {
      const amtVal = s.amount !== "" && s.amount != null ? s.amount : (s.ocrAmount || "");
      const dateVal = s.date || s.ocrDate || defaultToday;
      const timeVal = s.time || s.ocrTime || defaultNow;
      return `
      <div class="apple-sub rounded-xl p-2.5 space-y-2">
        <div class="flex items-start gap-2.5">
          ${s.dataUrl
            ? `<img src="${s.dataUrl}" alt="สลิป ${idx + 1}" class="w-12 h-12 rounded-lg object-cover flex-shrink-0 border" style="border-color: var(--card-border);" />`
            : `<div class="w-12 h-12 rounded-lg apple-sub flex items-center justify-center text-sm flex-shrink-0">🖼️</div>`}
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs font-bold t-main truncate">ใบเสร็จ / สลิปที่ ${idx + 1}</span>
              <span class="text-[10px] font-semibold ${s.uploadDone ? "t-success" : "t-accent"} flex-shrink-0">${s.uploadDone ? "✅ พร้อม" : "⏳ อัปโหลด"}</span>
            </div>
            ${formatSlipOcrBadgesHtml(s, { showCategory: false })}
          </div>
          <button type="button" data-fw-rm-slip="${s.id}" class="apple-sub w-7 h-7 rounded-lg text-xs font-bold t-danger flex-shrink-0">✕</button>
        </div>

        ${sepMode ? `
          <div class="grid grid-cols-3 gap-1.5 pt-1 border-t" style="border-color: var(--card-border);">
            <div>
              <label class="text-[9px] t-muted block">ยอดเงิน (฿)</label>
              <input data-fw-slip-amt="${s.id}" type="number" step="0.01" value="${escapeHtml(amtVal)}" placeholder="0.00" class="w-full apple-sub rounded-lg px-2 py-1 text-xs font-black t-accent outline-none" />
            </div>
            <div>
              <label class="text-[9px] t-muted block">วันที่</label>
              <input data-fw-slip-date="${s.id}" type="text" value="${escapeHtml(dateVal)}" placeholder="ว/ด/ป" class="w-full apple-sub rounded-lg px-2 py-1 text-[11px] font-semibold t-main outline-none" />
            </div>
            <div>
              <label class="text-[9px] t-muted block">เวลา</label>
              <input data-fw-slip-time="${s.id}" type="text" value="${escapeHtml(timeVal)}" placeholder="HH:mm" class="w-full apple-sub rounded-lg px-2 py-1 text-[11px] font-semibold t-main outline-none" />
            </div>
          </div>` : ""}

        <div class="grid grid-cols-2 gap-1.5 ${sepMode ? "" : "pt-1 border-t"}" style="border-color: var(--card-border);">
          <select data-fw-slip-cat="${s.id}" class="apple-sub rounded-lg px-2 py-1 text-[11px] font-bold t-main outline-none" style="background: var(--card-solid);">
            ${WITHDRAW_CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === (s.category || "other") ? "selected" : ""}>${c.label}</option>`).join("")}
          </select>
          <input data-fw-slip-detail="${s.id}" type="text" value="${escapeHtml(s.detail || "")}" placeholder="รายละเอียดสลิป..." class="apple-sub rounded-lg px-2 py-1 text-[11px] t-main outline-none" />
        </div>
      </div>`;
    }).join("");

    previewListEl.querySelectorAll("[data-fw-rm-slip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playMicroSound("tap");
        const i = attachedSlips.findIndex((x) => x.id === btn.getAttribute("data-fw-rm-slip"));
        if (i !== -1) attachedSlips.splice(i, 1);
        syncCombinedHeaderFromSlips();
        renderSlipPreviews();
        applyGroupedSlipsToItems(false);
      });
    });

    previewListEl.querySelectorAll("[data-fw-slip-amt]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const target = attachedSlips.find((x) => x.id === inp.getAttribute("data-fw-slip-amt"));
        if (!target) return;
        target.amount = inp.value;
        target.userEditedAmount = true;
        renderGroupSummary();
        calcNet();
      });
    });

    previewListEl.querySelectorAll("[data-fw-slip-date]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const target = attachedSlips.find((x) => x.id === inp.getAttribute("data-fw-slip-date"));
        if (!target) return;
        target.date = inp.value;
        target.userEditedDate = true;
      });
    });

    previewListEl.querySelectorAll("[data-fw-slip-time]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const target = attachedSlips.find((x) => x.id === inp.getAttribute("data-fw-slip-time"));
        if (!target) return;
        target.time = inp.value;
        target.userEditedTime = true;
      });
    });

    previewListEl.querySelectorAll("[data-fw-slip-cat]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const target = attachedSlips.find((x) => x.id === sel.getAttribute("data-fw-slip-cat"));
        if (!target) return;
        target.category = sel.value;
        target.userPickedCategory = true;
        renderSlipPreviews();
        applyGroupedSlipsToItems(false);
      });
    });

    previewListEl.querySelectorAll("[data-fw-slip-detail]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const target = attachedSlips.find((x) => x.id === inp.getAttribute("data-fw-slip-detail"));
        if (!target) return;
        target.detail = inp.value;
        target.userEditedDetail = true;
        if (!target.userPickedCategory && inp.value.trim()) {
          const cls = classifyWithdrawCategory(inp.value);
          if (cls.category && cls.category !== "other") {
            target.category = cls.category;
            const catSel = previewListEl.querySelector(`[data-fw-slip-cat="${target.id}"]`);
            if (catSel) catSel.value = cls.category;
          }
        }
        renderGroupSummary();
      });
    });
  };

  const renderItemRows = () => {
    itemsContainer.innerHTML = draftItems.map((it, idx) => `
      <div class="apple-sub rounded-xl p-2 space-y-1.5">
        <div class="flex gap-1.5">
          <select data-item-cat="${idx}" class="apple-sub rounded-lg px-2 py-1.5 text-[11px] t-main outline-none" style="background: var(--card-solid);">${WITHDRAW_CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === it.category ? "selected" : ""}>${c.label}</option>`).join("")}</select>
          <input data-item-amt="${idx}" type="number" step="0.01" value="${it.amount}" placeholder="ราคา (฿)" class="apple-sub rounded-lg px-2 py-1.5 text-xs font-bold t-accent w-24 outline-none" />
          ${draftItems.length > 1 ? `<button type="button" data-item-del="${idx}" class="apple-sub px-2 rounded-lg text-xs t-danger">✕</button>` : ""}
        </div>
        <input data-item-name="${idx}" type="text" value="${escapeHtml(it.name || "")}" placeholder="ชื่อสินค้า / รายละเอียด" class="w-full apple-sub rounded-lg px-2.5 py-1.5 text-xs t-main outline-none" />
      </div>`).join("");
    itemsContainer.querySelectorAll("[data-item-cat]").forEach((el) => el.addEventListener("change", () => { userEditedItems = true; draftItems[el.dataset.itemCat].category = el.value; }));
    itemsContainer.querySelectorAll("[data-item-name]").forEach((el) => el.addEventListener("input", () => { userEditedItems = true; draftItems[el.dataset.itemName].name = el.value; }));
    itemsContainer.querySelectorAll("[data-item-amt]").forEach((el) => el.addEventListener("input", () => { userEditedItems = true; draftItems[el.dataset.itemAmt].amount = el.value; calcNet(); }));
    itemsContainer.querySelectorAll("[data-item-del]").forEach((el) => el.addEventListener("click", () => { userEditedItems = true; draftItems.splice(Number(el.dataset.itemDel), 1); renderItemRows(); calcNet(); }));
    calcNet();
  };

  modeSeparateBtn.addEventListener("click", () => {
    playMicroSound("tap");
    batchMode = "separate";
    userPickedMode = true;
    renderSlipPreviews();
  });

  modeCombinedBtn.addEventListener("click", () => {
    playMicroSound("tap");
    batchMode = "combined";
    userPickedMode = true;
    syncCombinedHeaderFromSlips();
    renderSlipPreviews();
    applyGroupedSlipsToItems(false);
  });

  body.querySelector("#fwAddItemBtn").addEventListener("click", () => { playMicroSound("tap"); userEditedItems = true; draftItems.push({ name: "", category: "supplies", amount: "" }); renderItemRows(); });
  hasPersonalEl.addEventListener("change", () => { personalFieldsEl.classList.toggle("hidden", !hasPersonalEl.checked); calcNet(); });
  slipTotalEl.addEventListener("input", () => { userEditedSlipTotal = true; calcNet(); });
  personalAmtEl.addEventListener("input", calcNet);
  dateInputEl.addEventListener("input", () => { userEditedDate = true; });
  timeInputEl.addEventListener("input", () => { userEditedTime = true; });

  pickSlipBtn.addEventListener("click", () => {
    playMicroSound("tap");
    slipInput.value = "";
    slipInput.click();
  });

  slipInput.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    files.forEach((file) => {
      const entry = startSlipFileUpload(file, {
        onUpdate: (updated) => {
          if (updated.ocrDone) {
            if (!updated.userEditedAmount && updated.ocrAmount) updated.amount = String(updated.ocrAmount);
            if (!updated.userEditedDate && updated.ocrDate) updated.date = updated.ocrDate;
            if (!updated.userEditedTime && updated.ocrTime) updated.time = updated.ocrTime;
            syncCombinedHeaderFromSlips();
            applyGroupedSlipsToItems(false);
          }
          renderSlipPreviews();
        },
        runOcr: true
      });
      entry.amount = "";
      entry.date = "";
      entry.time = "";
      attachedSlips.push(entry);
    });
    if (attachedSlips.length > 1 && !userPickedMode) {
      batchMode = "separate";
    }
    syncCombinedHeaderFromSlips();
    renderSlipPreviews();
  });

  saveBtn.addEventListener("click", async () => {
    if (isSaving) return;
    const memberId = body.querySelector("#fwMemberSelect").value;
    const sepMode = isSeparateMode();

    const triggerInvalidShake = (msg) => {
      playMicroSound("alert");
      saveBtn.classList.remove("is-error");
      void saveBtn.offsetWidth;
      saveBtn.classList.add("is-error");
      setTimeout(() => saveBtn.classList.remove("is-error"), 420);
      return showIsland(msg, "⚠️");
    };

    if (sepMode) {
      for (let i = 0; i < attachedSlips.length; i++) {
        if (getSlipEffectiveAmount(attachedSlips[i]) <= 0) {
          return triggerInvalidShake(`กรุณากรอกยอดเงินของสลิปที่ ${i + 1} ให้มากกว่า 0 บาท`);
        }
      }
    } else {
      const { netAmount } = calcNet();
      if (netAmount <= 0) {
        return triggerInvalidShake(
          isAdvance
            ? "กรุณากรอกยอดสำรองจ่ายให้มากกว่า 0 บาท"
            : "กรุณากรอกยอดเบิกเข้าบ้านให้มากกว่า 0 บาท"
        );
      }
    }

    isSaving = true;
    try {
      const outcome = await runSendMorph(saveBtn, async () => {
        if (attachedSlips.length > 0) {
          await Promise.all(attachedSlips.map((s) => s.readyPromise));
        }

        const existingHashes = state.monthData?.slipHashes || [];
        const newHashes = [];
        for (const s of attachedSlips) {
          if (!s.imageHash) continue;
          const fp = buildSlipFingerprint({ imageHash: s.imageHash });
          if (isDuplicateSlip(existingHashes, fp) || newHashes.includes(fp)) {
            playMicroSound("alert");
            triggerHaptic([35, 45, 35]);
            showIsland("🚨 ตรวจพบรูปสลิปซ้ำกับที่เคยแนบในเดือนนี้!", "🚫");
            return false;
          }
          newHashes.push(fp);
        }

        if (sepMode) {
          const baseTs = Date.now();
          if (isAdvance) {
            const advancesBatch = attachedSlips.map((s, idx) => {
              const amt = getSlipEffectiveAmount(s);
              const sDate = (s.date || s.ocrDate || defaultToday).trim() || defaultToday;
              const sTime = (s.time || s.ocrTime || defaultNow).trim() || defaultNow;
              const sCat = s.category || s.ocrCategory || "other";
              const sDetail = (s.detail || s.ocrDetail || "").trim() || getWithdrawCategoryLabel(sCat).replace(/^[^\s]+\s+/, "");
              const singleSlip = s.url
                ? [{ url: s.url, date: sDate, slipTime: sTime, amount: amt, imageHash: s.imageHash || "", detail: sDetail, category: sCat }]
                : [];
              return {
                id: `adv_${baseTs}_${idx}`,
                payerId: memberId,
                title: sDetail,
                summaryText: sDetail,
                amount: amt,
                slipTotal: amt,
                personalAmount: 0,
                personalNote: "",
                items: [{ name: sDetail, category: sCat, amount: amt }],
                date: sDate,
                slipTime: sTime,
                category: sCat,
                slips: singleSlip,
                slipUrl: singleSlip[0]?.url || "",
                url: singleSlip[0]?.url || "",
                splitWith: MEMBERS.map((m) => m.id)
              };
            });

            const advances = [...cleanList(state.monthData?.advances), ...advancesBatch];
            const nextHashes = [...existingHashes, ...newHashes];
            await updateMonthField(state.monthKey, { advances, slipHashes: nextHashes });
            if (state.monthData) {
              state.monthData.advances = advances;
              state.monthData.slipHashes = nextHashes;
            }

            const totalBatchAmt = Math.round(advancesBatch.reduce((sum, x) => sum + x.amount, 0) * 100) / 100;
            const stats = { ...(state.globalData?.stats || {}) };
            const uStat = getMemberStats(memberId);
            uStat.advanceCount = (uStat.advanceCount || 0) + advancesBatch.length;
            uStat.totalSlips = (uStat.totalSlips || 0) + attachedSlips.filter((s) => s.url).length;
            stats[memberId] = uStat;
            updateGlobalField({ stats }).catch(() => {});

            return { message: `บันทึกสำรองจ่าย ${advancesBatch.length} รายการ (รวม ${formatBaht(totalBatchAmt)}) เรียบร้อยแล้ว` };
          }

          const withdrawalsBatch = attachedSlips.map((s, idx) => {
            const amt = getSlipEffectiveAmount(s);
            const sDate = (s.date || s.ocrDate || defaultToday).trim() || defaultToday;
            const sTime = (s.time || s.ocrTime || defaultNow).trim() || defaultNow;
            const sCat = s.category || s.ocrCategory || "other";
            const sDetail = (s.detail || s.ocrDetail || "").trim() || getWithdrawCategoryLabel(sCat).replace(/^[^\s]+\s+/, "");
            const singleSlip = s.url
              ? [{ url: s.url, date: sDate, slipTime: sTime, amount: amt, imageHash: s.imageHash || "", detail: sDetail, category: sCat }]
              : [];
            return {
              id: `fw_${baseTs}_${idx}`,
              memberId,
              date: sDate,
              slipTime: sTime,
              slipTotal: amt,
              personalAmount: 0,
              personalNote: "",
              amount: amt,
              items: [{ name: sDetail, category: sCat, amount: amt }],
              summaryText: sDetail,
              slips: singleSlip,
              slipUrl: singleSlip[0]?.url || "",
              url: singleSlip[0]?.url || ""
            };
          });

          const saved = await appendFundWithdrawals(state.monthKey, withdrawalsBatch, newHashes);
          if (state.monthData) {
            state.monthData.fundWithdrawals = saved.fundWithdrawals;
          }

          const totalBatchAmt = Math.round(withdrawalsBatch.reduce((sum, x) => sum + x.amount, 0) * 100) / 100;
          const stats = { ...(state.globalData?.stats || {}) };
          const uStat = getMemberStats(memberId);
          uStat.totalSlips = (uStat.totalSlips || 0) + attachedSlips.filter((s) => s.url).length;
          stats[memberId] = uStat;
          updateGlobalField({ stats }).catch(() => {});

          return { message: `เบิกกองกลาง ${withdrawalsBatch.length} รายการ (รวม ${formatBaht(totalBatchAmt)}) เรียบร้อยแล้ว` };
        }

        const { slipTotal, personalAmt, netAmount } = calcNet();
        const dateStr = dateInputEl.value.trim() || defaultToday;
        const timeStr = timeInputEl.value.trim() || defaultNow;
        const personalNote = body.querySelector("#fwPersonalNote").value.trim();
        const validItems = draftItems.map((it) => ({ name: it.name.trim() || WITHDRAW_CATEGORIES.find((c) => c.id === it.category)?.label || "ของใช้บ้าน", category: it.category, amount: parseFloat(it.amount) || 0 })).filter((it) => it.name);

        const slipsPayload = attachedSlips
          .filter((s) => s.url)
          .map((s) => ({
            url: s.url,
            date: s.date || s.ocrDate || dateStr,
            slipTime: s.time || s.ocrTime || timeStr,
            amount: getSlipEffectiveAmount(s),
            imageHash: s.imageHash || "",
            detail: (s.detail || s.ocrDetail || "").trim(),
            category: s.category || s.ocrCategory || "other"
          }));

        if (isAdvance) {
          const summaryText = validItems.map((x) => x.name).join(", ") || "สำรองจ่ายทั่วไป";
          const newAdv = {
            id: `adv_${Date.now()}`,
            payerId: memberId,
            title: summaryText,
            summaryText,
            amount: netAmount,
            slipTotal,
            personalAmount: personalAmt,
            personalNote,
            items: validItems,
            date: dateStr,
            slipTime: slipsPayload[0]?.slipTime || timeStr,
            category: validItems[0]?.category || slipsPayload[0]?.category || "other",
            slips: slipsPayload,
            slipUrl: slipsPayload[0]?.url || "",
            url: slipsPayload[0]?.url || "",
            splitWith: MEMBERS.map((m) => m.id)
          };
          const advances = [...cleanList(state.monthData?.advances), newAdv];
          const nextHashes = [...existingHashes, ...newHashes];
          await updateMonthField(state.monthKey, { advances, slipHashes: nextHashes });
          if (state.monthData) {
            state.monthData.advances = advances;
            state.monthData.slipHashes = nextHashes;
          }

          const stats = { ...(state.globalData?.stats || {}) };
          const uStat = getMemberStats(memberId);
          uStat.advanceCount = (uStat.advanceCount || 0) + 1;
          if (slipsPayload.length > 0) uStat.totalSlips = (uStat.totalSlips || 0) + slipsPayload.length;
          stats[memberId] = uStat;
          updateGlobalField({ stats }).catch(() => {});

          return {
            message: `บันทึกสำรองจ่าย ${formatBaht(netAmount)}${slipsPayload.length > 0 ? ` (${slipsPayload.length} สลิป)` : ""} เรียบร้อยแล้ว`
          };
        }

        const saved = await appendFundWithdrawal(
          state.monthKey,
          {
            id: `fw_${Date.now()}`,
            memberId,
            date: dateStr,
            slipTime: slipsPayload[0]?.slipTime || timeStr,
            slipTotal,
            personalAmount: personalAmt,
            personalNote,
            amount: netAmount,
            items: validItems,
            summaryText: validItems.map((x) => x.name).join(", "),
            slips: slipsPayload,
            slipUrl: slipsPayload[0]?.url || "",
            url: slipsPayload[0]?.url || ""
          },
          newHashes
        );

        if (state.monthData) {
          state.monthData.fundWithdrawals = saved.fundWithdrawals;
        }

        const stats = { ...(state.globalData?.stats || {}) };
        const uStat = getMemberStats(memberId);
        if (slipsPayload.length > 0) uStat.totalSlips = (uStat.totalSlips || 0) + slipsPayload.length;
        stats[memberId] = uStat;
        updateGlobalField({ stats }).catch(() => {});

        return {
          message: `เบิกกองกลาง ${formatBaht(netAmount)}${slipsPayload.length > 0 ? ` (${slipsPayload.length} สลิป)` : ""} เรียบร้อยแล้ว`
        };
      });

      if (outcome === false) {
        isSaving = false;
        calcNet();
        return;
      }

      playMicroSound("success");
      spawnCelebration("confetti", 28);
      closeSheet();
      renderAllViews();
      showIsland(outcome.message, isAdvance ? "🧾" : "💸");
    } catch (err) {
      console.error(isAdvance ? "save advance failed:" : "save fund withdrawal failed:", err);
      isSaving = false;
      calcNet();
      showIsland("บันทึกไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่", "⚠️");
    }
  });
  renderItemRows();
}

function openWithdrawalSlipsSheet(withdrawalId) {
  playMicroSound("tap");
  const w = cleanList(state.monthData?.fundWithdrawals).find((x) => x.id === withdrawalId);
  if (!w) return showIsland("ไม่พบรายการเบิกเงินนี้", "⚠️");
  const member = getMemberById(w.memberId);
  const slips = getWithdrawalSlips(w);
  const groupedSaved = groupSlipsByCategory(slips);
  const extraUploads = [];
  let isSaving = false;

  openSheet(
    `💸 สลิปเบิกกองกลาง • ${member.name}`,
    `<div class="space-y-3">
      <div class="apple-sub rounded-2xl p-3 space-y-1 text-xs">
        <div class="flex items-center justify-between gap-2">
          <span class="t-muted">รายการสินค้า</span>
          <span class="font-bold t-main text-right">${escapeHtml(w.summaryText || "เบิกกองกลาง")}</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="t-muted">ยอดเบิกกองกลาง</span>
          <span class="font-black t-danger">-${formatBaht(w.amount)}</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="t-muted">ผู้เบิก / วันเวลา</span>
          <span class="t-main font-semibold">${member.emoji} ${member.name} • ${[w.date, w.slipTime].filter(Boolean).join(" ") || "-"}</span>
        </div>
      </div>

      ${groupedSaved.length > 0 ? `
        <div class="flex flex-wrap gap-1.5">
          ${groupedSaved.map((g) => `
            <span class="apple-sub px-2.5 py-1 rounded-xl text-[10px] font-bold t-accent">
              ${g.label} • ${g.count} ใบ${g.totalAmount > 0 ? ` (${formatBaht(g.totalAmount)})` : ""}
            </span>`).join("")}
        </div>` : ""}

      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-extrabold t-accent">🧾 สลิปใบเสร็จที่แนบ (${slips.length} ใบ)</span>
        </div>
        ${slips.length === 0
          ? `<div class="apple-sub rounded-2xl p-3 text-center text-xs t-muted">ยังไม่มีสลิปใบเสร็จที่แนบในรายการนี้</div>`
          : slips.map((s, idx) => `
              <div class="apple-sub rounded-2xl p-2.5 space-y-2">
                <div class="flex items-center justify-between text-[11px] gap-2">
                  <span class="font-bold t-main">ใบเสร็จ #${idx + 1} • ${getWithdrawCategoryLabel(s.category)}</span>
                  <span class="t-muted">${[s.date, s.slipTime].filter(Boolean).join(" ") || "-"}</span>
                </div>
                ${(s.detail || Number(s.amount) > 0) ? `
                  <div class="flex flex-wrap gap-1 text-[10px]">
                    ${Number(s.amount) > 0 ? `<span class="px-1.5 py-0.5 rounded-md font-bold" style="background: rgba(52, 211, 153, 0.16); color: var(--success);">💰 ${formatBaht(s.amount)}</span>` : ""}
                    ${s.detail ? `<span class="px-1.5 py-0.5 rounded-md t-main" style="background: var(--card-sub);">📝 ${escapeHtml(s.detail)}</span>` : ""}
                  </div>` : ""}
                <img src="${s.url}" alt="สลิปเบิกเงินที่ ${idx + 1}" class="max-h-56 rounded-xl mx-auto object-contain" />
                <div class="flex gap-2">
                  <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="apple-sub flex-1 text-center py-1.5 rounded-xl text-[11px] font-bold t-accent">🔗 เปิดรูปเต็ม</a>
                  <button type="button" data-ws-del-slip-idx="${idx}" class="apple-sub px-3 py-1.5 rounded-xl text-[11px] font-bold t-danger border active:scale-95 transition" style="border-color: rgba(239, 68, 68, 0.35);">🗑️ ลบสลิปนี้</button>
                </div>
              </div>`).join("")}
      </div>

      <div class="apple-sub rounded-2xl p-3 space-y-2.5 border" style="border-color: var(--accent);">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold t-main">📎 แนบสลิป / ใบเสร็จเพิ่ม</span>
          <span id="wsNewCount" class="text-[10px] font-bold t-accent">0 ใบ</span>
        </div>
        <input id="wsFileInput" type="file" accept="image/*" multiple class="hidden" />
        <button id="wsPickBtn" type="button" class="w-full apple-sub py-2 px-3 rounded-xl text-xs font-bold t-accent border border-dashed active:scale-95 transition" style="border-color: var(--accent);">+ เลือกรูปสลิปเพิ่ม (เลือกได้หลายใบ)</button>
        <div id="wsPreviewList" class="space-y-1.5"></div>
        <button id="wsSaveBtn" type="button" class="btn-accent w-full py-2.5 rounded-xl text-xs font-bold">💾 บันทึกสลิปเพิ่ม</button>
      </div>

      <button id="wsDeleteTxBtn" type="button" class="w-full apple-sub py-2.5 rounded-2xl text-xs font-bold t-danger border active:scale-95 transition" style="border-color: rgba(239, 68, 68, 0.35);">🗑️ ลบรายการเบิกเงินนี้ทั้งรายการ (-${formatBaht(w.amount)})</button>
    </div>`,
    `เบิกเมื่อ ${[w.date, w.slipTime].filter(Boolean).join(" ") || "-"} • ${slips.length} สลิป`
  );

  const body = document.getElementById("sheetBody");
  const fileInput = body.querySelector("#wsFileInput");
  const pickBtn = body.querySelector("#wsPickBtn");
  const previewList = body.querySelector("#wsPreviewList");
  const countEl = body.querySelector("#wsNewCount");
  const saveBtn = body.querySelector("#wsSaveBtn");

  const renderExtras = () => {
    countEl.textContent = `${extraUploads.length} ใบ`;
    previewList.innerHTML = extraUploads.map((s, idx) => `
      <div class="apple-sub rounded-xl p-2 space-y-1.5">
        <div class="flex items-start gap-2">
          ${s.dataUrl ? `<img src="${s.dataUrl}" alt="สลิปเพิ่ม ${idx + 1}" class="w-10 h-10 rounded-lg object-cover flex-shrink-0" />` : `<div class="w-10 h-10 rounded-lg apple-sub flex items-center justify-center">🖼️</div>`}
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-1">
              <span class="text-[11px] font-bold t-main">สลิปใหม่ #${idx + 1}</span>
              <span class="text-[10px] ${s.uploadDone ? "t-success" : "t-accent"}">${s.uploadDone ? "✅ พร้อม" : "⏳ อัปโหลด"}</span>
            </div>
            ${formatSlipOcrBadgesHtml(s, { showCategory: false })}
          </div>
          <button type="button" data-ws-rm="${s.id}" class="apple-sub w-7 h-7 rounded-lg text-xs font-bold t-danger">✕</button>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <select data-ws-cat="${s.id}" class="apple-sub rounded-lg px-2 py-1 text-[10px] font-bold t-main outline-none" style="background: var(--card-solid);">
            ${WITHDRAW_CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === (s.category || "other") ? "selected" : ""}>${c.label}</option>`).join("")}
          </select>
          <input data-ws-detail="${s.id}" type="text" value="${escapeHtml(s.detail || "")}" placeholder="รายละเอียด..." class="apple-sub rounded-lg px-2 py-1 text-[10px] t-main outline-none" />
        </div>
      </div>`).join("");
    previewList.querySelectorAll("[data-ws-rm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playMicroSound("tap");
        const i = extraUploads.findIndex((x) => x.id === btn.getAttribute("data-ws-rm"));
        if (i !== -1) extraUploads.splice(i, 1);
        renderExtras();
      });
    });
    previewList.querySelectorAll("[data-ws-cat]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const target = extraUploads.find((x) => x.id === sel.getAttribute("data-ws-cat"));
        if (target) { target.category = sel.value; target.userPickedCategory = true; }
      });
    });
    previewList.querySelectorAll("[data-ws-detail]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const target = extraUploads.find((x) => x.id === inp.getAttribute("data-ws-detail"));
        if (target) { target.detail = inp.value; target.userEditedDetail = true; }
      });
    });
  };

  body.querySelectorAll("[data-ws-del-slip-idx]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.getAttribute("data-ws-del-slip-idx"));
      const target = slips[idx];
      if (!target) return;
      await deleteSlipFromTransaction("withdrawal", w.id, target.url, {
        slipLabel: `สลิปที่ ${idx + 1} จาก ${slips.length} ใบ`,
        rowEl: btn.parentElement?.closest(".apple-sub"),
        onDeleted: () => openWithdrawalSlipsSheet(w.id)
      });
    });
  });

  body.querySelector("#wsDeleteTxBtn")?.addEventListener("click", async () => {
    await deleteTransaction("withdrawal", w.id, { onDeleted: () => closeSheet() });
  });

  pickBtn.addEventListener("click", () => {
    playMicroSound("tap");
    fileInput.value = "";
    fileInput.click();
  });

  fileInput.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    files.forEach((file) => {
      extraUploads.push(startSlipFileUpload(file, { onUpdate: renderExtras, runOcr: true }));
    });
    renderExtras();
  });

  prepareSendMorphButton(saveBtn);
  saveBtn.addEventListener("click", async () => {
    if (isSaving) return;
    if (extraUploads.length === 0) {
      playMicroSound("alert");
      saveBtn.classList.remove("is-error");
      void saveBtn.offsetWidth;
      saveBtn.classList.add("is-error");
      setTimeout(() => saveBtn.classList.remove("is-error"), 420);
      return showIsland("กรุณาเลือกรูปสลิปอย่างน้อย 1 ใบก่อนบันทึก", "⚠️");
    }
    isSaving = true;
    try {
      const slipCount = await runSendMorph(saveBtn, async () => {
        await Promise.all(extraUploads.map((s) => s.readyPromise));
        const existingHashes = state.monthData?.slipHashes || [];
        const newHashes = [];
        for (const s of extraUploads) {
          if (!s.imageHash) continue;
          const fp = buildSlipFingerprint({ imageHash: s.imageHash });
          if (isDuplicateSlip(existingHashes, fp) || newHashes.includes(fp)) {
            playMicroSound("alert");
            showIsland("🚨 ตรวจพบรูปสลิปซ้ำกับที่เคยแนบในเดือนนี้!", "🚫");
            return false;
          }
          newHashes.push(fp);
        }
        const todayStr = getThaiTodayStr();
        const nowTime = getCurrentTimeStr();
        const slipsPayload = extraUploads
          .filter((s) => s.url)
          .map((s) => ({
            url: s.url,
            date: s.ocrDate || todayStr,
            slipTime: s.ocrTime || nowTime,
            amount: Number(s.ocrAmount) || 0,
            imageHash: s.imageHash || "",
            detail: (s.detail || s.ocrDetail || "").trim(),
            category: s.category || s.ocrCategory || "other"
          }));

        const saved = await addSlipsToFundWithdrawal(state.monthKey, {
          withdrawalId: w.id,
          extraSlips: slipsPayload,
          date: todayStr,
          newSlipHashes: newHashes
        });
        if (state.monthData) {
          state.monthData.fundWithdrawals = saved.fundWithdrawals;
        }
        return slipsPayload.length;
      });
      if (slipCount === false) {
        isSaving = false;
        return;
      }
      playMicroSound("success");
      renderAllViews();
      showIsland(`แนบสลิปเบิกเงินเพิ่ม ${slipCount} ใบแล้ว`, "📎");
      openWithdrawalSlipsSheet(w.id);
    } catch (err) {
      console.error("addSlipsToFundWithdrawal failed:", err);
      isSaving = false;
      showIsland("บันทึกสลิปไม่สำเร็จ กรุณาลองใหม่", "⚠️");
    }
  });
}

function openInternetRolloverSheet() {
  playMicroSound("tap");
  const curNet = Number(state.monthData?.bills?.internet) || 0;
  const r = state.monthData?.internetRollover || { enabled: false, prevAmount: 666.96, currentAmount: curNet || 642, prevLabel: "พ.ย.", dueDay: 28 };
  openSheet(
    "🌐 ตั้งค่าทบยอดเน็ต AIS Fibre (สูงสุด 2 เดือน)",
    `<div class="space-y-3">
      <label class="apple-sub rounded-2xl p-3 flex items-center gap-2.5 cursor-pointer"><input id="irEnabledCb" type="checkbox" class="w-4 h-4 accent-sky-400" ${r.enabled ? "checked" : ""} /><div><div class="text-xs font-bold t-main">เปิดโหมดทบยอดเน็ต 2 เดือน</div><div class="text-[10px] t-muted">รวมยอดค้างเดือนก่อนเข้ากับยอดเดือนนี้เพื่อหาร 4 คน</div></div></label>
      <div class="grid grid-cols-2 gap-2"><div><label class="text-[11px] t-muted">ชื่อเดือนก่อน</label><input id="irPrevLabel" type="text" value="${r.prevLabel || "พ.ย."}" class="w-full apple-sub rounded-xl px-3 py-2 text-xs t-main outline-none mt-1" /></div><div><label class="text-[11px] t-muted">ครบกำหนดวันที่</label><input id="irDueDay" type="number" value="${r.dueDay || 28}" class="w-full apple-sub rounded-xl px-3 py-2 text-xs t-main outline-none mt-1" /></div></div>
      <div><label class="text-[11px] t-muted">ยอดค้างเดือนก่อน (บาท)</label><input id="irPrevAmt" type="number" step="0.01" value="${r.prevAmount || 0}" class="w-full apple-sub rounded-xl px-3 py-2 text-sm font-bold t-warning outline-none mt-1" /></div>
      <div><label class="text-[11px] t-muted">ยอดเน็ตเดือนปัจจุบัน (บาท)</label><input id="irCurAmt" type="number" step="0.01" value="${r.currentAmount || 0}" class="w-full apple-sub rounded-xl px-3 py-2 text-sm font-bold t-accent outline-none mt-1" /></div>
      <div class="apple-sub rounded-2xl p-3 flex items-center justify-between"><div><div class="text-xs font-bold t-main">ยอดเน็ตที่จะนำไปหารบิลบ้าน</div><div id="irPerPersonPreview" class="text-[10px] t-muted">หาร 4 คน</div></div><div id="irTotalPreview" class="text-xl font-black t-accent">0 ฿</div></div>
      <button id="irSaveBtn" type="button" class="btn-accent w-full py-3 rounded-2xl text-sm font-bold">💾 บันทึกค่าเน็ต &amp; อัปเดตบิลบ้าน</button>
    </div>`
  );
  const body = document.getElementById("sheetBody");
  const cb = body.querySelector("#irEnabledCb");
  const prevEl = body.querySelector("#irPrevAmt");
  const curEl = body.querySelector("#irCurAmt");
  const updatePreview = () => {
    const prev = parseFloat(prevEl.value) || 0;
    const cur = parseFloat(curEl.value) || 0;
    const total = cb.checked ? Math.round((prev + cur) * 100) / 100 : cur;
    body.querySelector("#irTotalPreview").textContent = formatBaht(total);
    body.querySelector("#irPerPersonPreview").textContent = `หาร ${MEMBERS.length} คน = คนละ ${formatBaht(total / MEMBERS.length)}`;
    return { prev, cur, total };
  };
  [cb, prevEl, curEl].forEach((el) => el.addEventListener("input", updatePreview));
  cb.addEventListener("change", updatePreview);
  updatePreview();
  body.querySelector("#irSaveBtn").addEventListener("click", async () => {
    const { prev, cur, total } = updatePreview();
    const internetRollover = { enabled: cb.checked, prevAmount: prev, currentAmount: cur, prevLabel: body.querySelector("#irPrevLabel").value.trim() || "เดือนก่อน", dueDay: Number(body.querySelector("#irDueDay").value) || 28 };
    const nextBills = { ...(state.monthData?.bills || {}), internet: total };
    playMicroSound("success"); closeSheet();
    showIsland(cb.checked ? `เปิดทบยอดเน็ต 2 เดือนรวม ${formatBaht(total)} แล้ว` : `อัปเดตค่าเน็ตเป็น ${formatBaht(total)} แล้ว`, "🌐");
    await updateMonthField(state.monthKey, { bills: nextBills, internetRollover });
  });
}

function openHousePaySheet(memberId) {
  playMicroSound("tap");
  const member = getMemberById(memberId);
  const isOwner = member.id === state.currentUserId;
  const summary = calculateBillsSummary(state.monthData);
  const status = summary.memberStatus.find((x) => x.member.id === member.id);
  const elDetail = status?.electricDetail || null;
  const categories = BILL_CATEGORIES.map((c) => {
    const shareAmt = status?.categoryShares?.[c.key] ?? summary.perCategory[c.key].perPerson;
    const extraLabel = c.key === "electric" && summary.electric.enabled && elDetail
      ? ` (${formatWeight(elDetail.weight)}: ฐาน ${formatBaht(elDetail.baseAmount)} + ${formatBaht(elDetail.variableAmount)})`
      : "";
    return {
      ...c,
      displayLabel: `${c.label}${extraLabel}`,
      color: BILL_COLORS[c.key],
      perPerson: shareAmt,
      paid: Boolean(status?.categories?.[c.key])
    };
  });
  const allMemberBillSlips = cleanList(state.monthData?.billTransactions?.length ? state.monthData.billTransactions : state.monthData?.billSlips);
  const existingSlips = allMemberBillSlips.filter((t) => t.memberId === member.id);

  const getBillTxSlips = (tx) => {
    if (Array.isArray(tx?.slips) && tx.slips.length > 0) return tx.slips.filter((s) => s?.url);
    const u = tx?.slipUrl || tx?.url || "";
    return u ? [{ url: u, date: tx?.date || "", slipTime: tx?.slipTime || "", amount: Number(tx?.amount) || 0 }] : [];
  };

  const existingSlipsHtml = existingSlips.length > 0
    ? `<div class="pt-2 space-y-1.5 border-t" style="border-color: var(--card-border);">
        <div class="text-[11px] font-bold t-muted">🖼️ สลิปที่แนบแล้วของ ${member.name}:</div>
        ${existingSlips.map((s, idx) => {
          const txSlips = getBillTxSlips(s);
          return `<div class="apple-sub rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <div class="font-bold t-main truncate">${s.label}</div>
              <div class="text-[10px] t-muted">${s.date || "-"}${s.slipTime ? ` ${s.slipTime}` : ""} • ${formatBaht(s.amount)}${txSlips.length > 1 ? ` • ${txSlips.length} สลิป` : ""}</div>
            </div>
            ${txSlips.length > 0 ? `<button type="button" data-hp-view-tx="${idx}" class="apple-sub px-2.5 py-1 rounded-lg text-[10px] font-bold t-accent flex-shrink-0">${txSlips.length > 1 ? `ดู ${txSlips.length} สลิป` : "ดูสลิป"}</button>` : ""}
          </div>`;
        }).join("")}
      </div>`
    : "";

  const bindExistingSlipButtons = (bodyEl) => {
    bodyEl.querySelectorAll("[data-hp-view-tx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tx = existingSlips[Number(btn.getAttribute("data-hp-view-tx"))];
        if (!tx) return;
        const txSlips = getBillTxSlips(tx);
        if (txSlips.length > 1) {
          openMultiSlipViewer(txSlips, `${member.name} • ${tx.label}`);
        } else if (txSlips[0]?.url) {
          openSlipViewer(txSlips[0].url, `${member.name} • ${tx.label}`, `${tx.date || "-"} • ${formatBaht(tx.amount)}`);
        }
      });
    });
  };

  if (!isOwner) {
    const unpaidSum = Math.round(categories.filter((c) => !c.paid).reduce((s, c) => s + c.perPerson, 0) * 100) / 100;
    openSheet(
      `📋 สถานะบิลค่าบ้าน • ${member.name}`,
      `<div class="apple-sub rounded-2xl px-3 py-2.5 text-[11px] font-bold t-muted">
        🔒 โหมดดูสถานะเท่านั้น • เปลี่ยนแอคเคาท์เป็น ${member.name} หากต้องการจ่ายบิลนี้
      </div>
      <div class="apple-sub rounded-2xl p-3.5 space-y-2 text-xs">
        <div class="text-[11px] font-bold t-accent">📋 รายการบิลเดือน ${formatMonthLabel(state.monthKey)}</div>
        ${categories.map((c) => `
          <div class="flex items-center justify-between gap-2 py-1">
            <span class="flex items-center gap-1.5 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background:${c.color};"></span>
              <span class="t-main truncate ${c.paid ? "line-through opacity-70" : "font-semibold"}">${c.displayLabel}</span>
            </span>
            <span class="flex items-center gap-1.5 flex-shrink-0">
              <span class="font-bold t-main">${formatBaht(c.perPerson)}</span>
              <span class="text-[10px] font-bold ${c.paid ? "t-success" : "t-warning"}">${c.paid ? "✅" : "⏳"}</span>
            </span>
          </div>`).join("")}
        <div class="border-t pt-2 flex items-center justify-between font-extrabold" style="border-color: var(--card-border);">
          <span class="t-muted">${unpaidSum > 0 ? "ยอดค้างชำระ:" : "สถานะ:"}</span>
          <span class="${unpaidSum > 0 ? "t-warning" : "t-success"}">${unpaidSum > 0 ? formatBaht(unpaidSum) : "✅ จ่ายครบทุกหมวดแล้ว"}</span>
        </div>
      </div>
      ${existingSlipsHtml}`,
      `สมาชิก: ${member.emoji} ${member.name}`
    );
    bindExistingSlipButtons(document.getElementById("sheetBody"));
    return;
  }

  let payMode = "all";
  let isSaving = false;

  openSheet(
    "🧾 แนบสลิปจ่ายค่าบ้าน",
    `<div class="seg-2"><div id="hpModePill" class="seg-2-pill"></div><button id="hpBtnAll" type="button" class="seg-btn" style="color: var(--accent-text);">💰 จ่ายรวมก้อนเดียว</button><button id="hpBtnSplit" type="button" class="seg-btn t-muted">🧾 จ่ายแยกตามหมวด</button></div>
    <div id="hpLumpBox" class="apple-sub rounded-2xl p-3.5 space-y-2"><div class="text-[11px] font-bold t-accent">📋 รายละเอียดที่มาของยอดที่ต้องโอน:</div><div id="hpLumpList" class="space-y-1.5 text-xs"></div></div>
    <div id="hpSplitBox" class="hidden apple-sub rounded-2xl p-3.5 space-y-2"><div class="text-[11px] font-bold t-muted">ติ๊กเลือกรายการบิลที่จะจ่ายในสลิปนี้:</div><div class="space-y-1.5">${categories.map((c) => `<label class="flex items-center justify-between gap-2 p-2.5 rounded-xl border ${c.paid ? "opacity-55" : "cursor-pointer"}" style="background: var(--card-bg); border-color: var(--card-border);"><div class="flex items-center gap-2 min-w-0"><input type="checkbox" value="${c.key}" data-amt="${c.perPerson}" class="hp-cat-cb w-4 h-4 accent-sky-400 flex-shrink-0" ${c.paid ? "disabled" : "checked"}><span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background:${c.color};"></span><span class="text-xs font-semibold t-main truncate ${c.paid ? "line-through" : ""}">${c.displayLabel}</span>${c.paid ? '<span class="text-[9px] t-success font-bold flex-shrink-0">จ่ายแล้ว</span>' : ""}</div><span class="text-xs font-extrabold t-accent flex-shrink-0">${formatBaht(c.perPerson)}</span></label>`).join("")}</div></div>
    <div class="apple-sub rounded-2xl p-3.5 flex items-center justify-between"><div><div class="text-xs font-bold t-accent">ยอดที่ต้องโอนรอบนี้</div><div id="hpSummarySub" class="text-[10px] t-muted">รวมทุกรายการที่ค้าง</div></div><div id="hpTotalPreview" class="text-2xl font-black t-accent">0 ฿</div></div>
    <div id="hpQrBox" class="apple-sub rounded-2xl p-3.5 flex items-center gap-3.5"><div id="hpQrCanvas" class="bg-white p-2 rounded-xl flex-shrink-0 shadow-sm flex items-center justify-center [&_img]:w-24 [&_img]:h-24 [&_canvas]:w-24 [&_canvas]:h-24"></div><div class="min-w-0 flex-1 space-y-1"><div class="text-xs font-bold t-main">📱 PromptPay QR (ฝังยอดเป๊ะ)</div><div class="text-[11px] t-muted">พร้อมเพย์: <strong class="t-main tracking-wider">${maskPromptPayId()}</strong></div><div class="text-[10px] t-accent font-semibold pt-0.5">🔒 ปกปิดเลขเพื่อความปลอดภัย • สแกน QR เพื่อโอน</div></div></div>
    <div id="hpSlipSection" class="space-y-2.5">
      <div id="hpSlipUploaderBox"></div>
      <button id="hpConfirmBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">✅ ยืนยันแนบสลิป &amp; บันทึกจ่ายบิล</button>
    </div>
    ${existingSlipsHtml}`,
    `ผู้จ่าย: ${member.emoji} ${member.name}`
  );

  const body = document.getElementById("sheetBody");
  bindExistingSlipButtons(body);

  const uploader = createMultiSlipUploader(body.querySelector("#hpSlipUploaderBox"), {
    label: `📎 แนบสลิปโอนเงินของ ${member.name} (เพิ่มได้มากกว่า 1 ใบ)`,
    showOcrSuggest: true
  });

  const getSelection = () => {
    if (payMode === "all") {
      const unpaid = categories.filter((c) => !c.paid && c.perPerson > 0);
      return { ids: unpaid.map((c) => c.key), items: unpaid, sum: Math.round(unpaid.reduce((s, c) => s + c.perPerson, 0) * 100) / 100 };
    }
    const checkedKeys = Array.from(body.querySelectorAll(".hp-cat-cb:checked:not(:disabled)")).map((el) => el.value);
    const picked = categories.filter((c) => checkedKeys.includes(c.key));
    return { ids: picked.map((c) => c.key), items: picked, sum: Math.round(picked.reduce((s, c) => s + c.perPerson, 0) * 100) / 100 };
  };
  const refreshTotals = () => {
    const { items, sum } = getSelection();
    const lumpEl = body.querySelector("#hpLumpList");
    lumpEl.innerHTML = items.length === 0 ? `<div class="t-success font-bold text-center py-1">✅ จ่ายครบทุกหมวดในเดือนนี้แล้ว</div>` : items.map((c) => `<div class="flex items-center justify-between gap-2"><span class="flex items-center gap-1.5 t-main min-w-0"><span class="w-2 h-2 rounded-full flex-shrink-0" style="background:${c.color};"></span><span class="truncate">${c.displayLabel}</span></span><span class="font-bold t-main flex-shrink-0">${formatBaht(c.perPerson)}</span></div>`).join("") + `<div class="border-t pt-1.5 mt-1.5 flex items-center justify-between font-extrabold" style="border-color: var(--card-border);"><span class="t-accent">รวมทั้งหมด (${items.length} รายการ)</span><span class="t-accent">${formatBaht(sum)}</span></div>`;
    body.querySelector("#hpSummarySub").textContent = items.length ? `รวม ${items.length} รายการที่เลือก` : "ไม่มียอดค้างชำระ";
    body.querySelector("#hpTotalPreview").textContent = formatBaht(sum);
    const hasPay = sum > 0;
    body.querySelector("#hpQrBox").classList.toggle("hidden", !hasPay);
    body.querySelector("#hpSlipSection").classList.toggle("hidden", !hasPay);
    if (hasPay) renderPromptPayQr(body.querySelector("#hpQrCanvas"), sum, getHousePromptPayId());
  };
  const hpModePill = body.querySelector("#hpModePill");
  const hpBtnAll = body.querySelector("#hpBtnAll");
  const hpBtnSplit = body.querySelector("#hpBtnSplit");
  const setMode = (m, instant = false) => {
    payMode = m;
    if (!instant) playMicroSound("tap");
    animateSplitPill(hpModePill, hpModePill?.parentElement, m === "all" ? hpBtnAll : hpBtnSplit, { instant });
    hpBtnAll.style.color = m === "all" ? "var(--accent-text)" : "var(--text-sub)";
    hpBtnSplit.style.color = m === "split" ? "var(--accent-text)" : "var(--text-sub)";
    body.querySelector("#hpLumpBox").classList.toggle("hidden", m !== "all");
    body.querySelector("#hpSplitBox").classList.toggle("hidden", m !== "split");
    refreshTotals();
  };
  hpBtnAll.addEventListener("click", () => setMode("all"));
  hpBtnSplit.addEventListener("click", () => setMode("split"));
  if (hpModePill?.parentElement) {
    initDraggableTabBar(hpModePill.parentElement, hpModePill, ".seg-btn", (btn) => {
      const next = btn.id === "hpBtnSplit" ? "split" : "all";
      if (next !== payMode) setMode(next);
    });
  }
  body.querySelectorAll(".hp-cat-cb").forEach((cb) => cb.addEventListener("change", refreshTotals));
  body.querySelector("#hpCopyPpBtn")?.addEventListener("click", copyPromptPayId);

  const hpConfirmBtn = body.querySelector("#hpConfirmBtn");
  prepareSendMorphButton(hpConfirmBtn);
  hpConfirmBtn.addEventListener("click", async () => {
    if (isSaving) return;
    if (member.id !== state.currentUserId) {
      playMicroSound("alert");
      return showIsland(`ไม่สามารถจ่ายบิลแทน ${member.name} ได้ กรุณาสลับแอคเคาท์ก่อน`, "🔒");
    }
    const { ids, items, sum } = getSelection();
    if (ids.length === 0 || sum <= 0) {
      playMicroSound("alert");
      hpConfirmBtn.classList.remove("is-error");
      void hpConfirmBtn.offsetWidth;
      hpConfirmBtn.classList.add("is-error");
      setTimeout(() => hpConfirmBtn.classList.remove("is-error"), 420);
      return showIsland("กรุณาเลือกรายการที่ต้องการจ่าย", "⚠️");
    }
    isSaving = true;
    try {
      const slipCount = await runSendMorph(hpConfirmBtn, async () => {
        const res = await uploader.prepareAndValidate();
        if (res.duplicate) return false;

        const memberBills = structuredClone(state.monthData?.memberBills || {});
        if (!memberBills[member.id]) memberBills[member.id] = { rent: false, water: false, electric: false, internet: false };
        ids.forEach((k) => { memberBills[member.id][k] = true; });
        const labelStr = payMode === "all" ? "จ่ายบิลรวมทุกหมวด" : items.map((c) => c.label).join(", ");
        const billTransactions = [
          ...allMemberBillSlips,
          {
            id: `btx_${Date.now()}`,
            memberId: member.id,
            amount: sum,
            date: res.primaryDate,
            slipTime: res.primaryTime,
            detail: res.primaryDetail,
            label: labelStr,
            slips: res.slipsPayload,
            slipUrl: res.primaryUrl,
            url: res.primaryUrl
          }
        ];
        const allFourPaid = BILL_CATEGORIES.every((c) => Boolean(memberBills[member.id][c.key]));
        const stats = { ...(state.globalData?.stats || {}) };
        const uStat = getMemberStats(member.id);
        uStat.fastPay = (uStat.fastPay || 0) + 1;
        if (res.slipsPayload.length > 0) uStat.totalSlips = (uStat.totalSlips || 0) + res.slipsPayload.length;
        if (allFourPaid) uStat.fullBill = Math.max(1, uStat.fullBill || 0);
        stats[member.id] = uStat;
        const nextHashes = [...res.existingHashes, ...res.newHashes];
        await Promise.all([
          updateMonthField(state.monthKey, { memberBills, billTransactions, billSlips: billTransactions, slipHashes: nextHashes }),
          updateGlobalField({ stats })
        ]);
        return res.slipsPayload.length;
      });
      if (slipCount === false) {
        isSaving = false;
        return;
      }
      playMicroSound("success"); spawnCelebration("confetti", 34); closeSheet();
      const slipNote = slipCount > 0 ? ` (${slipCount} สลิป)` : "";
      showIsland(`${member.name} จ่ายค่าบ้าน ${formatBaht(sum)}${slipNote} สำเร็จ!`, "🏠");
    } catch (err) {
      console.error("save house bill failed:", err);
      isSaving = false;
      showIsland("บันทึกจ่ายบิลไม่สำเร็จ กรุณาลองใหม่", "⚠️");
    }
  });
  setMode("all", true);
}

function openWeeklyFundPaySheet(memberId, weekNum, suggestedAmount) {
  const member = getMemberById(memberId);
  if (member.id !== state.currentUserId) {
    playMicroSound("alert");
    return showIsland(`ไม่สามารถโอนกองกลางแทน ${member.name} ได้ กรุณาสลับแอคเคาท์เป็นเจ้าตัวก่อน`, "🔒");
  }
  playMicroSound("tap");
  const defaultAmt = suggestedAmount || getWeekTarget(state.monthData, weekNum) || Number(state.monthData?.weeklyTargetPerPerson) || 150;
  const attachedSlips = [];
  let userEditedAmount = false;
  let isSaving = false;

  openSheet(
    `💎 โอนเข้ากองกลาง (สัปดาห์ที่ ${weekNum})`,
    `<div class="apple-sub rounded-2xl p-3.5 flex items-center justify-between gap-2">
      <div>
        <div class="text-xs font-bold t-accent">ยอดโอนเข้าบัญชี</div>
        <div class="text-[10px] t-muted">บันทึกสัปดาห์ที่ ${weekNum} • แนบได้หลายสลิป</div>
      </div>
      <input id="wfAmtInput" type="number" inputmode="decimal" step="0.01" min="0" class="apple-sub rounded-xl px-2.5 py-1.5 text-lg font-black t-accent w-28 text-right outline-none" value="${defaultAmt}" />
    </div>
    <div id="wfOcrSuggestBox" class="hidden apple-sub rounded-2xl px-3 py-2 flex items-center justify-between gap-2 border" style="border-color: var(--accent);">
      <span id="wfOcrSuggestText" class="text-[11px] font-bold t-accent"></span>
      <button id="wfUseOcrAmtBtn" type="button" class="btn-accent px-2.5 py-1 rounded-lg text-[10px] font-bold flex-shrink-0">ใช้ยอดนี้</button>
    </div>
    <div class="apple-sub rounded-2xl p-3.5 flex items-center gap-3.5">
      <div id="wfQrCanvas" class="bg-white p-2 rounded-xl flex-shrink-0 shadow-sm [&_img]:w-24 [&_img]:h-24 [&_canvas]:w-24 [&_canvas]:h-24"></div>
      <div class="min-w-0 flex-1 space-y-1">
        <div class="text-xs font-bold t-main">📱 PromptPay QR</div>
        <div class="text-[11px] t-muted">พร้อมเพย์: <strong class="t-main tracking-wider">${maskPromptPayId()}</strong></div>
        <div class="text-[10px] t-accent font-semibold pt-0.5">🔒 ปกปิดเลขเพื่อความปลอดภัย • สแกน QR เพื่อโอน</div>
      </div>
    </div>
    <div class="space-y-2">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[11px] font-bold t-muted">📎 แนบสลิปโอนเงิน (เพิ่มได้มากกว่า 1 ใบ)</span>
        <span id="wfSlipCountBadge" class="text-[10px] font-bold t-accent">0 สลิป</span>
      </div>
      <input id="wfSlipInput" type="file" accept="image/*" multiple class="hidden" />
      <button id="wfPickSlipBtn" type="button" class="w-full apple-sub py-2.5 px-3 rounded-xl text-xs font-bold t-accent border border-dashed active:scale-95 transition" style="border-color: var(--accent);">+ เลือกรูปสลิป / เพิ่มสลิปอีกใบ</button>
      <div id="wfSlipList" class="space-y-2"></div>
      <button id="wfConfirmBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">✅ ยืนยันโอนเข้ากองกลาง</button>
    </div>`,
    `ผู้โอน: ${member.emoji} ${member.name}`
  );

  const body = document.getElementById("sheetBody");
  const amtInput = body.querySelector("#wfAmtInput");
  const slipInput = body.querySelector("#wfSlipInput");
  const pickSlipBtn = body.querySelector("#wfPickSlipBtn");
  const slipListEl = body.querySelector("#wfSlipList");
  const countBadgeEl = body.querySelector("#wfSlipCountBadge");
  const ocrSuggestBox = body.querySelector("#wfOcrSuggestBox");
  const ocrSuggestText = body.querySelector("#wfOcrSuggestText");
  const useOcrAmtBtn = body.querySelector("#wfUseOcrAmtBtn");
  const confirmBtn = body.querySelector("#wfConfirmBtn");

  let latestOcrTotal = 0;

  const redrawQr = () => renderPromptPayQr(body.querySelector("#wfQrCanvas"), parseFloat(amtInput.value) || 0, getHousePromptPayId());
  setTimeout(redrawQr, 40);

  amtInput.addEventListener("focus", () => amtInput.select());
  amtInput.addEventListener("input", () => {
    userEditedAmount = true;
    redrawQr();
  });

  useOcrAmtBtn.addEventListener("click", () => {
    if (latestOcrTotal > 0) {
      playMicroSound("tap");
      amtInput.value = latestOcrTotal;
      redrawQr();
      showIsland(`ตั้งยอดเป็น ${formatBaht(latestOcrTotal)} ตามสลิปแล้ว`, "🔍");
    }
  });

  const renderAttachedSlips = () => {
    countBadgeEl.textContent = `${attachedSlips.length} สลิป`;
    pickSlipBtn.textContent = attachedSlips.length > 0 ? `+ เพิ่มสลิปอีกใบ (แนบแล้ว ${attachedSlips.length} ใบ)` : "+ เลือกรูปสลิป (เลือกได้หลายใบ)";

    const ocrAmounts = attachedSlips.map((s) => Number(s.ocrAmount) || 0).filter((v) => v > 0);
    if (ocrAmounts.length > 0) {
      latestOcrTotal = Math.round(ocrAmounts.reduce((a, b) => a + b, 0) * 100) / 100;
      ocrSuggestText.textContent = ocrAmounts.length > 1
        ? `🔍 รวมจาก ${ocrAmounts.length} สลิป: ${formatBaht(latestOcrTotal)}`
        : `🔍 อ่านยอดจากสลิปได้: ${formatBaht(latestOcrTotal)}`;
      ocrSuggestBox.classList.remove("hidden");
      if (!userEditedAmount && latestOcrTotal > 0) {
        amtInput.value = latestOcrTotal;
        redrawQr();
      }
    } else {
      ocrSuggestBox.classList.add("hidden");
    }

    slipListEl.innerHTML = attachedSlips.map((s, idx) => `
      <div class="apple-sub rounded-xl p-2 flex items-start gap-2.5">
        ${s.dataUrl
          ? `<img src="${s.dataUrl}" alt="สลิป ${idx + 1}" class="w-12 h-12 rounded-lg object-cover flex-shrink-0 border" style="border-color: var(--card-border);" />`
          : `<div class="w-12 h-12 rounded-lg apple-sub flex items-center justify-center text-base flex-shrink-0">🖼️</div>`}
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-1">
            <span class="text-xs font-bold t-main">สลิปที่ ${idx + 1}</span>
            <span class="text-[10px] font-semibold ${s.uploadDone ? "t-success" : "t-accent"} flex-shrink-0">${s.uploadDone ? "✅ พร้อม" : "⏳ อัปโหลด"}</span>
          </div>
          ${formatSlipOcrBadgesHtml(s)}
        </div>
        <button type="button" data-wf-remove-slip="${s.id}" class="apple-sub w-7 h-7 rounded-lg text-xs font-bold t-danger flex-shrink-0">✕</button>
      </div>`).join("");

    slipListEl.querySelectorAll("[data-wf-remove-slip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playMicroSound("tap");
        const sid = btn.getAttribute("data-wf-remove-slip");
        const i = attachedSlips.findIndex((x) => x.id === sid);
        if (i !== -1) attachedSlips.splice(i, 1);
        renderAttachedSlips();
      });
    });
  };

  pickSlipBtn.addEventListener("click", () => {
    playMicroSound("tap");
    slipInput.value = "";
    slipInput.click();
  });

  slipInput.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    files.forEach((file) => {
      const entry = startSlipFileUpload(file, { onUpdate: renderAttachedSlips, runOcr: true });
      attachedSlips.push(entry);
    });
    renderAttachedSlips();
  });

  body.querySelector("#wfCopyPpBtn")?.addEventListener("click", copyPromptPayId);

  prepareSendMorphButton(confirmBtn);
  confirmBtn.addEventListener("click", async () => {
    if (isSaving) return;
    const amount = Math.round((parseFloat(amtInput.value) || 0) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) {
      playMicroSound("alert");
      confirmBtn.classList.remove("is-error");
      void confirmBtn.offsetWidth;
      confirmBtn.classList.add("is-error");
      setTimeout(() => confirmBtn.classList.remove("is-error"), 420);
      return showIsland("กรุณากรอกยอดเงินให้ถูกต้อง", "⚠️");
    }

    isSaving = true;
    try {
      const slipCount = await runSendMorph(confirmBtn, async () => {
        // Wait for ALL attached slips to finish uploading before saving!
        await Promise.all(attachedSlips.map((s) => s.readyPromise));

        const existingHashes = state.monthData?.slipHashes || [];
        const newHashes = [];
        for (const s of attachedSlips) {
          if (!s.imageHash) continue;
          const fp = buildSlipFingerprint({ imageHash: s.imageHash });
          if (isDuplicateSlip(existingHashes, fp) || newHashes.includes(fp)) {
            playMicroSound("alert");
            triggerHaptic([35, 45, 35]);
            showIsland("🚨 ตรวจพบรูปสลิปซ้ำกับที่เคยแนบในเดือนนี้!", "🚫");
            return false;
          }
          newHashes.push(fp);
        }

        const todayStr = getThaiTodayStr();
        const nowTime = getCurrentTimeStr();
        const slipsPayload = attachedSlips
          .filter((s) => s.url)
          .map((s) => ({
            url: s.url,
            date: s.ocrDate || todayStr,
            slipTime: s.ocrTime || nowTime,
            amount: Number(s.ocrAmount) || 0,
            imageHash: s.imageHash || "",
            detail: (s.detail || s.ocrDetail || "").trim()
          }));

        const newDeposit = {
          id: `fd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          memberId: member.id,
          amount,
          date: slipsPayload[0]?.date || todayStr,
          slipTime: slipsPayload[0]?.slipTime || nowTime,
          weekNum,
          note: `สมทบกองกลาง สัปดาห์ ${weekNum}`,
          purpose: "general",
          slips: slipsPayload,
          slipUrl: slipsPayload[0]?.url || "",
          url: slipsPayload[0]?.url || ""
        };

        const saved = await appendFundDeposit(state.monthKey, newDeposit, newHashes);

        // Update local state immediately so balance & slips reflect right away
        if (state.monthData) {
          state.monthData.fundDeposits = saved.fundDeposits;
          renderAllViews();
        }

        const stats = { ...(state.globalData?.stats || {}) };
        const uStat = getMemberStats(member.id);
        uStat.fastPay = (uStat.fastPay || 0) + 1;
        if (slipsPayload.length > 0) uStat.totalSlips = (uStat.totalSlips || 0) + slipsPayload.length;
        stats[member.id] = uStat;
        updateGlobalField({ stats }).catch(() => {});

        return slipsPayload.length;
      });

      if (slipCount === false) {
        isSaving = false;
        return;
      }

      playMicroSound("success");
      spawnCelebration("confetti", 30);
      closeSheet();
      const slipNote = slipCount > 0 ? ` (${slipCount} สลิป)` : "";
      showIsland(`${member.name} โอนเข้ากองกลาง +${formatBaht(amount)}${slipNote} แล้ว!`, "💎");
    } catch (err) {
      console.error("appendFundDeposit failed:", err);
      isSaving = false;
      showIsland("บันทึกยอดเข้ากองกลางไม่สำเร็จ กรุณาลองใหม่", "⚠️");
    }
  });
}

function openMemberFundSlipsSheet(memberId, weekNum) {
  playMicroSound("tap");
  const member = getMemberById(memberId);
  const isOwner = member.id === state.currentUserId;
  const df = computeDepositDrivenFund(state.monthData);
  const st = df.getWeekStatus(member.id, weekNum);
  const weekSlips = st.weekSlips || [];
  const otherWeekSlips = (st.allSlips || []).filter((s) => s.weekNum !== weekNum);
  const memberDeposits = (df.byMember[member.id]?.deposits || []).slice().reverse();
  const extraUploads = [];
  let isSaving = false;

  openSheet(
    `🖼️ สลิปกองกลาง • ${member.name}`,
    `<div class="space-y-3">
      ${!isOwner ? `<div class="apple-sub rounded-2xl px-3 py-2 text-[11px] font-bold t-muted">🔒 โหมดดูสลิปเท่านั้น • สลับแอคเคาท์เป็น ${member.name} หากต้องการโอนหรือแก้ไขสลิป</div>` : ""}
      <!-- Current week slips -->
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-extrabold t-accent">📅 สลิปสัปดาห์ที่ ${weekNum} (${weekSlips.length} ใบ)</span>
          <span class="text-[11px] font-bold ${st.isPaid ? "t-success" : "t-warning"}">${st.isPaid ? "✅ โอนครบแล้ว" : `ค้าง ${formatBaht(st.remainingForWeek)}`}</span>
        </div>
        ${weekSlips.length === 0
          ? `<div class="apple-sub rounded-2xl p-3 text-center text-xs t-muted">
              ยังไม่มีสลิปที่แนบในสัปดาห์ที่ ${weekNum}
              ${st.isPaid ? `<div class="text-[10px] t-success mt-1">ยอดโอนสะสม ${formatBaht(st.deposited)} ครอบคลุมสัปดาห์นี้แล้ว</div>` : ""}
            </div>`
          : weekSlips.map((s, idx) => `
              <div class="apple-sub rounded-2xl p-2.5 space-y-2">
                <div class="flex items-center justify-between text-[11px]">
                  <span class="font-bold t-main">สลิปที่ ${idx + 1} (สัปดาห์ที่ ${weekNum})</span>
                  <span class="t-muted">${[s.date, s.slipTime].filter(Boolean).join(" ") || "-"}</span>
                </div>
                <img src="${s.url}" alt="สลิปสัปดาห์ที่ ${weekNum}" class="max-h-56 rounded-xl mx-auto object-contain" />
                <div class="flex gap-2">
                  <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="apple-sub flex-1 text-center py-1.5 rounded-xl text-[11px] font-bold t-accent">🔗 เปิดรูปเต็ม</a>
                  ${isOwner ? `<button type="button" data-mfs-del-week-slip="${idx}" class="apple-sub px-3 py-1.5 rounded-xl text-[11px] font-bold t-danger border active:scale-95 transition" style="border-color: rgba(239, 68, 68, 0.35);">🗑️ ลบสลิปนี้</button>` : ""}
                </div>
              </div>`).join("")}
      </div>

      ${isOwner ? `
      <!-- Add more slips section -->
      <div class="apple-sub rounded-2xl p-3 space-y-2.5 border" style="border-color: var(--accent);">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold t-main">📎 แนบสลิปเพิ่ม (สัปดาห์ที่ ${weekNum})</span>
          <span id="mfsNewCount" class="text-[10px] font-bold t-accent">0 ใบ</span>
        </div>
        <input id="mfsFileInput" type="file" accept="image/*" multiple class="hidden" />
        <button id="mfsPickBtn" type="button" class="w-full apple-sub py-2 px-3 rounded-xl text-xs font-bold t-accent border border-dashed active:scale-95 transition" style="border-color: var(--accent);">+ เลือกรูปสลิปเพิ่ม (เลือกได้หลายใบ)</button>
        <div id="mfsPreviewList" class="space-y-1.5"></div>
        <div class="flex items-center justify-between gap-2 pt-1">
          <label class="flex items-center gap-1.5 text-[11px] font-bold t-main cursor-pointer">
            <input id="mfsAddAmtCb" type="checkbox" class="w-4 h-4 accent-sky-400" ${!st.isPaid ? "checked" : ""} />
            <span>บวกยอดโอนเพิ่มด้วย</span>
          </label>
          <input id="mfsExtraAmt" type="number" inputmode="decimal" step="0.01" min="0" value="${!st.isPaid ? st.remainingForWeek : 0}" placeholder="บาท" class="${!st.isPaid ? "" : "hidden"} w-24 apple-sub rounded-xl px-2 py-1 text-xs font-black t-accent text-right outline-none" />
        </div>
        <button id="mfsSaveBtn" type="button" class="btn-accent w-full py-2.5 rounded-xl text-xs font-bold">💾 บันทึกสลิปเพิ่ม</button>
      </div>

      <!-- Quick open full pay sheet -->
      <button id="mfsOpenPaySheetBtn" type="button" class="apple-sub w-full py-2.5 rounded-2xl text-xs font-bold t-accent">💎 โอนเพิ่มเข้ากองกลาง (พร้อม PromptPay QR)</button>` : ""}

      <!-- Other weeks slips (clearly separated so Week 1 is never confused with current week) -->
      ${otherWeekSlips.length > 0 ? `
        <div class="pt-2 border-t space-y-2" style="border-color: var(--card-border);">
          <div class="text-[11px] font-bold t-muted">📂 สลิปสัปดาห์อื่นในเดือนนี้ (${otherWeekSlips.length} ใบ)</div>
          <div class="space-y-1.5">
            ${otherWeekSlips.map((s, idx) => `
              <div class="apple-sub rounded-xl p-2 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <img src="${s.url}" alt="สลิป" class="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                  <div class="min-w-0">
                    <div class="text-xs font-bold t-main truncate">${s.weekNum ? `สัปดาห์ที่ ${s.weekNum}` : (s.note || "โอนเข้ากองกลาง")}</div>
                    <div class="text-[10px] t-muted">${s.date || "-"}${s.amount > 0 ? ` • ${formatBaht(s.amount)}` : ""}</div>
                  </div>
                </div>
                <div class="flex items-center gap-1 flex-shrink-0">
                  <button type="button" data-mfs-view-other="${idx}" class="apple-sub px-2.5 py-1.5 rounded-lg text-[10px] font-bold t-accent">ดูสลิป</button>
                  ${isOwner ? `<button type="button" data-mfs-del-other-slip="${idx}" title="ลบสลิปนี้" class="apple-sub px-2.5 py-1.5 rounded-lg text-[10px] font-bold t-danger active:scale-90 transition">🗑️</button>` : ""}
                </div>
              </div>`).join("")}
          </div>
        </div>` : ""}

      <!-- Member's deposit transactions this month (allow deleting wrong transaction with warning) -->
      ${memberDeposits.length > 0 ? `
        <div class="pt-2 border-t space-y-2" style="border-color: var(--card-border);">
          <div class="text-[11px] font-bold t-muted">🧾 รายการโอนของ ${member.name} ในเดือนนี้ (${memberDeposits.length} รายการ)</div>
          <div class="space-y-1.5">
            ${memberDeposits.map((dep) => {
              const depWk = getDepositWeekNum(dep);
              const depSlipCount = getDepositSlips(dep).length;
              return `
                <div class="apple-sub rounded-xl p-2 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-bold t-main truncate">${depWk ? `สัปดาห์ที่ ${depWk}` : escapeHtml(dep.note || "โอนเข้ากองกลาง")} • <span class="t-success">${Number(dep.amount) > 0 ? `+${formatBaht(dep.amount)}` : "0 ฿"}</span></div>
                    <div class="text-[10px] t-muted">${dep.date || "-"} • ${depSlipCount} สลิป</div>
                  </div>
                  ${isOwner ? `<button type="button" data-mfs-del-tx="${dep.id}" class="apple-sub px-2.5 py-1.5 rounded-lg text-[10px] font-bold t-danger border active:scale-95 transition flex-shrink-0" style="border-color: rgba(239, 68, 68, 0.35);">🗑️ ลบรายการ</button>` : ""}
                </div>`;
            }).join("")}
          </div>
        </div>` : ""}
    </div>`,
    `สัปดาห์ที่ ${weekNum} • โอนสะสมเดือนนี้ ${formatBaht(st.deposited)}`
  );

  const body = document.getElementById("sheetBody");
  const fileInput = body.querySelector("#mfsFileInput");
  const pickBtn = body.querySelector("#mfsPickBtn");
  const previewList = body.querySelector("#mfsPreviewList");
  const countEl = body.querySelector("#mfsNewCount");
  const addAmtCb = body.querySelector("#mfsAddAmtCb");
  const extraAmtInput = body.querySelector("#mfsExtraAmt");
  const saveBtn = body.querySelector("#mfsSaveBtn");

  const renderExtras = () => {
    if (!countEl || !previewList) return;
    countEl.textContent = `${extraUploads.length} ใบ`;
    previewList.innerHTML = extraUploads.map((s, idx) => `
      <div class="apple-sub rounded-xl p-2 flex items-start gap-2">
        ${s.dataUrl ? `<img src="${s.dataUrl}" alt="สลิปเพิ่ม ${idx + 1}" class="w-10 h-10 rounded-lg object-cover flex-shrink-0" />` : `<div class="w-10 h-10 rounded-lg apple-sub flex items-center justify-center">🖼️</div>`}
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-1">
            <span class="text-[11px] font-bold t-main">สลิปใหม่ #${idx + 1}</span>
            <span class="text-[10px] ${s.uploadDone ? "t-success" : "t-accent"} flex-shrink-0">${s.uploadDone ? "✅ พร้อม" : "⏳ อัปโหลด"}</span>
          </div>
          ${formatSlipOcrBadgesHtml(s)}
        </div>
        <button type="button" data-mfs-del="${s.id}" class="apple-sub w-7 h-7 rounded-lg text-xs font-bold t-danger">✕</button>
      </div>`).join("");

    previewList.querySelectorAll("[data-mfs-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playMicroSound("tap");
        const i = extraUploads.findIndex((x) => x.id === btn.getAttribute("data-mfs-del"));
        if (i !== -1) extraUploads.splice(i, 1);
        renderExtras();
      });
    });
  };

  addAmtCb?.addEventListener("change", () => {
    extraAmtInput?.classList.toggle("hidden", !addAmtCb.checked);
    if (addAmtCb.checked && extraAmtInput && !(parseFloat(extraAmtInput.value) > 0)) {
      extraAmtInput.value = df.getWeekRate(weekNum);
    }
  });
  extraAmtInput?.addEventListener("focus", () => extraAmtInput.select());

  pickBtn?.addEventListener("click", () => {
    playMicroSound("tap");
    if (!fileInput) return;
    fileInput.value = "";
    fileInput.click();
  });

  fileInput?.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    files.forEach((file) => {
      const entry = startSlipFileUpload(file, { onUpdate: renderExtras, runOcr: true });
      extraUploads.push(entry);
    });
    renderExtras();
  });

  body.querySelector("#mfsOpenPaySheetBtn")?.addEventListener("click", () => {
    openWeeklyFundPaySheet(member.id, weekNum, st.isPaid ? df.getWeekRate(weekNum) : st.remainingForWeek);
  });

  body.querySelectorAll("[data-mfs-del-week-slip]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.getAttribute("data-mfs-del-week-slip"));
      const target = weekSlips[idx];
      if (!target) return;
      await deleteSlipFromTransaction("deposit", target.depositId, target.url, {
        slipLabel: `สลิปที่ ${idx + 1} (สัปดาห์ที่ ${weekNum})`,
        rowEl: btn.parentElement?.closest(".apple-sub"),
        onDeleted: () => openMemberFundSlipsSheet(member.id, weekNum)
      });
    });
  });

  body.querySelectorAll("[data-mfs-view-other]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-mfs-view-other"));
      const s = otherWeekSlips[idx];
      if (!s) return;
      openSlipViewer(
        s.url,
        `${member.name} • ${s.weekNum ? `สัปดาห์ที่ ${s.weekNum}` : "กองกลาง"}`,
        `${s.date || "-"}${s.amount > 0 ? ` • ${formatBaht(s.amount)}` : ""}`,
        {
          onDeleteSlip: async () => {
            await deleteSlipFromTransaction("deposit", s.depositId, s.url, {
              slipLabel: s.weekNum ? `สลิปสัปดาห์ที่ ${s.weekNum}` : "สลิปกองกลาง",
              onDeleted: () => openMemberFundSlipsSheet(member.id, weekNum)
            });
          },
          onDeleteTx: async () => {
            await deleteTransaction("deposit", s.depositId, {
              onDeleted: () => openMemberFundSlipsSheet(member.id, weekNum)
            });
          }
        }
      );
    });
  });

  body.querySelectorAll("[data-mfs-del-other-slip]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.getAttribute("data-mfs-del-other-slip"));
      const s = otherWeekSlips[idx];
      if (!s) return;
      await deleteSlipFromTransaction("deposit", s.depositId, s.url, {
        slipLabel: s.weekNum ? `สลิปสัปดาห์ที่ ${s.weekNum}` : "สลิปกองกลาง",
        rowEl: btn.parentElement?.closest(".apple-sub"),
        onDeleted: () => openMemberFundSlipsSheet(member.id, weekNum)
      });
    });
  });

  body.querySelectorAll("[data-mfs-del-tx]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const depId = btn.getAttribute("data-mfs-del-tx");
      await deleteTransaction("deposit", depId, {
        rowEl: btn.parentElement?.closest(".apple-sub"),
        onDeleted: () => openMemberFundSlipsSheet(member.id, weekNum)
      });
    });
  });

  if (saveBtn) prepareSendMorphButton(saveBtn);
  saveBtn?.addEventListener("click", async () => {
    if (isSaving) return;
    const extraAmt = addAmtCb.checked ? Math.max(0, Math.round((parseFloat(extraAmtInput.value) || 0) * 100) / 100) : 0;
    if (extraUploads.length === 0 && extraAmt <= 0) {
      playMicroSound("alert");
      saveBtn.classList.remove("is-error");
      void saveBtn.offsetWidth;
      saveBtn.classList.add("is-error");
      setTimeout(() => saveBtn.classList.remove("is-error"), 420);
      return showIsland("กรุณาเลือกรูปสลิปอย่างน้อย 1 ใบก่อนบันทึก", "⚠️");
    }

    isSaving = true;
    try {
      const slipCount = await runSendMorph(saveBtn, async () => {
        await Promise.all(extraUploads.map((s) => s.readyPromise));

        const existingHashes = state.monthData?.slipHashes || [];
        const newHashes = [];
        for (const s of extraUploads) {
          if (!s.imageHash) continue;
          const fp = buildSlipFingerprint({ imageHash: s.imageHash });
          if (isDuplicateSlip(existingHashes, fp) || newHashes.includes(fp)) {
            playMicroSound("alert");
            showIsland("🚨 ตรวจพบรูปสลิปซ้ำกับที่เคยแนบในเดือนนี้!", "🚫");
            return false;
          }
          newHashes.push(fp);
        }

        const todayStr = getThaiTodayStr();
        const nowTime = getCurrentTimeStr();
        const slipsPayload = extraUploads
          .filter((s) => s.url)
          .map((s) => ({
            url: s.url,
            date: s.ocrDate || todayStr,
            slipTime: s.ocrTime || nowTime,
            amount: Number(s.ocrAmount) || 0,
            imageHash: s.imageHash || "",
            detail: (s.detail || s.ocrDetail || "").trim()
          }));

        const saved = await addSlipsToFundDeposit(state.monthKey, {
          memberId: member.id,
          weekNum,
          extraSlips: slipsPayload,
          extraAmount: extraAmt,
          date: slipsPayload[0]?.date || todayStr,
          newSlipHashes: newHashes
        });

        if (state.monthData) {
          state.monthData.fundDeposits = saved.fundDeposits;
          renderAllViews();
        }

        if (slipsPayload.length > 0) {
          const stats = { ...(state.globalData?.stats || {}) };
          const uStat = getMemberStats(member.id);
          uStat.totalSlips = (uStat.totalSlips || 0) + slipsPayload.length;
          if (extraAmt > 0) uStat.fastPay = (uStat.fastPay || 0) + 1;
          stats[member.id] = uStat;
          updateGlobalField({ stats }).catch(() => {});
        }

        return slipsPayload.length;
      });

      if (slipCount === false) {
        isSaving = false;
        return;
      }

      playMicroSound("success");
      spawnCelebration("confetti", 24);
      closeSheet();
      const msg = extraAmt > 0
        ? `เพิ่มยอด +${formatBaht(extraAmt)} และแนบสลิป ${slipCount} ใบแล้ว!`
        : `แนบสลิปเพิ่ม ${slipCount} ใบ (สัปดาห์ที่ ${weekNum}) แล้ว!`;
      showIsland(msg, "🖼️");
    } catch (err) {
      console.error("addSlipsToFundDeposit failed:", err);
      isSaving = false;
      showIsland("บันทึกสลิปไม่สำเร็จ กรุณาลองใหม่", "⚠️");
    }
  });
}

function openSettlementPaySheet(fromId, toId, amount) {
  playMicroSound("tap");
  const toM = getMemberById(toId);
  const cumFund = computeCumulativeFundSummary(state.allMonthsData, state.monthKey, state.monthData);
  const fundBalance = Math.max(0, cumFund.netBalance);
  const defaultPay = Math.round((Number(amount) || 0) * 100) / 100;
  let userEditedAmt = false;
  let isSaving = false;

  openSheet(
    "🏦 คืนเงินสำรองจ่ายจากกองกลาง",
    `<div class="apple-sub rounded-2xl p-3.5 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="text-xs font-bold t-main">🏦 กองกลาง ➔ ${toM.emoji} ${toM.name}</div>
          <div class="text-[10px] t-muted">ยอดค้างคืนทั้งหมด ${formatBaht(defaultPay)}</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] t-muted">กองกลางคงเหลือ</div>
          <div class="text-sm font-black ${cumFund.netBalance >= defaultPay ? "t-success" : "t-warning"}">${formatBaht(cumFund.netBalance)}</div>
        </div>
      </div>
      <div class="pt-1 border-t space-y-1.5" style="border-color: var(--card-border);">
        <label class="block text-[11px] font-bold t-muted">ยอดที่โอนคืนรอบนี้ (บาท):</label>
        <input id="stAmtInput" type="number" step="0.01" value="${defaultPay}" class="w-full apple-sub rounded-xl px-3 py-2 text-base font-black t-warning outline-none" />
        ${fundBalance > 0 && fundBalance < defaultPay
          ? `<button id="stUseFundBalBtn" type="button" class="px-2.5 py-1 rounded-lg text-[10px] font-bold" style="background: var(--accent-soft); color: var(--accent);">💡 คืนเท่าที่มีในกองกลาง (${formatBaht(fundBalance)})</button>`
          : ""}
      </div>
    </div>
    <div id="stSlipUploaderBox"></div>
    <button id="stConfirmBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">✅ ยืนยันคืนจากกองกลาง</button>`,
    `ผู้รับคืน: ${toM.emoji} ${toM.name} • หักจากยอดกองกลางอัตโนมัติ`
  );
  const body = document.getElementById("sheetBody");
  const amtInput = body.querySelector("#stAmtInput");
  amtInput.addEventListener("focus", () => amtInput.select());
  amtInput.addEventListener("input", () => { userEditedAmt = true; });
  body.querySelector("#stUseFundBalBtn")?.addEventListener("click", () => {
    playMicroSound("tap");
    userEditedAmt = true;
    amtInput.value = fundBalance;
  });

  const uploader = createMultiSlipUploader(body.querySelector("#stSlipUploaderBox"), {
    label: "📎 แนบสลิปโอนคืนจากบัญชีกองกลาง (เพิ่มได้มากกว่า 1 ใบ)",
    showOcrSuggest: true,
    onUseOcrAmount: (total) => {
      amtInput.value = total;
      showIsland(`ตั้งยอดเป็น ${formatBaht(total)} ตามสลิปแล้ว`, "🔍");
    },
    onUpdate: ({ latestOcrTotal }) => {
      if (!userEditedAmt && latestOcrTotal > 0) {
        amtInput.value = latestOcrTotal;
      }
    }
  });

  const confirmBtn = body.querySelector("#stConfirmBtn");
  prepareSendMorphButton(confirmBtn);
  confirmBtn.addEventListener("click", async () => {
    if (isSaving) return;
    const payAmt = Math.round((parseFloat(amtInput.value) || 0) * 100) / 100;
    if (!Number.isFinite(payAmt) || payAmt <= 0) {
      playMicroSound("alert");
      confirmBtn.classList.remove("is-error");
      void confirmBtn.offsetWidth;
      confirmBtn.classList.add("is-error");
      setTimeout(() => confirmBtn.classList.remove("is-error"), 420);
      return showIsland("กรุณากรอกยอดเงินที่คืนให้ถูกต้อง", "⚠️");
    }
    isSaving = true;
    try {
      const slipCount = await runSendMorph(confirmBtn, async () => {
        const res = await uploader.prepareAndValidate();
        if (res.duplicate) return false;

        const settlements = [
          ...cleanList(state.monthData?.settlements),
          {
            id: `st_${Date.now()}`,
            fromId: "fund",
            toId,
            fromLabel: "กองกลาง",
            toLabel: toM.name,
            deductFromFund: true,
            note: res.primaryDetail
              ? `กองกลางโอนคืนให้ ${toM.name} (${res.primaryDetail})`
              : `กองกลางโอนคืนสำรองจ่ายให้ ${toM.name}`,
            amount: payAmt,
            date: res.primaryDate,
            slipTime: res.primaryTime,
            slips: res.slipsPayload,
            slipUrl: res.primaryUrl,
            url: res.primaryUrl
          }
        ];
        const nextHashes = [...res.existingHashes, ...res.newHashes];
        const tasks = [updateMonthField(state.monthKey, { settlements, slipHashes: nextHashes })];
        if (res.slipsPayload.length > 0) {
          const stats = { ...(state.globalData?.stats || {}) };
          const uStat = getMemberStats(state.currentUserId);
          uStat.totalSlips = (uStat.totalSlips || 0) + res.slipsPayload.length;
          stats[state.currentUserId] = uStat;
          tasks.push(updateGlobalField({ stats }));
        }
        await Promise.all(tasks);
        return res.slipsPayload.length;
      });
      if (slipCount === false) {
        isSaving = false;
        return;
      }
      playMicroSound("success"); spawnCelebration("gold", 30); closeSheet();
      const slipNote = slipCount > 0 ? ` (${slipCount} สลิป)` : "";
      showIsland(`กองกลางโอนคืนให้ ${toM.name} ${formatBaht(payAmt)}${slipNote} แล้ว`, "🏦");
    } catch (err) {
      console.error("save settlement failed:", err);
      isSaving = false;
      showIsland("บันทึกการคืนเงินไม่สำเร็จ กรุณาลองใหม่", "⚠️");
    }
  });
}

async function adjustWeeklyRate(delta) {
  const cur = Number(state.monthData?.weeklyTargetPerPerson) || 150;
  const next = Math.max(50, cur + delta);
  playMicroSound("tap"); showIsland(`ปรับเป้ากองกลางเป็น ${next} ฿/สัปดาห์`, "📅");
  await updateMonthField(state.monthKey, { weeklyTargetPerPerson: next });
}

async function completeRoutine(routineId, triggerBtn = null) {
  if (!state.globalData) return;
  const routines = [...(state.globalData.routines || [])];
  const idx = routines.findIndex((r) => r.id === routineId);
  if (idx === -1) return;

  const r = routines[idx];
  const q = Array.isArray(r.queue) && r.queue.length > 0 ? r.queue : MEMBERS.map((m) => m.id);
  const ownerId = q[(Number(r.currentIndex) || 0) % q.length];
  if (ownerId !== state.currentUserId) {
    const owner = getMemberById(ownerId);
    playMicroSound("alert");
    triggerHaptic([25, 35, 25]);
    showIsland(`เฉพาะเจ้าของเวร (${owner.emoji} ${owner.name}) เท่านั้นที่กดทำเสร็จได้`, "🔒");
    return;
  }

  const doComplete = async () => {
    routines[idx] = { ...r, doneThisWeek: true };
    const stats = { ...(state.globalData.stats || {}) };
    const uStat = getMemberStats(state.currentUserId);
    uStat.dutyDone = (uStat.dutyDone || 0) + 1;
    stats[state.currentUserId] = uStat;
    await updateGlobalField({ routines, stats });
    return true;
  };

  if (triggerBtn) {
    await runSendMorph(triggerBtn, doComplete, { minSendMs: 260, successHoldMs: 360 });
  } else {
    await doComplete();
  }
  playMicroSound("success"); triggerHaptic(18); spawnCelebration("confetti", 28);
  showIsland(`ทำ "${r.title}" เสร็จแล้ว!`, "✅");
}

async function advanceRoutineQueue(routineId) {
  if (!state.globalData) return;
  const routines = [...(state.globalData.routines || [])];
  const idx = routines.findIndex((r) => r.id === routineId);
  if (idx === -1) return;
  const r = routines[idx];
  const qLen = Math.max(1, (r.queue || MEMBERS.map((m) => m.id)).length);
  routines[idx] = { ...r, currentIndex: ((Number(r.currentIndex) || 0) + 1) % qLen, doneThisWeek: false };
  playMicroSound("tap"); showIsland(`วนคิว "${r.title}" ไปคนถัดไปแล้ว`, "🔄");
  await updateGlobalField({ routines });
}

function openCosmeticSheet(prevMode = null) {
  playMicroSound("tap");
  const prefs = getUserPrefs();
  const mode = prefs.mode === "light" ? "light" : "dark";
  const tiers = [
    { key: "normal", rarity: "Normal", label: "⚪ Normal (ปลดล็อกเริ่มต้น)" },
    { key: "premium", rarity: "Uncommon", label: "💎 Premium" },
    { key: "pro", rarity: "Rare", label: "✨ Pro" },
    { key: "plus", rarity: "Epic", label: "🎉 Plus! เทศกาล" },
    { key: "promax", rarity: "Legendary", label: "👑 Pro Max" }
  ];

  openSheet(
    "🎨 Cosmetic Studio",
    `<div id="cosmeticModeTrack" class="seg-2"><div id="cosmeticModePill" class="seg-2-pill"></div><button type="button" data-set-mode="light" class="seg-btn" style="color:${mode === "light" ? "var(--accent-text)" : "var(--text-sub)"};">☀️ โหมดสว่าง</button><button type="button" data-set-mode="dark" class="seg-btn" style="color:${mode === "dark" ? "var(--accent-text)" : "var(--text-sub)"};">🌙 โหมดมืด</button></div>
    <div class="text-xs font-extrabold t-main pt-2">🪩 พื้นผิวการ์ด (ปลดล็อกตามความ Rare)</div>
    <div class="grid grid-cols-2 gap-2">${SURFACE_OPTIONS.map((s) => { const unlocked = isCosmeticUnlocked(s.reqAch); const active = unlocked && prefs.surface === s.id; return `<button type="button" data-pick-surface="${s.id}" class="apple-sub p-2.5 rounded-2xl text-left border-2 ${unlocked ? "" : "opacity-55"}" style="border-color:${active ? "var(--accent)" : "var(--card-border)"};"><div class="flex justify-between items-center gap-1"><span>${s.icon}</span><span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="${RARITY_STYLES[s.rarity]}">${s.rarity}</span></div><div class="text-xs font-bold t-main mt-1">${unlocked ? "" : "🔒 "}${s.name}</div><div class="text-[10px] t-muted leading-snug">${unlocked ? (active ? "✓ กำลังใช้งาน" : s.desc) : `เงื่อนไข: ${getAchTitle(s.reqAch)}`}</div></button>`; }).join("")}</div>
    <div class="text-xs font-extrabold t-main pt-2">✨ Shader &amp; Overlay FX (ล็อกทั้งหมด)</div>
    <div class="grid grid-cols-2 gap-2">${SHADER_FX_LIST.map((fx) => { const unlocked = isCosmeticUnlocked(fx.reqAch); const on = unlocked && Boolean(prefs.fx?.[fx.key]); return `<button type="button" data-toggle-fx="${fx.key}" class="apple-sub p-2.5 rounded-2xl text-left border-2 ${unlocked ? "" : "opacity-55"}" style="border-color:${on ? "var(--accent)" : "var(--card-border)"};"><div class="flex justify-between items-center gap-1"><span>${fx.icon}</span><span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="${RARITY_STYLES[fx.rarity]}">${on ? "ON" : unlocked ? fx.rarity : "🔒 " + fx.rarity}</span></div><div class="text-xs font-bold t-main mt-1">${fx.name}</div><div class="text-[10px] t-muted leading-snug">${unlocked ? fx.desc : `เงื่อนไข: ${getAchTitle(fx.reqAch)}`}</div></button>`; }).join("")}</div>
    <div class="text-xs font-extrabold t-main pt-2">🖼️ กรอบอวตารเรืองแสง</div>
    <div class="flex flex-wrap gap-2">${AVATAR_FRAMES.map((f) => { const unlocked = isCosmeticUnlocked(f.reqAch); const active = unlocked && prefs.avatarFrame === f.id; return `<button type="button" data-pick-frame="${f.id}" class="px-3 py-1.5 rounded-full text-xs font-bold ${active ? "btn-accent" : "apple-sub t-main"} ${unlocked ? "" : "opacity-55"}">${unlocked ? "" : "🔒 "}${f.name}</button>`; }).join("")}</div>
    ${tiers.map((tier) => { const list = THEMES.filter((t) => t.tier === tier.key); return `<div class="pt-2 space-y-2"><div class="flex items-center justify-between gap-2"><div class="text-xs font-extrabold t-main">${tier.label}</div><span class="text-[9px] font-bold px-2 py-0.5 rounded-full" style="${RARITY_STYLES[tier.rarity]}">${tier.rarity}</span></div><div class="grid grid-cols-2 gap-2">${list.map((t) => { const p = t[mode]; const unlocked = isThemeUnlocked(t); const active = unlocked && prefs.theme === t.id; return `<button type="button" data-pick-theme="${t.id}" class="apple-sub p-2 rounded-2xl text-left space-y-1 border-2 ${unlocked ? "" : "opacity-60"}" style="border-color:${active ? "var(--accent)" : "var(--card-border)"};"><div class="h-8 rounded-xl flex items-center justify-between px-2" style="background: linear-gradient(135deg, ${p.preview[0]}, ${p.preview[1]});"><span>${unlocked ? t.icon : "🔒"}</span><span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-black/50 text-white">${mode === "light" ? "Light" : "Dark"}</span></div><div class="text-xs font-bold t-main truncate">${t.name}</div><div class="text-[9px] leading-tight ${unlocked ? "t-success font-bold" : "t-muted"}">${unlocked ? (active ? "✓ กำลังใช้งาน" : "ปลดล็อกแล้ว") : `🎯 ${t.missionText}`}</div></button>`; }).join("")}</div></div>`; }).join("")}`,
    `บันทึกแยกเฉพาะของ ${getActiveMember().name}`
  );

  const body = document.getElementById("sheetBody");
  const modeTrack = body.querySelector("#cosmeticModeTrack");
  const modePill = body.querySelector("#cosmeticModePill");
  const curModeBtn = modeTrack?.querySelector(`[data-set-mode="${mode}"]`);
  const prevModeBtn = prevMode && typeof prevMode === "string" ? modeTrack?.querySelector(`[data-set-mode="${prevMode}"]`) : null;
  if (modeTrack && modePill && curModeBtn) {
    if (prevModeBtn && prevMode !== mode) {
      animateSplitPill(modePill, modeTrack, prevModeBtn, { instant: true });
      requestAnimationFrame(() => animateSplitPill(modePill, modeTrack, curModeBtn));
    } else {
      animateSplitPill(modePill, modeTrack, curModeBtn, { instant: true });
    }
  }
  body.querySelectorAll("[data-set-mode]").forEach((b) => b.addEventListener("click", () => { const p = getUserPrefs(); const oldMode = p.mode === "light" ? "light" : "dark"; p.mode = b.getAttribute("data-set-mode"); saveUserPrefs(p); applyAppearance(); openCosmeticSheet(oldMode); }));
  body.querySelectorAll("[data-pick-surface]").forEach((b) => b.addEventListener("click", () => { const sObj = SURFACE_OPTIONS.find((x) => x.id === b.getAttribute("data-pick-surface")); if (!sObj || !isCosmeticUnlocked(sObj.reqAch)) { playMicroSound("alert"); return showIsland(`ปลดล็อก ${sObj?.name} เมื่อทำ "${getAchTitle(sObj?.reqAch)}" สำเร็จ`, "🔒"); } const p = getUserPrefs(); p.surface = sObj.id; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); openCosmeticSheet(); }));
  body.querySelectorAll("[data-toggle-fx]").forEach((b) => b.addEventListener("click", () => { const fxObj = SHADER_FX_LIST.find((x) => x.key === b.getAttribute("data-toggle-fx")); if (!fxObj || !isCosmeticUnlocked(fxObj.reqAch)) { playMicroSound("alert"); return showIsland(`ปลดล็อก ${fxObj?.name} เมื่อทำ "${getAchTitle(fxObj?.reqAch)}" สำเร็จ`, "🔒"); } const p = getUserPrefs(); p.fx = p.fx || {}; p.fx[fxObj.key] = !p.fx[fxObj.key]; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); openCosmeticSheet(); }));
  body.querySelectorAll("[data-pick-frame]").forEach((b) => b.addEventListener("click", () => { const fObj = AVATAR_FRAMES.find((x) => x.id === b.getAttribute("data-pick-frame")); if (!fObj || !isCosmeticUnlocked(fObj.reqAch)) { playMicroSound("alert"); return showIsland(`ปลดล็อกกรอบนี้เมื่อทำ "${getAchTitle(fObj?.reqAch)}" สำเร็จ`, "🔒"); } const p = getUserPrefs(); p.avatarFrame = fObj.id; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); openCosmeticSheet(); }));
  body.querySelectorAll("[data-pick-theme]").forEach((b) => b.addEventListener("click", () => { const tObj = THEMES.find((x) => x.id === b.getAttribute("data-pick-theme")); if (!tObj || !isThemeUnlocked(tObj)) { playMicroSound("alert"); return showIsland(`ภารกิจปลดล็อก ${tObj?.name}: ${tObj?.missionText}`, "🔒"); } const p = getUserPrefs(); p.theme = tObj.id; saveUserPrefs(p); playMicroSound("unlock"); applyAppearance(); openCosmeticSheet(); }));
}

function openDutySettingsSheet() {
  playMicroSound("tap");
  const routines = state.globalData?.routines || [];
  openSheet(
    "⚙️ ตั้งค่าเวร & กิจวัตรประจำบ้าน",
    `<div class="flex gap-2"><input id="newRoutineIcon" class="apple-sub rounded-xl px-2 py-2 text-center w-14 t-main outline-none" value="🧹" /><input id="newRoutineTitle" class="apple-sub rounded-xl px-3 py-2 text-xs t-main flex-1 outline-none" placeholder="ชื่อเวร เช่น ล้างห้องน้ำ / ซื้อน้ำดื่ม" /></div>
    <div class="flex gap-2"><select id="newRoutineDay" class="apple-sub rounded-xl px-3 py-2 text-xs t-main flex-1 outline-none" style="background: var(--card-solid);">${DAY_FULL_TH.map((d, i) => `<option value="${i}">ทุก${d}</option>`).join("")}</select><button id="saveNewRoutineBtn" type="button" class="btn-accent px-4 py-2 rounded-xl text-xs font-bold">+ เพิ่มเวร</button></div>
    <div class="space-y-2 pt-2">${routines.map((r, rIdx) => { const qMembers = (r.queue || MEMBERS.map((m) => m.id)).map((id) => MEMBERS.find((m) => m.id === id)).filter(Boolean); return `<div class="apple-sub rounded-2xl p-3 space-y-2"><div class="flex items-center justify-between"><div><div class="text-xs font-bold t-main">${r.icon || "📌"} ${r.title}</div><div class="text-[10px] t-muted">ทุก${DAY_FULL_TH[r.dayOfWeek] || "-"}</div></div><button type="button" data-del-routine="${rIdx}" class="apple-sub px-2.5 py-1 rounded-xl text-[11px] font-bold t-danger">ลบ</button></div><div class="flex flex-wrap gap-1.5">${qMembers.map((m, qIdx) => `<span class="px-2 py-1 rounded-full text-[10px] font-bold ${qIdx === (r.currentIndex % qMembers.length) ? "btn-accent" : "apple-sub t-main"}">${qIdx + 1}. ${m.emoji} ${m.name}${qIdx > 0 ? `<button type="button" data-move-q="${rIdx}:${qIdx}:up" class="ml-1">▲</button>` : ""}${qIdx < qMembers.length - 1 ? `<button type="button" data-move-q="${rIdx}:${qIdx}:down" class="ml-1">▼</button>` : ""}</span>`).join("")}</div></div>`; }).join("")}</div>`
  );
  const body = document.getElementById("sheetBody");
  body.querySelector("#saveNewRoutineBtn")?.addEventListener("click", async () => { const title = body.querySelector("#newRoutineTitle").value.trim(); if (!title) return showIsland("กรุณาใส่ชื่อเวรก่อนครับ", "⚠️"); const next = [...(state.globalData?.routines || []), { id: `r_${Date.now()}`, title, icon: body.querySelector("#newRoutineIcon").value.trim() || "📌", dayOfWeek: Number(body.querySelector("#newRoutineDay").value) || 0, queue: MEMBERS.map((m) => m.id), currentIndex: 0, doneThisWeek: false }]; playMicroSound("success"); await updateGlobalField({ routines: next }); openDutySettingsSheet(); });
  body.querySelectorAll("[data-move-q]").forEach((btn) => btn.addEventListener("click", async () => { const [rIdx, qIdx, dir] = btn.getAttribute("data-move-q").split(":"); const next = structuredClone(state.globalData?.routines || []); const q = next[Number(rIdx)]?.queue || []; const swap = dir === "up" ? Number(qIdx) - 1 : Number(qIdx) + 1; if (swap < 0 || swap >= q.length) return; [q[Number(qIdx)], q[swap]] = [q[swap], q[Number(qIdx)]]; playMicroSound("tap"); await updateGlobalField({ routines: next }); openDutySettingsSheet(); }));
  body.querySelectorAll("[data-del-routine]").forEach((btn) => btn.addEventListener("click", async () => { const idx = Number(btn.getAttribute("data-del-routine")); playMicroSound("alert"); await updateGlobalField({ routines: (state.globalData?.routines || []).filter((_, i) => i !== idx) }); openDutySettingsSheet(); }));
}

function openSlipOcrSheet() {
  openFundWithdrawSheet({ mode: "advance" });
}

function openEditBillsSheet() {
  playMicroSound("tap");
  const b = state.monthData?.bills || {};
  const dueDays = getBillDueDays();
  const elCfg = normalizeElectricConfig(state.monthData?.electricConfig, MEMBERS, state.monthKey);
  openSheet(
    "✏️ ตั้งยอดบิลประจำเดือน",
    `<div class="space-y-2.5">
      ${BILL_CATEGORIES.map((c) => `
        <div class="grid grid-cols-12 gap-2 items-end">
          <div class="col-span-7">
            <label class="text-[11px] font-semibold t-muted flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full" style="background: ${BILL_COLORS[c.key]};"></span>
              ${c.label} (บาท)
            </label>
            <input id="billInput_${c.key}" type="number" inputmode="decimal" step="0.01" min="0" class="w-full apple-sub rounded-xl px-3 py-2 text-sm font-bold t-main outline-none mt-1" value="${Number(b[c.key]) || 0}" />
          </div>
          <div class="col-span-5">
            <label class="text-[11px] font-semibold t-muted">จ่ายภายในวันที่</label>
            <input id="billDueInput_${c.key}" type="number" inputmode="numeric" min="0" max="31" placeholder="1-31" class="w-full apple-sub rounded-xl px-3 py-2 text-sm font-bold t-accent text-center outline-none mt-1" value="${Number(dueDays[c.key]) || 0}" />
          </div>
        </div>`).join("")}
      <div class="text-[10px] t-muted px-0.5">⏰ ระบบจะแจ้งเตือนล่วงหน้า 7 วันบนหน้าหลักทุกเดือนตามวันที่ตั้งไว้ (ใส่ 0 เพื่อปิดแจ้งเตือนหมวดนั้น)</div>
    </div>
    <div class="apple-sub rounded-2xl p-3 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-xs font-bold t-warning">⚡ โหมดค่าไฟ Dynamic (${state.monthKey})</div>
        <div class="text-[10px] t-muted">${elCfg.enabled ? "เปิดอยู่ • คำนวณฐานส่วนกลาง + Weight รายบุคคล" : "ปิดอยู่ • หารเท่ากันทุกคน"}</div>
      </div>
      <button id="editBillsOpenElectricBtn" type="button" class="apple-sub px-2.5 py-1.5 rounded-xl text-[11px] font-bold t-warning flex-shrink-0">⚙️ ตั้งค่า Weight</button>
    </div>
    <button id="saveBillsBtn" type="button" class="btn-accent w-full py-3 rounded-2xl text-sm font-bold mt-2">บันทึกยอดบิล &amp; วันครบกำหนด ✓</button>`,
    `เดือน ${formatMonthLabel(state.monthKey)} • วันครบกำหนดใช้กับทุกเดือน`
  );
  BILL_CATEGORIES.forEach((c) => {
    const inp = document.getElementById(`billInput_${c.key}`);
    inp?.addEventListener("focus", () => inp.select());
    const dueInp = document.getElementById(`billDueInput_${c.key}`);
    dueInp?.addEventListener("focus", () => dueInp.select());
  });
  document.getElementById("editBillsOpenElectricBtn")?.addEventListener("click", openElectricConfigSheet);
  const saveBillsBtn = document.getElementById("saveBillsBtn");
  prepareSendMorphButton(saveBillsBtn);
  saveBillsBtn?.addEventListener("click", async () => {
    const nextBills = { ...b };
    const nextDueDays = { ...dueDays };
    BILL_CATEGORIES.forEach((c) => {
      nextBills[c.key] = Math.max(0, parseFloat(document.getElementById(`billInput_${c.key}`).value) || 0);
      const rawDay = Math.floor(Number(document.getElementById(`billDueInput_${c.key}`).value) || 0);
      nextDueDays[c.key] = rawDay <= 0 ? 0 : Math.min(31, rawDay);
    });
    try {
      await runSendMorph(saveBillsBtn, async () => {
        await Promise.all([
          updateMonthField(state.monthKey, { bills: nextBills }),
          updateGlobalField({ billDueDays: nextDueDays })
        ]);
        return true;
      });
      playMicroSound("success");
      closeSheet();
      showIsland("อัปเดตยอดบิล & วันครบกำหนดเรียบร้อย", "🧾");
    } catch (err) {
      console.error("update bills failed:", err);
      showIsland("บันทึกยอดบิลไม่สำเร็จ กรุณาลองใหม่", "⚠️");
    }
  });
}

function openElectricConfigSheet() {
  playMicroSound("tap");
  const curElectricBill = Number(state.monthData?.bills?.electric) || 0;
  const draft = normalizeElectricConfig(state.monthData?.electricConfig, MEMBERS, state.monthKey);
  const prevMonthKey = getPrevMonthKey(state.monthKey);
  let draftBillTotal = curElectricBill;

  openSheet(
    "⚡ ตั้งค่าคิดค่าไฟแบบ Dynamic",
    `<div class="space-y-3">
      <!-- Master Toggle + Copy Prev Month -->
      <div class="apple-sub rounded-2xl p-3 space-y-2.5 border" style="border-color: rgba(245, 158, 11, 0.35);">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs font-extrabold t-main">โหมดค่าไฟ Dynamic (Weight / Multiplier)</div>
            <div class="text-[10px] t-muted">บันทึกแยกเดือน <strong>${state.monthKey}</strong> • แตะแก้ค่าด้านล่างเพื่อเปิดใช้อัตโนมัติได้ทันที</div>
          </div>
          <button id="elEnabledToggleBtn" type="button" class="px-3 py-1.5 rounded-full text-xs font-extrabold flex-shrink-0 active:scale-95 transition"></button>
          <input id="elEnabledCb" type="checkbox" class="sr-only" ${draft.enabled ? "checked" : ""} />
        </div>
        ${prevMonthKey ? `
          <div class="flex items-center justify-between gap-2 pt-2 border-t" style="border-color: var(--card-border);">
            <span class="text-[10px] t-muted">ใช้ค่า Weight เดิมจากเดือน ${prevMonthKey}</span>
            <button id="elCopyPrevBtn" type="button" class="apple-sub px-2.5 py-1 rounded-xl text-[10px] font-bold t-accent active:scale-95 transition">📥 ดึงจากเดือนก่อน</button>
          </div>` : ""}
      </div>

      <!-- Total Electric Bill -->
      <div class="apple-sub rounded-2xl p-3 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs font-bold t-main">💡 ยอดบิลค่าไฟเดือนนี้ (บาท)</div>
          <div class="text-[10px] t-muted">แก้ยอดเพื่อจำลองหรืออัปเดตบิลจริงพร้อมกันได้</div>
        </div>
        <input id="elBillTotalInput" type="number" inputmode="decimal" step="0.01" min="0" value="${draftBillTotal}" class="apple-sub rounded-xl px-2.5 py-1.5 text-base font-black t-warning w-28 text-right outline-none" />
      </div>

      <!-- Dynamic Controls Section (always interactive; editing auto-enables Dynamic mode) -->
      <div id="elDynamicControls" class="space-y-3 transition-opacity">
        <!-- Shared Base Section -->
        <div class="apple-sub rounded-2xl p-3 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold t-main">🏠 ฐานส่วนกลาง (หารเท่ากันทุกคน)</span>
            <span id="elBaseSummaryBadge" class="text-[10px] font-bold t-accent">0 ฿</span>
          </div>
          <div class="seg-2">
            <div id="elBaseModePill" class="seg-2-pill"></div>
            <button id="elBaseModePctBtn" type="button" class="seg-btn text-[11px]">% สัดส่วนบิล</button>
            <button id="elBaseModeAmtBtn" type="button" class="seg-btn text-[11px]">฿ จำนวนคงที่</button>
          </div>

          <div id="elBasePctBox" class="space-y-2">
            <div class="flex items-center gap-2">
              <input id="elBasePctInput" type="number" inputmode="decimal" step="1" min="0" max="100" value="${draft.basePercent}" class="w-24 apple-sub rounded-xl px-3 py-1.5 text-sm font-black t-accent outline-none text-center" />
              <span class="text-xs font-bold t-muted">% ของบิลรวม</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${[0, 15, 20, 30, 50].map((pct) => `<button type="button" data-el-pct-preset="${pct}" class="apple-sub px-2.5 py-1 rounded-xl text-[10px] font-bold t-main active:scale-95 transition">${pct}%</button>`).join("")}
            </div>
          </div>

          <div id="elBaseAmtBox" class="hidden space-y-1.5">
            <div class="flex items-center gap-2">
              <input id="elBaseAmtInput" type="number" inputmode="decimal" step="0.01" min="0" value="${draft.baseAmount}" placeholder="เช่น 400" class="flex-1 apple-sub rounded-xl px-3 py-1.5 text-sm font-black t-accent outline-none" />
              <span class="text-xs font-bold t-muted">บาท (ตู้เย็น/ไฟกลาง)</span>
            </div>
          </div>

          <div id="elPoolBreakdownText" class="text-[10px] t-muted leading-relaxed"></div>
        </div>

        <!-- Per-Member Weights -->
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2 px-0.5">
            <span class="text-xs font-extrabold t-main">⚖️ น้ำหนักการใช้ไฟรายบุคคล (Weight)</span>
            <button id="elResetWeightsBtn" type="button" class="apple-sub px-2.5 py-1 rounded-xl text-[10px] font-bold t-muted active:scale-95 transition">↺ รีเซ็ต ×1</button>
          </div>
          <div id="elMembersWeightList" class="space-y-2"></div>
        </div>
      </div>

      <!-- Exact Satang Verification Preview -->
      <div id="elSummaryPreviewBox" class="apple-sub rounded-2xl p-3 space-y-1.5 border" style="border-color: var(--success);"></div>

      <button id="elSaveConfigBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">💾 บันทึกการตั้งค่าค่าไฟเดือน ${state.monthKey}</button>
    </div>`,
    `เดือน ${formatMonthLabel(state.monthKey)} (${state.monthKey}) • ปัดเศษสตางค์ตรงบิลจริง`
  );

  const body = document.getElementById("sheetBody");
  const enabledCb = body.querySelector("#elEnabledCb");
  const enabledToggleBtn = body.querySelector("#elEnabledToggleBtn");
  const billInput = body.querySelector("#elBillTotalInput");
  const dynamicBox = body.querySelector("#elDynamicControls");
  const baseModePill = body.querySelector("#elBaseModePill");
  const baseModePctBtn = body.querySelector("#elBaseModePctBtn");
  const baseModeAmtBtn = body.querySelector("#elBaseModeAmtBtn");
  const basePctBox = body.querySelector("#elBasePctBox");
  const baseAmtBox = body.querySelector("#elBaseAmtBox");
  const basePctInput = body.querySelector("#elBasePctInput");
  const baseAmtInput = body.querySelector("#elBaseAmtInput");
  const membersListEl = body.querySelector("#elMembersWeightList");
  const summaryBox = body.querySelector("#elSummaryPreviewBox");

  const escapeAttr = (s = "") => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  const ensureDynamicEnabled = () => {
    if (!draft.enabled) {
      draft.enabled = true;
      enabledCb.checked = true;
    }
  };

  const syncToggleBtnUI = () => {
    if (draft.enabled) {
      enabledToggleBtn.textContent = "⚡ เปิดอยู่";
      enabledToggleBtn.style.cssText = "background: rgba(52, 211, 153, 0.22); color: var(--success); border: 1px solid var(--success);";
    } else {
      enabledToggleBtn.textContent = "ปิดอยู่";
      enabledToggleBtn.style.cssText = "background: var(--card-sub); color: var(--text-sub); border: 1px solid var(--card-border);";
    }
  };

  let elBaseModeInited = false;
  const syncBaseModeUI = () => {
    const isPct = draft.baseMode !== "amount";
    animateSplitPill(
      baseModePill,
      baseModePill?.parentElement,
      isPct ? baseModePctBtn : baseModeAmtBtn,
      { instant: !elBaseModeInited }
    );
    elBaseModeInited = true;
    baseModePctBtn.style.color = isPct ? "var(--accent-text)" : "var(--text-sub)";
    baseModeAmtBtn.style.color = !isPct ? "var(--accent-text)" : "var(--text-sub)";
    basePctBox.classList.toggle("hidden", !isPct);
    baseAmtBox.classList.toggle("hidden", isPct);
  };

  const renderMemberWeightCards = () => {
    membersListEl.innerHTML = MEMBERS.map((m) => {
      const w = draft.weights[m.id] ?? 1;
      const note = draft.notes[m.id] || "";
      return `
        <div class="apple-sub rounded-2xl p-3 space-y-2" data-el-member-card="${m.id}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-extrabold t-main">${m.emoji} ${m.name}</div>
              <div class="text-[10px] t-muted" data-el-member-sub="${m.id}">กำลังคำนวณ...</div>
            </div>
            <div class="text-right flex-shrink-0">
              <div class="text-sm font-black t-accent" data-el-member-amt="${m.id}">0 ฿</div>
              <div class="text-[9px] font-bold" data-el-member-delta="${m.id}"></div>
            </div>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" data-el-step="${m.id}:-0.25" class="apple-sub w-8 h-8 rounded-xl text-sm font-black t-main active:scale-90 transition">−</button>
            <input type="number" inputmode="decimal" step="0.05" min="0" value="${w}" data-el-weight-input="${m.id}" class="flex-1 apple-sub rounded-xl px-2.5 py-1.5 text-center text-xs font-black t-warning outline-none" />
            <button type="button" data-el-step="${m.id}:0.25" class="apple-sub w-8 h-8 rounded-xl text-sm font-black t-main active:scale-90 transition">+</button>
          </div>
          <div class="flex flex-wrap gap-1">
            ${ELECTRIC_WEIGHT_PRESETS.map((p) => `
              <button type="button" data-el-preset="${m.id}:${p.value}" class="px-2 py-1 rounded-lg text-[10px] font-bold transition active:scale-95 ${Math.abs(w - p.value) < 0.001 ? "btn-accent" : "apple-sub t-muted"}">${p.short}</button>`).join("")}
          </div>
          <input type="text" data-el-note-input="${m.id}" value="${escapeAttr(note)}" placeholder="หมายเหตุ (เช่น เปิดแอร์ / ไม่อยู่ 7 วัน)" class="w-full apple-sub rounded-xl px-2.5 py-1.5 text-[11px] t-main outline-none" />
        </div>`;
    }).join("");

    membersListEl.querySelectorAll("[data-el-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playMicroSound("tap");
        ensureDynamicEnabled();
        const [mid, deltaStr] = btn.getAttribute("data-el-step").split(":");
        const next = Math.max(0, Math.round(((Number(draft.weights[mid]) || 0) + Number(deltaStr)) * 100) / 100);
        draft.weights[mid] = next;
        const inp = membersListEl.querySelector(`[data-el-weight-input="${mid}"]`);
        if (inp) inp.value = next;
        syncPresetHighlight(mid);
        refreshPreview();
      });
    });

    membersListEl.querySelectorAll("[data-el-weight-input]").forEach((inp) => {
      inp.addEventListener("focus", () => inp.select());
      inp.addEventListener("input", () => {
        ensureDynamicEnabled();
        const mid = inp.getAttribute("data-el-weight-input");
        const parsed = parseFloat(inp.value);
        draft.weights[mid] = Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : 0;
        syncPresetHighlight(mid);
        refreshPreview();
      });
    });

    membersListEl.querySelectorAll("[data-el-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playMicroSound("tap");
        ensureDynamicEnabled();
        const [mid, valStr] = btn.getAttribute("data-el-preset").split(":");
        const val = Number(valStr);
        draft.weights[mid] = val;
        const inp = membersListEl.querySelector(`[data-el-weight-input="${mid}"]`);
        if (inp) inp.value = val;
        syncPresetHighlight(mid);
        refreshPreview();
      });
    });

    membersListEl.querySelectorAll("[data-el-note-input]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const mid = inp.getAttribute("data-el-note-input");
        draft.notes[mid] = inp.value;
      });
    });
  };

  const syncPresetHighlight = (mid) => {
    const w = Number(draft.weights[mid]) || 0;
    membersListEl.querySelectorAll(`[data-el-preset^="${mid}:"]`).forEach((btn) => {
      const val = Number(btn.getAttribute("data-el-preset").split(":")[1]);
      const active = Math.abs(w - val) < 0.001;
      btn.className = `px-2 py-1 rounded-lg text-[10px] font-bold transition active:scale-95 ${active ? "btn-accent" : "apple-sub t-muted"}`;
    });
  };

  const refreshPreview = () => {
    draft.enabled = Boolean(enabledCb.checked);
    draftBillTotal = Math.max(0, parseFloat(billInput.value) || 0);
    draft.basePercent = Math.min(100, Math.max(0, parseFloat(basePctInput.value) || 0));
    draft.baseAmount = Math.max(0, parseFloat(baseAmtInput.value) || 0);

    dynamicBox.classList.toggle("opacity-75", !draft.enabled);
    syncToggleBtnUI();
    syncBaseModeUI();

    const result = calculateElectricSplit(draftBillTotal, draft, MEMBERS, state.monthKey);

    const baseBadge = body.querySelector("#elBaseSummaryBadge");
    const poolText = body.querySelector("#elPoolBreakdownText");
    if (baseBadge) baseBadge.textContent = `${formatBaht(result.sharedBaseTotal)} (${result.effectiveBasePercent}%)`;
    if (poolText) {
      const perBase = MEMBERS.length > 0 ? Math.round((result.sharedBaseTotal / MEMBERS.length) * 100) / 100 : 0;
      poolText.innerHTML = result.allWeightsZero && result.enabled
        ? `⚠️ Weight ทุกคนเป็น 0 ระบบจะหารส่วนแปรผัน (${formatBaht(result.variableTotal)}) เท่ากันอัตโนมัติ`
        : `🔵 ฐานส่วนกลาง <strong>${formatBaht(result.sharedBaseTotal)}</strong> (~${formatBaht(perBase)}/คน) • 🟠 ส่วนแปรผัน <strong>${formatBaht(result.variableTotal)}</strong> (Weight รวม ${result.totalWeight})`;
    }

    result.shares.forEach((sh) => {
      const amtEl = membersListEl.querySelector(`[data-el-member-amt="${sh.memberId}"]`);
      const subEl = membersListEl.querySelector(`[data-el-member-sub="${sh.memberId}"]`);
      const deltaEl = membersListEl.querySelector(`[data-el-member-delta="${sh.memberId}"]`);
      if (amtEl) amtEl.textContent = formatBaht(sh.amount);
      if (subEl) {
        const satangTag = sh.roundingSatangApplied > 0 ? " • ปัด +0.01฿" : "";
        subEl.textContent = result.enabled
          ? `ฐาน ${formatBaht(sh.baseAmount)} + แปรผัน ${formatBaht(sh.variableAmount)} (${sh.percentOfBill}%)${satangTag}`
          : `หารเท่ากัน (${sh.percentOfBill}%)${satangTag}`;
      }
      if (deltaEl) {
        const diff = Math.round((sh.amount - result.equalShare) * 100) / 100;
        if (!result.enabled || Math.abs(diff) < 0.01) {
          deltaEl.textContent = "เท่าค่าเฉลี่ย";
          deltaEl.className = "text-[9px] font-bold t-muted";
        } else if (diff > 0) {
          deltaEl.textContent = `+${formatBaht(diff)} จากหารเท่า`;
          deltaEl.className = "text-[9px] font-bold t-warning";
        } else {
          deltaEl.textContent = `-${formatBaht(Math.abs(diff))} จากหารเท่า`;
          deltaEl.className = "text-[9px] font-bold t-success";
        }
      }
    });

    summaryBox.innerHTML = `
      <div class="flex items-center justify-between text-xs">
        <span class="t-muted">โหมดเดือน ${state.monthKey}:</span>
        <strong class="${result.enabled ? "t-warning" : "t-muted"}">${result.enabled ? "⚡ Dynamic (Weight)" : "⚖️ หารเท่ากัน"}</strong>
      </div>
      <div class="flex items-center justify-between text-xs">
        <span class="t-muted">ยอดบิลจริง vs ผลรวมรายบุคคล:</span>
        <strong class="t-main">${formatBaht(result.totalBill)} = ${formatBaht(result.sumAllocated)}</strong>
      </div>
      <div class="text-[11px] font-extrabold t-success pt-1 border-t" style="border-color: var(--card-border);">
        ${result.isExactMatch ? "✅ ปัดเศษสตางค์ลงตัวตรงบิลจริง 100% (คลาดเคลื่อน 0.00 ฿)" : "⚠️ ยอดไม่ตรง กรุณาตรวจสอบ"}
      </div>`;
  };

  enabledToggleBtn.addEventListener("click", () => {
    playMicroSound("tap");
    enabledCb.checked = !enabledCb.checked;
    refreshPreview();
  });
  enabledCb.addEventListener("change", () => { playMicroSound("tap"); refreshPreview(); });
  [billInput, basePctInput, baseAmtInput].forEach((inp) => inp.addEventListener("focus", () => inp.select()));
  billInput.addEventListener("input", refreshPreview);
  basePctInput.addEventListener("input", () => { ensureDynamicEnabled(); refreshPreview(); });
  baseAmtInput.addEventListener("input", () => { ensureDynamicEnabled(); refreshPreview(); });

  baseModePctBtn.addEventListener("click", () => { playMicroSound("tap"); ensureDynamicEnabled(); draft.baseMode = "percent"; refreshPreview(); });
  baseModeAmtBtn.addEventListener("click", () => { playMicroSound("tap"); ensureDynamicEnabled(); draft.baseMode = "amount"; refreshPreview(); });

  body.querySelectorAll("[data-el-pct-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playMicroSound("tap");
      ensureDynamicEnabled();
      const val = Number(btn.getAttribute("data-el-pct-preset"));
      draft.baseMode = "percent";
      draft.basePercent = val;
      basePctInput.value = val;
      refreshPreview();
    });
  });

  body.querySelector("#elResetWeightsBtn")?.addEventListener("click", () => {
    playMicroSound("tap");
    MEMBERS.forEach((m) => { draft.weights[m.id] = 1; });
    renderMemberWeightCards();
    refreshPreview();
    showIsland("รีเซ็ต Weight ทุกคนเป็น ×1 แล้ว", "↺");
  });

  body.querySelector("#elCopyPrevBtn")?.addEventListener("click", async () => {
    playMicroSound("tap");
    try {
      const prevCfg = await getMonthElectricConfig(prevMonthKey);
      if (!prevCfg) {
        return showIsland(`ไม่พบการตั้งค่าค่าไฟของเดือน ${prevMonthKey}`, "ℹ️");
      }
      draft.enabled = prevCfg.enabled;
      draft.baseMode = prevCfg.baseMode;
      draft.basePercent = prevCfg.basePercent;
      draft.baseAmount = prevCfg.baseAmount;
      MEMBERS.forEach((m) => {
        draft.weights[m.id] = prevCfg.weights[m.id] ?? 1;
        draft.notes[m.id] = prevCfg.notes[m.id] || "";
      });
      enabledCb.checked = draft.enabled;
      basePctInput.value = draft.basePercent;
      baseAmtInput.value = draft.baseAmount;
      renderMemberWeightCards();
      refreshPreview();
      showIsland(`ดึงการตั้งค่าค่าไฟจากเดือน ${prevMonthKey} เรียบร้อย`, "📥");
    } catch (_) {
      showIsland("ไม่สามารถดึงข้อมูลเดือนก่อนได้", "⚠️");
    }
  });

  body.querySelector("#elSaveConfigBtn").addEventListener("click", async () => {
    const nextConfig = normalizeElectricConfig(
      { ...draft, monthKey: state.monthKey, updatedAt: new Date().toISOString() },
      MEMBERS,
      state.monthKey
    );
    const nextElectricBill = Math.max(0, Math.round((parseFloat(billInput.value) || 0) * 100) / 100);
    const patch = { electricConfig: nextConfig };
    if (Math.abs(nextElectricBill - curElectricBill) >= 0.005) {
      patch.bills = { ...(state.monthData?.bills || {}), electric: nextElectricBill };
    }
    playMicroSound("success");
    closeSheet();
    try {
      await updateMonthField(state.monthKey, patch);
      showIsland(
        nextConfig.enabled
          ? `บันทึกค่าไฟ Dynamic เดือน ${state.monthKey} แล้ว`
          : `บันทึกปิดโหมดค่าไฟ Dynamic เดือน ${state.monthKey} แล้ว`,
        "⚡"
      );
    } catch (err) {
      console.error("save electric config failed:", err);
      showIsland("บันทึกการตั้งค่าค่าไฟไม่สำเร็จ กรุณาลองใหม่", "⚠️");
    }
  });

  renderMemberWeightCards();
  refreshPreview();
}

function openAchievementsSheet() {
  playMicroSound("tap");
  const stats = getMemberStats();
  const unlocked = getUnlockedAchievementIds();
  const subCount = ACHIEVEMENTS.filter((a) => !a.isMeta && unlocked.includes(a.id)).length;
  openSheet(
    "🏆 ความสำเร็จ & รางวัลปลดล็อก Cosmetic",
    ACHIEVEMENTS.map((a) => {
      const done = unlocked.includes(a.id);
      const [cur, target] = a.progress(stats, subCount);
      const pct = Math.min(100, Math.round((cur / Math.max(1, target)) * 100));
      return `<div class="apple-sub rounded-2xl p-3 space-y-2 border" style="border-color:${done ? "var(--success)" : "var(--card-border)"};"><div class="flex items-start justify-between gap-2"><div class="flex items-center gap-2.5 min-w-0"><span class="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0" style="background:var(--accent-soft);">${done ? a.icon : "🔒"}</span><div class="min-w-0"><div class="flex items-center gap-1.5 flex-wrap"><span class="text-xs font-bold t-main">${a.title}</span><span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="${RARITY_STYLES[a.rarity]}">${a.rarity}</span></div><div class="text-[10px] t-muted mt-0.5">${a.desc}</div></div></div><span class="text-[11px] font-extrabold flex-shrink-0 ${done ? "t-success" : "t-accent"}">${cur}/${target}</span></div><div class="w-full h-1.5 rounded-full overflow-hidden" style="background: var(--track-bg);"><div class="h-full rounded-full transition-all duration-500" style="width:${pct}%; background:${done ? "var(--success)" : "linear-gradient(90deg, var(--accent), var(--accent-2))"};"></div></div><div class="text-[10px] font-semibold t-accent">🎁 รางวัล: ${a.reward}</div></div>`;
    }).join(""),
    `ปลดล็อกแล้ว ${unlocked.length} / ${ACHIEVEMENTS.length} รางวัล • สลิปสะสม ${stats.totalSlips} ใบ`
  );
}

// ==========================================================================
// 10. SPOTLIGHT TOUR, NAVIGATION & BOOTSTRAP
// ==========================================================================
const TOUR_STEPS = [
  { target: "#btnMemberPill", title: "👤 สลับตัวตนสมาชิก", desc: "แตะที่นี่เพื่อเปลี่ยนชื่อ ระบบจะจำตัวตนและธีมแยกเฉพาะเครื่องนี้" },
  { target: "#btnQuickSurface", title: "💧 สลับพื้นผิวทันใจ", desc: "สลับพื้นผิวที่ปลดล็อกแล้วได้ทันที" },
  { target: "#btnThemes", title: "🎨 Cosmetic Studio", desc: "แต่ละธีมย่อยมีภารกิจปลดล็อกเฉพาะตัว พร้อม Surface & FX ตามความ Rare" },
  { target: "#bottomDock", title: "📱 แถบเมนูลอย 6 แท็บ", desc: "ครบทั้งหน้าหลัก บิลบ้าน กองกลาง น้ำมัน บัญชีจริง (Krungthai NEXT) และตั้งค่า" }
];
let tourIdx = 0;

function startTour() { tourIdx = 0; document.getElementById("tourOverlay").classList.remove("hidden"); renderTourStep(); }
function endTour() { document.getElementById("tourOverlay").classList.add("hidden"); }
function renderTourStep() {
  const step = TOUR_STEPS[tourIdx];
  const el = document.querySelector(step.target);
  const cutout = document.getElementById("tourCutout");
  const card = document.getElementById("tourCardFloating");
  document.getElementById("tourStepBadge").textContent = `ขั้นตอน ${tourIdx + 1} / ${TOUR_STEPS.length}`;
  document.getElementById("tourTitle").textContent = step.title;
  document.getElementById("tourDesc").textContent = step.desc;
  document.getElementById("tourPrevBtn").classList.toggle("hidden", tourIdx === 0);
  document.getElementById("tourNextBtn").textContent = tourIdx === TOUR_STEPS.length - 1 ? "เริ่มใช้งาน! ✨" : "ถัดไป ›";
  if (el) {
    const r = el.getBoundingClientRect();
    cutout.style.top = `${r.top - 6}px`; cutout.style.left = `${r.left - 6}px`;
    cutout.style.width = `${r.width + 12}px`; cutout.style.height = `${r.height + 12}px`;
    card.style.top = window.innerHeight - r.bottom > 210 ? `${r.bottom + 20}px` : `${Math.max(18, r.top - 185)}px`;
  }
}

function syncDockPill(tab = state.currentTab, instant = false) {
  const dockTrack = document.getElementById("bottomDock");
  const dockPill = document.getElementById("dockActivePill");
  const targetBtn = document.getElementById(`dock-${tab}`);
  if (dockTrack && dockPill && targetBtn) {
    animateSplitPill(dockPill, dockTrack, targetBtn, { instant });
  }
}

function switchTab(tab, { instant = false } = {}) {
  if (!instant) playMicroSound("tap");
  state.currentTab = tab;
  ["home", "bills", "fund", "fuel", "bank", "more"].forEach((t) => {
    document.getElementById(`view-${t}`)?.classList.toggle("hidden", t !== tab);
    const dock = document.getElementById(`dock-${t}`);
    if (dock) {
      dock.style.background = "transparent";
      dock.style.color = t === tab ? "var(--accent)" : "var(--text-sub)";
    }
  });
  syncDockPill(tab, instant);
  if (tab === "fund") {
    const defWk = getDefaultWeekForMonth(state.monthKey);
    state.activeFundWeek = defWk;
    state.prevFundWeek = defWk;
    renderFundTab();
  } else if (tab === "fuel") {
    const defWk = getDefaultWeekForMonth(state.monthKey);
    state.activeFuelWeek = defWk;
    state.prevFuelWeek = defWk;
    renderFuelTab();
  } else if (tab === "more") {
    renderMoreTab();
  }
  syncCardEffects();
  if (!instant) {
    animateListCascade(document.getElementById(`view-${tab}`));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

async function bindMonthSubscription() {
  if (typeof state.unsubMonth === "function") state.unsubMonth();
  state.monthKey = getCurrentMonthKey(state.monthOffset);
  const defWk = getDefaultWeekForMonth(state.monthKey);
  state.activeFundWeek = defWk;
  state.prevFundWeek = defWk;
  state.activeFuelWeek = defWk;
  state.prevFuelWeek = defWk;
  renderDateAndMonth();
  state.unsubMonth = await subscribeMonthData(state.monthKey, (data) => {
    state.monthData = data;
    renderAllViews();
  });
}

function bindEvents() {
  const selectFundSubTab = (ft) => {
    if (!ft) return;
    playMicroSound("tap");
    state.fundTab = ft;
    if (state.fundTab === "weekly") {
      const defWk = getDefaultWeekForMonth(state.monthKey);
      state.activeFundWeek = defWk;
      state.prevFundWeek = defWk;
    }
    renderFundTab();
    animateListCascade(document.getElementById(`fundView-${state.fundTab}`));
  };

  document.querySelectorAll("#bottomDock [data-tab]").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab"))));
  document.querySelectorAll("#view-fund [data-fund-tab]").forEach((btn) => btn.addEventListener("click", () => selectFundSubTab(btn.getAttribute("data-fund-tab"))));

  // Finger-following drag + velocity snap on Bottom Dock and Fund 3-way tab bar (#motion=bottom-sheet-drag)
  initDraggableTabBar(
    document.getElementById("bottomDock"),
    document.getElementById("dockActivePill"),
    "[data-tab]",
    (btn) => {
      const targetTab = btn.getAttribute("data-tab");
      if (targetTab && targetTab !== state.currentTab) switchTab(targetTab);
    }
  );
  const fundSegPill = document.getElementById("fundSegPill");
  if (fundSegPill?.parentElement) {
    initDraggableTabBar(
      fundSegPill.parentElement,
      fundSegPill,
      "[data-fund-tab]",
      (btn) => {
        const ft = btn.getAttribute("data-fund-tab");
        if (ft && ft !== state.fundTab) selectFundSubTab(ft);
      }
    );
  }

  initSpringSheetGestures(
    document.getElementById("sheetBackdrop"),
    document.getElementById("sheetPanel"),
    document.getElementById("sheetHandleArea"),
    closeSheet
  );
  window.addEventListener("resize", () => syncDockPill(state.currentTab, true));

  document.getElementById("btnMemberPill")?.addEventListener("click", () => openIdentityModal(false));
  document.getElementById("moreIdentityBtn")?.addEventListener("click", () => openIdentityModal(false));
  document.getElementById("identityCloseBtn")?.addEventListener("click", () => document.getElementById("identityModal").classList.add("hidden"));
  document.getElementById("identityModal")?.addEventListener("click", (e) => { if (e.target === e.currentTarget && e.currentTarget.dataset.mandatory !== "1") e.currentTarget.classList.add("hidden"); });

  document.getElementById("btnModeToggle")?.addEventListener("click", () => { const p = getUserPrefs(); p.mode = p.mode === "dark" ? "light" : "dark"; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); });
  document.getElementById("btnQuickSurface")?.addEventListener("click", () => {
    const unlockedSurfaces = SURFACE_OPTIONS.filter((s) => isCosmeticUnlocked(s.reqAch));
    if (unlockedSurfaces.length <= 1) { playMicroSound("alert"); return showIsland("ทำรางวัลความสำเร็จเพื่อปลดล็อกพื้นผิวพิเศษเพิ่ม!", "🔒"); }
    const p = getUserPrefs();
    const idx = unlockedSurfaces.findIndex((s) => s.id === p.surface);
    const next = unlockedSurfaces[(idx + 1) % unlockedSurfaces.length] || unlockedSurfaces[0];
    p.surface = next.id; saveUserPrefs(p); playMicroSound("tap"); applyAppearance();
    showIsland(`เปลี่ยนพื้นผิวเป็น ${next.name}`, next.icon);
  });

  [document.getElementById("btnThemes"), document.getElementById("headerSurfacePill"), document.getElementById("homeActiveFxBadge"), document.getElementById("homeAvatarWrap"), document.getElementById("moreStudioBtn")].forEach((el) => el?.addEventListener("click", () => openCosmeticSheet()));
  [document.getElementById("btnOpenAchFromHome"), document.getElementById("moreAchBtn")].forEach((el) => el?.addEventListener("click", openAchievementsSheet));
  [document.getElementById("btnGuide"), document.getElementById("moreTourBtn")].forEach((el) => el?.addEventListener("click", startTour));

  // Consolidated House & Finance Settings (in Settings tab)
  document.getElementById("moreEditBillsBtn")?.addEventListener("click", openEditBillsSheet);
  document.getElementById("moreElectricBtn")?.addEventListener("click", openElectricConfigSheet);
  document.getElementById("moreRolloverBtn")?.addEventListener("click", openInternetRolloverSheet);
  document.getElementById("moreFundRateBtn")?.addEventListener("click", openEditFundRateSheet);
  document.getElementById("moreFuelConfigBtn")?.addEventListener("click", () => openFuelConfigHubSheet(getDefaultWeekForMonth(state.monthKey)));
  document.getElementById("moreBankInfoBtn")?.addEventListener("click", openEditBankInfoSheet);
  document.getElementById("moreRoutineBtn")?.addEventListener("click", openDutySettingsSheet);

  document.getElementById("homeTileBills")?.addEventListener("click", () => switchTab("bills"));
  document.getElementById("homeTileFuel")?.addEventListener("click", () => switchTab("fuel"));
  document.getElementById("openPaySheetBtn")?.addEventListener("click", () => openHousePaySheet(state.currentUserId));
  document.getElementById("toggleBillBreakdownBtn")?.addEventListener("click", () => {
    state.billsExpanded = !state.billsExpanded;
    document.getElementById("billBreakdownList").classList.toggle("hidden", !state.billsExpanded);
    document.getElementById("billBreakdownArrow").style.transform = state.billsExpanded ? "rotate(180deg)" : "rotate(0deg)";
  });

  const toggleSound = () => {
    const next = !isSoundEnabled(); setSoundEnabled(next);
    document.getElementById("btnSoundToggle").textContent = next ? "🔊" : "🔇";
    document.getElementById("moreSoundBtn").textContent = next ? "เปิดอยู่" : "ปิดเสียง";
    showIsland(next ? "เปิดเสียงตอบสนองแล้ว" : "ปิดเสียงแล้ว", next ? "🔊" : "🔇");
  };
  document.getElementById("btnSoundToggle")?.addEventListener("click", toggleSound);
  document.getElementById("moreSoundBtn")?.addEventListener("click", toggleSound);

  const toggleLite = () => {
    const p = getUserPrefs(); p.liteMode = !p.liteMode; saveUserPrefs(p); applyAppearance();
    showIsland(p.liteMode ? "เปิดโหมดประหยัดพลังงาน" : "ปิดโหมดประหยัดพลังงาน", "🔋");
  };
  document.getElementById("btnLiteToggle")?.addEventListener("click", toggleLite);
  document.getElementById("moreLiteBtn")?.addEventListener("click", toggleLite);

  document.getElementById("moreSplashBtn")?.addEventListener("click", () => { const sp = document.getElementById("splashScreen"); sp.classList.remove("hide"); setTimeout(() => sp.classList.add("hide"), 950); });
  document.getElementById("prevMonthBtn")?.addEventListener("click", async () => { state.monthOffset -= 1; await bindMonthSubscription(); });
  document.getElementById("nextMonthBtn")?.addEventListener("click", async () => { state.monthOffset += 1; await bindMonthSubscription(); });
  document.getElementById("closeSheetBtn")?.addEventListener("click", closeSheet);
  document.getElementById("sheetBackdrop")?.addEventListener("click", (e) => { if (e.target === e.currentTarget) closeSheet(); });
  document.getElementById("tourSkipBtn")?.addEventListener("click", endTour);
  document.getElementById("tourPrevBtn")?.addEventListener("click", () => { tourIdx = Math.max(0, tourIdx - 1); renderTourStep(); });
  document.getElementById("tourNextBtn")?.addEventListener("click", () => { if (tourIdx >= TOUR_STEPS.length - 1) endTour(); else { tourIdx += 1; renderTourStep(); } });
}

async function bootstrap() {
  initFxCanvas();
  bindEvents();
  applyAppearance();
  switchTab("home", { instant: true });
  requestAnimationFrame(() => syncDockPill(state.currentTab, true));

  state.unsubGlobal = await subscribeHouseGlobal((gData) => {
    state.globalData = gData;
    applyAppearance();
  });

  state.unsubAllMonths = await subscribeAllMonthsData((monthsMap) => {
    state.allMonthsData = monthsMap || {};
    if (state.monthData) renderAllViews();
    else renderBankTab();
  });

  await bindMonthSubscription();

  const bar = document.getElementById("splashBar");
  if (bar) bar.style.width = "100%";
  document.getElementById("splashMeta").textContent = "ซิงก์ข้อมูลพร้อมใช้งาน";

  setTimeout(() => {
    document.getElementById("splashScreen")?.classList.add("hide");
    syncDockPill(state.currentTab, true);
    animateListCascade(document.getElementById(`view-${state.currentTab}`));
    if (state.needsFirstTimeIdentity) openIdentityModal(true);
  }, 550);
}

bootstrap();
