// js/app.js — Ultimate Edition UI + Demo Bill Split/Lump Pay + Auto Deposit-Driven Weekly Fund + Full Slip History
import {
  MEMBERS,
  subscribeMonthData,
  subscribeHouseGlobal,
  updateMonthField,
  updateGlobalField,
  HOUSE_PROMPTPAY_ID
} from "./firebase.js";
import {
  BILL_CATEGORIES,
  DAY_NAMES_TH,
  DAY_FULL_TH,
  formatBaht,
  calculateBillsSummary,
  calculateFuelSummary,
  calculateSettlementPlan,
  getOrderedRoutines
} from "./finance.js";
import {
  compressSlipImage,
  uploadSlipToImgBB,
  scanSlipAmount,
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

// ==========================================================================
// 1. ULTIMATE EDITION THEME CATALOG & COSMETIC UNLOCK CONDITIONS
// ==========================================================================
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
    light: makePalette("light", { bgBase: "#f2f4f8", bgGrad: "linear-gradient(165deg, #eef2f9 0%, #f8fafc 55%, #e8eef7 100%)", accent: "#007aff", accent2: "#32ade6", fuelTop: "#60a5fa", fuelMid: "#007aff", fuelBot: "#1d4ed8", preview: ["#f8fafc", "#007aff"] }),
    dark: makePalette("dark", { bgBase: "#09090b", bgGrad: "linear-gradient(160deg, #09090b 0%, #141418 55%, #09090b 100%)", cardBg: "rgba(28, 28, 32, 0.82)", cardSolid: "#1c1c20", glassBar: "rgba(18, 18, 22, 0.84)", accent: "#0a84ff", accent2: "#64d2ff", accentText: "#ffffff", fuelTop: "#64d2ff", fuelMid: "#0a84ff", fuelBot: "#0040dd", preview: ["#18181b", "#0a84ff"] })
  },
  {
    id: "emerald", name: "Minimal Emerald", tier: "normal", tierLabel: "Normal", icon: "🌿",
    light: makePalette("light", { bgBase: "#f3f7f5", bgGrad: "linear-gradient(165deg, #eef6f2 0%, #fafcfb 55%, #e7f1ec 100%)", accent: "#059669", accent2: "#10b981", fuelTop: "#34d399", fuelMid: "#059669", fuelBot: "#047857", preview: ["#f0fdf4", "#059669"] }),
    dark: makePalette("dark", { bgBase: "#0b100e", bgGrad: "linear-gradient(160deg, #090e0c 0%, #131c18 55%, #0b100e 100%)", cardBg: "rgba(20, 30, 26, 0.82)", cardSolid: "#141e1a", glassBar: "rgba(12, 18, 15, 0.84)", accent: "#10b981", accent2: "#34d399", accentText: "#032016", fuelTop: "#6ee7b7", fuelMid: "#10b981", fuelBot: "#047857", preview: ["#141e1a", "#10b981"] })
  },
  {
    id: "matcha", name: "Matcha Zen", tier: "premium", tierLabel: "Premium", icon: "🍵",
    light: makePalette("light", { bgBase: "#f1f7f0", bgGrad: "radial-gradient(circle at 18% 12%, rgba(52,211,153,0.22), transparent 46%), linear-gradient(165deg, #edf6ec 0%, #f8fbf7 60%, #e4f2e3 100%)", cardBorder: "rgba(5, 150, 105, 0.18)", textMain: "#0f291e", textSub: "#3f6254", accent: "#15803d", accent2: "#4d7c0f", fuelTop: "#84cc16", fuelMid: "#16a34a", fuelBot: "#15803d", preview: ["#ecfccb", "#15803d"] }),
    dark: makePalette("dark", { bgBase: "#0c1914", bgGrad: "radial-gradient(circle at 20% 10%, rgba(16,185,129,0.28), transparent 46%), linear-gradient(160deg, #08130f 0%, #11241c 55%, #0a1712 100%)", cardBg: "rgba(18, 38, 30, 0.74)", cardSolid: "#12261e", cardBorder: "rgba(110, 231, 183, 0.22)", glassBar: "rgba(11, 24, 19, 0.80)", textMain: "#ecfdf5", textSub: "#86efac", accent: "#34d399", accent2: "#a3e635", accentText: "#052e16", fuelTop: "#a3e635", fuelMid: "#10b981", fuelBot: "#047857", preview: ["#12261e", "#34d399"] })
  },
  {
    id: "sunset", name: "Sunset Peach", tier: "premium", tierLabel: "Premium", icon: "🍑",
    light: makePalette("light", { bgBase: "#fff5f0", bgGrad: "radial-gradient(circle at 20% 12%, rgba(251,146,60,0.24), transparent 48%), linear-gradient(165deg, #fff1ea 0%, #fffaf7 60%, #ffe8df 100%)", cardBorder: "rgba(234, 88, 12, 0.18)", textMain: "#3b170b", textSub: "#8c4a32", accent: "#ea580c", accent2: "#db2777", fuelTop: "#fb923c", fuelMid: "#ea580c", fuelBot: "#c2410c", preview: ["#ffedd5", "#ea580c"] }),
    dark: makePalette("dark", { bgBase: "#1f1116", bgGrad: "radial-gradient(circle at 18% 12%, rgba(251,146,60,0.30), transparent 46%), linear-gradient(160deg, #190c11 0%, #2a151c 55%, #1c0f15 100%)", cardBg: "rgba(45, 22, 30, 0.76)", cardSolid: "#2d161e", cardBorder: "rgba(253, 186, 116, 0.24)", glassBar: "rgba(30, 14, 20, 0.80)", textMain: "#fff7ed", textSub: "#fdba74", accent: "#fb923c", accent2: "#f472b6", accentText: "#2a0f05", fuelTop: "#fde047", fuelMid: "#fb923c", fuelBot: "#ea580c", preview: ["#2d161e", "#fb923c"] })
  },
  {
    id: "ocean", name: "Deep Ocean", tier: "premium", tierLabel: "Premium", icon: "🌊",
    light: makePalette("light", { bgBase: "#eef7fc", bgGrad: "radial-gradient(circle at 18% 12%, rgba(14,165,233,0.22), transparent 48%), linear-gradient(165deg, #e6f4fc 0%, #f5fbff 60%, #dff0fa 100%)", cardBorder: "rgba(2, 132, 199, 0.18)", textMain: "#082f49", textSub: "#3b6d8c", accent: "#0284c7", accent2: "#0d9488", fuelTop: "#38bdf8", fuelMid: "#0284c7", fuelBot: "#0369a1", preview: ["#e0f2fe", "#0284c7"] }),
    dark: makePalette("dark", { bgBase: "#061322", bgGrad: "radial-gradient(circle at 18% 12%, rgba(14,165,233,0.32), transparent 46%), linear-gradient(160deg, #040c18 0%, #091d36 55%, #061322 100%)", cardBg: "rgba(13, 31, 56, 0.74)", cardSolid: "#0d1f38", cardBorder: "rgba(125, 211, 252, 0.22)", glassBar: "rgba(8, 21, 39, 0.78)", textMain: "#f0f9ff", textSub: "#93c5fd", accent: "#38bdf8", accent2: "#2dd4bf", accentText: "#041322", fuelTop: "#7dd3fc", fuelMid: "#0ea5e9", fuelBot: "#0369a1", preview: ["#0d1f38", "#38bdf8"] })
  },
  {
    id: "sakura", name: "Sakura Blossom", tier: "pro", tierLabel: "Pro", icon: "🌸",
    light: makePalette("light", { bgBase: "#fff2f7", bgGrad: "radial-gradient(circle at 18% 14%, rgba(244,114,182,0.24), transparent 48%), linear-gradient(165deg, #ffeaf2 0%, #fff8fb 60%, #ffe0ec 100%)", cardBorder: "rgba(219, 39, 119, 0.18)", textMain: "#4a0d2a", textSub: "#9d436b", accent: "#db2777", accent2: "#f472b6", fuelTop: "#f9a8d4", fuelMid: "#ec4899", fuelBot: "#be185d", preview: ["#fce7f3", "#db2777"] }),
    dark: makePalette("dark", { bgBase: "#1f0d19", bgGrad: "radial-gradient(circle at 15% 15%, rgba(244,114,182,0.34), transparent 48%), linear-gradient(160deg, #190a14 0%, #2d1224 55%, #1d0c17 100%)", cardBg: "rgba(46, 19, 38, 0.74)", cardSolid: "#2e1326", cardBorder: "rgba(249, 168, 212, 0.28)", glassBar: "rgba(34, 13, 27, 0.82)", textMain: "#fdf2f8", textSub: "#f9a8d4", accent: "#f472b6", accent2: "#fbcfe8", accentText: "#3b0724", fuelTop: "#fbcfe8", fuelMid: "#f472b6", fuelBot: "#be185d", preview: ["#2e1326", "#f472b6"] })
  },
  {
    id: "aurora", name: "Midnight Aurora", tier: "pro", tierLabel: "Pro", icon: "🌌",
    light: makePalette("light", { bgBase: "#eef8f6", bgGrad: "radial-gradient(circle at 20% 15%, rgba(16,185,129,0.22), transparent 45%), radial-gradient(circle at 82% 20%, rgba(99,102,241,0.20), transparent 46%), linear-gradient(165deg, #e8f7f3 0%, #f5f9ff 60%, #e6eefc 100%)", cardBorder: "rgba(79, 70, 229, 0.18)", accent: "#0d9488", accent2: "#4f46e5", fuelTop: "#2dd4bf", fuelMid: "#0d9488", fuelBot: "#4338ca", preview: ["#ccfbf1", "#4f46e5"] }),
    dark: makePalette("dark", { bgBase: "#070d1f", bgGrad: "radial-gradient(circle at 20% 18%, rgba(52,211,153,0.26), transparent 45%), radial-gradient(circle at 82% 24%, rgba(139,92,246,0.30), transparent 48%), linear-gradient(165deg, #050a17 0%, #0d1633 55%, #070d1f 100%)", cardBg: "rgba(15, 24, 52, 0.74)", cardSolid: "#0f1834", cardBorder: "rgba(129, 140, 248, 0.28)", glassBar: "rgba(9, 15, 36, 0.82)", textMain: "#eef2ff", textSub: "#a5b4fc", accent: "#34d399", accent2: "#818cf8", accentText: "#041d16", fuelTop: "#34d399", fuelMid: "#06b6d4", fuelBot: "#4f46e5", preview: ["#0f1834", "#34d399"] })
  },
  {
    id: "lavender", name: "Lavender Dream", tier: "pro", tierLabel: "Pro", icon: "💜",
    light: makePalette("light", { bgBase: "#f6f2ff", bgGrad: "radial-gradient(circle at 22% 14%, rgba(168,85,247,0.20), transparent 48%), linear-gradient(165deg, #f3ecff 0%, #faf8ff 60%, #ebe3ff 100%)", cardBorder: "rgba(147, 51, 234, 0.18)", textMain: "#2e1065", textSub: "#6b4d9a", accent: "#7c3aed", accent2: "#a855f7", fuelTop: "#c084fc", fuelMid: "#7c3aed", fuelBot: "#5b21b6", preview: ["#f3e8ff", "#7c3aed"] }),
    dark: makePalette("dark", { bgBase: "#150e26", bgGrad: "radial-gradient(circle at 22% 14%, rgba(192,132,252,0.30), transparent 46%), linear-gradient(160deg, #100a1f 0%, #20153a 55%, #150e26 100%)", cardBg: "rgba(34, 22, 60, 0.76)", cardSolid: "#22163c", cardBorder: "rgba(216, 180, 254, 0.26)", glassBar: "rgba(22, 14, 40, 0.82)", textMain: "#faf5ff", textSub: "#d8b4fe", accent: "#c084fc", accent2: "#818cf8", accentText: "#200a36", fuelTop: "#e9d5ff", fuelMid: "#a855f7", fuelBot: "#6d28d9", preview: ["#22163c", "#c084fc"] })
  },
  {
    id: "golden", name: "Golden Hour", tier: "pro", tierLabel: "Pro", icon: "🌅",
    light: makePalette("light", { bgBase: "#fef9ee", bgGrad: "radial-gradient(circle at 20% 12%, rgba(245,158,11,0.24), transparent 48%), linear-gradient(165deg, #fef5e0 0%, #fffdf7 60%, #fcecc8 100%)", cardBorder: "rgba(217, 119, 6, 0.20)", textMain: "#422006", textSub: "#854d0e", accent: "#d97706", accent2: "#f59e0b", fuelTop: "#fde047", fuelMid: "#d97706", fuelBot: "#b45309", preview: ["#fef3c7", "#d97706"] }),
    dark: makePalette("dark", { bgBase: "#181108", bgGrad: "radial-gradient(circle at 20% 14%, rgba(245,158,11,0.28), transparent 48%), linear-gradient(160deg, #130d06 0%, #261a0c 55%, #181108 100%)", cardBg: "rgba(38, 26, 12, 0.78)", cardSolid: "#261a0c", cardBorder: "rgba(251, 191, 36, 0.26)", glassBar: "rgba(24, 17, 8, 0.84)", textMain: "#fffbeb", textSub: "#fcd34d", accent: "#fbbf24", accent2: "#f97316", accentText: "#231303", fuelTop: "#fef08a", fuelMid: "#f59e0b", fuelBot: "#b45309", preview: ["#261a0c", "#fbbf24"] })
  },
  {
    id: "cyber", name: "Cyber Neon", tier: "promax", tierLabel: "Pro Max", icon: "⚡",
    light: makePalette("light", { bgBase: "#f0f7ff", bgGrad: "radial-gradient(circle at 18% 12%, rgba(6,182,212,0.18), transparent 46%), radial-gradient(circle at 82% 82%, rgba(236,72,153,0.16), transparent 46%), linear-gradient(165deg, #eef6ff 0%, #f8fbff 60%, #f3eeff 100%)", accent: "#0891b2", accent2: "#db2777", promaxBorder: "linear-gradient(135deg, #06b6d4 0%, #8b5cf6 50%, #ec4899 100%)", fuelTop: "#22d3ee", fuelMid: "#0891b2", fuelBot: "#db2777", preview: ["#ecfeff", "#0891b2"] }),
    dark: makePalette("dark", { bgBase: "#050614", bgGrad: "radial-gradient(circle at 18% 12%, rgba(34,211,238,0.24), transparent 45%), radial-gradient(circle at 84% 80%, rgba(236,72,153,0.24), transparent 48%), linear-gradient(160deg, #040510 0%, #0d0f29 55%, #050614 100%)", cardBg: "rgba(13, 16, 38, 0.88)", cardSolid: "#0d1026", glassBar: "rgba(8, 10, 26, 0.88)", textMain: "#ecfeff", textSub: "#67e8f9", accent: "#22d3ee", accent2: "#ec4899", accentText: "#04131c", promaxBorder: "linear-gradient(135deg, #22d3ee 0%, #a855f7 50%, #ec4899 100%)", fuelTop: "#67e8f9", fuelMid: "#06b6d4", fuelBot: "#ec4899", preview: ["#0d1026", "#22d3ee"] })
  },
  {
    id: "obsidian", name: "Obsidian Gold", tier: "promax", tierLabel: "Pro Max", icon: "👑",
    light: makePalette("light", { bgBase: "#fbf8f1", bgGrad: "radial-gradient(circle at 20% 10%, rgba(217,119,6,0.16), transparent 48%), linear-gradient(165deg, #faf6eb 0%, #fffdf8 60%, #f5ecd9 100%)", cardSolid: "#fffdf9", textMain: "#1c1509", textSub: "#78623e", accent: "#b45309", accent2: "#d97706", promaxBorder: "linear-gradient(135deg, #fde047 0%, #d97706 50%, #92400e 100%)", fuelTop: "#fbbf24", fuelMid: "#d97706", fuelBot: "#92400e", preview: ["#fef3c7", "#b45309"] }),
    dark: makePalette("dark", { bgBase: "#0b0a08", bgGrad: "radial-gradient(circle at 20% 10%, rgba(251,191,36,0.20), transparent 46%), linear-gradient(160deg, #090807 0%, #191510 55%, #0b0a08 100%)", cardBg: "rgba(24, 20, 15, 0.90)", cardSolid: "#18140f", glassBar: "rgba(15, 13, 10, 0.90)", textMain: "#fefce8", textSub: "#fcd34d", accent: "#fbbf24", accent2: "#f59e0b", accentText: "#1c1304", promaxBorder: "linear-gradient(135deg, #fef08a 0%, #f59e0b 45%, #78350f 75%, #fde047 100%)", fuelTop: "#fef08a", fuelMid: "#f59e0b", fuelBot: "#92400e", preview: ["#18140f", "#fbbf24"] })
  },
  {
    id: "prism", name: "Prism Vision", tier: "promax", tierLabel: "Pro Max", icon: "🌈",
    light: makePalette("light", { bgBase: "#f5f4ff", bgGrad: "radial-gradient(circle at 15% 15%, rgba(56,189,248,0.20), transparent 45%), radial-gradient(circle at 85% 20%, rgba(236,72,153,0.18), transparent 45%), linear-gradient(165deg, #f3f2ff 0%, #ffffff 60%, #eff8ff 100%)", textMain: "#120d2e", textSub: "#5b5280", accent: "#7c3aed", accent2: "#0284c7", promaxBorder: "linear-gradient(135deg, #0ea5e9 0%, #8b5cf6 33%, #ec4899 66%, #10b981 100%)", fuelTop: "#38bdf8", fuelMid: "#8b5cf6", fuelBot: "#ec4899", preview: ["#ede9fe", "#7c3aed"] }),
    dark: makePalette("dark", { bgBase: "#0c0a1d", bgGrad: "radial-gradient(circle at 15% 15%, rgba(56,189,248,0.26), transparent 45%), radial-gradient(circle at 85% 20%, rgba(236,72,153,0.24), transparent 45%), linear-gradient(160deg, #0a0818 0%, #161233 55%, #0c0a1d 100%)", cardBg: "rgba(22, 18, 48, 0.88)", cardSolid: "#161230", glassBar: "rgba(14, 11, 32, 0.88)", textMain: "#ffffff", textSub: "#c4b5fd", accent: "#a78bfa", accent2: "#38bdf8", accentText: "#0f0724", promaxBorder: "linear-gradient(135deg, #38bdf8 0%, #a855f7 33%, #ec4899 66%, #34d399 100%)", fuelTop: "#38bdf8", fuelMid: "#a855f7", fuelBot: "#ec4899", preview: ["#161230", "#a78bfa"] })
  },
  {
    id: "christmas", name: "Christmas Frost", tier: "plus", tierLabel: "Plus!", icon: "🎄",
    light: makePalette("light", { bgBase: "#f4fbf7", bgGrad: "radial-gradient(circle at 18% 12%, rgba(239,68,68,0.16), transparent 46%), radial-gradient(circle at 82% 80%, rgba(16,185,129,0.18), transparent 48%), linear-gradient(165deg, #f2fbf6 0%, #ffffff 60%, #fef2f2 100%)", accent: "#dc2626", accent2: "#059669", promaxBorder: "linear-gradient(135deg, #ef4444 0%, #f59e0b 50%, #10b981 100%)", fuelTop: "#fca5a5", fuelMid: "#dc2626", fuelBot: "#059669", preview: ["#fef2f2", "#dc2626"] }),
    dark: makePalette("dark", { bgBase: "#071915", bgGrad: "radial-gradient(circle at 18% 12%, rgba(239,68,68,0.28), transparent 46%), radial-gradient(circle at 82% 80%, rgba(16,185,129,0.28), transparent 50%), linear-gradient(160deg, #051310 0%, #0e2922 55%, #071915 100%)", cardBg: "rgba(14, 38, 32, 0.88)", cardSolid: "#0e2620", glassBar: "rgba(9, 25, 20, 0.88)", textMain: "#fef2f2", textSub: "#a7f3d0", accent: "#ef4444", accent2: "#34d399", accentText: "#ffffff", promaxBorder: "linear-gradient(135deg, #ef4444 0%, #fde047 50%, #10b981 100%)", fuelTop: "#fca5a5", fuelMid: "#ef4444", fuelBot: "#059669", preview: ["#0e2620", "#ef4444"] })
  },
  {
    id: "halloween", name: "Halloween Night", tier: "plus", tierLabel: "Plus!", icon: "🎃",
    light: makePalette("light", { bgBase: "#fff8f1", bgGrad: "radial-gradient(circle at 20% 14%, rgba(249,115,22,0.20), transparent 46%), radial-gradient(circle at 82% 82%, rgba(147,51,234,0.16), transparent 48%), linear-gradient(165deg, #fff5eb 0%, #ffffff 60%, #f5edff 100%)", accent: "#ea580c", accent2: "#7c3aed", promaxBorder: "linear-gradient(135deg, #f97316 0%, #9333ea 60%, #f59e0b 100%)", fuelTop: "#fbbf24", fuelMid: "#ea580c", fuelBot: "#7c3aed", preview: ["#ffedd5", "#ea580c"] }),
    dark: makePalette("dark", { bgBase: "#13091a", bgGrad: "radial-gradient(circle at 20% 14%, rgba(249,115,22,0.30), transparent 46%), radial-gradient(circle at 82% 82%, rgba(147,51,234,0.30), transparent 50%), linear-gradient(160deg, #0d0612 0%, #1f0e2c 55%, #13091a 100%)", cardBg: "rgba(30, 14, 42, 0.88)", cardSolid: "#1e0e2a", glassBar: "rgba(20, 9, 28, 0.88)", textMain: "#fff7ed", textSub: "#fdba74", accent: "#f97316", accent2: "#a855f7", accentText: "#1c0802", promaxBorder: "linear-gradient(135deg, #f97316 0%, #a855f7 60%, #fde047 100%)", fuelTop: "#fde047", fuelMid: "#f97316", fuelBot: "#9333ea", preview: ["#1e0e2a", "#f97316"] })
  },
  {
    id: "lunar", name: "Lunar Gold", tier: "plus", tierLabel: "Plus!", icon: "🏮",
    light: makePalette("light", { bgBase: "#fff6f2", bgGrad: "radial-gradient(circle at 18% 12%, rgba(220,38,38,0.18), transparent 46%), radial-gradient(circle at 82% 82%, rgba(245,158,11,0.20), transparent 48%), linear-gradient(165deg, #fff1eb 0%, #fffdf8 60%, #fef3c7 100%)", accent: "#dc2626", accent2: "#d97706", promaxBorder: "linear-gradient(135deg, #dc2626 0%, #f59e0b 55%, #fde047 100%)", fuelTop: "#fbbf24", fuelMid: "#dc2626", fuelBot: "#991b1b", preview: ["#fee2e2", "#dc2626"] }),
    dark: makePalette("dark", { bgBase: "#1d0708", bgGrad: "radial-gradient(circle at 18% 12%, rgba(239,68,68,0.32), transparent 46%), radial-gradient(circle at 82% 82%, rgba(251,191,36,0.24), transparent 50%), linear-gradient(160deg, #170506 0%, #2e0b0d 55%, #1d0708 100%)", cardBg: "rgba(46, 11, 13, 0.88)", cardSolid: "#2e0b0d", glassBar: "rgba(28, 7, 8, 0.88)", textMain: "#fef2f2", textSub: "#fcd34d", accent: "#fbbf24", accent2: "#ef4444", accentText: "#2b0606", promaxBorder: "linear-gradient(135deg, #ef4444 0%, #fbbf24 50%, #fde047 100%)", fuelTop: "#fde047", fuelMid: "#ef4444", fuelBot: "#991b1b", preview: ["#2e0b0d", "#fbbf24"] })
  },
  {
    id: "songkran", name: "Songkran Splash", tier: "plus", tierLabel: "Plus!", icon: "💦",
    light: makePalette("light", { bgBase: "#ecfeff", bgGrad: "radial-gradient(circle at 18% 12%, rgba(6,182,212,0.24), transparent 46%), radial-gradient(circle at 84% 82%, rgba(250,204,21,0.20), transparent 48%), linear-gradient(165deg, #e0f9fc 0%, #f5feff 60%, #fef9c3 100%)", accent: "#0891b2", accent2: "#eab308", promaxBorder: "linear-gradient(135deg, #06b6d4 0%, #eab308 50%, #ec4899 100%)", fuelTop: "#22d3ee", fuelMid: "#0891b2", fuelBot: "#0284c7", preview: ["#cffafe", "#0891b2"] }),
    dark: makePalette("dark", { bgBase: "#061b29", bgGrad: "radial-gradient(circle at 18% 12%, rgba(6,182,212,0.34), transparent 46%), radial-gradient(circle at 84% 82%, rgba(250,204,21,0.24), transparent 48%), linear-gradient(160deg, #051622 0%, #0b2d42 55%, #061b29 100%)", cardBg: "rgba(11, 42, 62, 0.86)", cardSolid: "#0b2a3e", glassBar: "rgba(6, 26, 40, 0.86)", textMain: "#ecfeff", textSub: "#67e8f9", accent: "#06b6d4", accent2: "#facc15", accentText: "#041d29", promaxBorder: "linear-gradient(135deg, #22d3ee 0%, #facc15 50%, #f472b6 100%)", fuelTop: "#67e8f9", fuelMid: "#06b6d4", fuelBot: "#0284c7", preview: ["#0b2a3e", "#06b6d4"] })
  }
];

const ACHIEVEMENTS = [
  { id: "first_pay", icon: "⚡", title: "นักจ่ายสายไว", desc: "โอนบิลหรือกองกลางอย่างน้อย 1 ครั้ง", reward: "กรอบ ⚡ สายฟ้า + Ambient Glow", check: (s) => s.fastPay >= 1 },
  { id: "full_bills", icon: "🏠", title: "เคลียร์ครบจบในเดือนเดียว", desc: "จ่ายบิลครบทั้ง 4 หมวด (เช่า น้ำ ไฟ เน็ต)", reward: "Cyber Scanline HUD", check: (s) => s.fullBill >= 1 },
  { id: "helper_advance", icon: "💳", title: "ผู้สำรองจ่ายใจป้ำ", desc: "สำรองจ่ายค่าของใช้ให้บ้าน 1 ครั้ง", reward: "กรอบ 👑 ทองคำ + Lantern Ember", check: (s) => s.advanceCount >= 1 },
  { id: "duty_hero", icon: "🧹", title: "ยอดนักเวรประจำบ้าน", desc: "ทำเวรประจำบ้านสำเร็จครบ 2 รอบ", reward: "Ceramic + Frost Rim + กรอบ 🌸", check: (s) => s.dutyDone >= 2 },
  { id: "house_legend", icon: "👑", title: "ตำนานแห่งบ้านพักเรา", desc: "ปลดล็อกรางวัลย่อยครบ 3 รางวัล", reward: "Holographic Foil + กรอบ 🌌 ไซเบอร์", check: (_s, c) => c >= 3 }
];

const SURFACE_OPTIONS = [
  { id: "default", icon: "◻️", name: "Default Glass", desc: "กระจกมาตรฐานตามธีม", reqAch: null },
  { id: "liquid-glass", icon: "💧", name: "Liquid Glass", desc: "กระจกใสหักเหแสง + ขอบสะท้อน", reqAch: null },
  { id: "ceramic", icon: "🧊", name: "Frosted Ceramic", desc: "เซรามิกด้าน 3D นุ่มนวล", reqAch: "duty_hero" },
  { id: "holo", icon: "🪩", name: "Holographic Foil", desc: "ฟอยล์โฮโลแกรมเหลือบรุ้ง", reqAch: "house_legend" }
];

const SHADER_FX_LIST = [
  { key: "spatial", attr: "data-fx-spatial", icon: "🌌", name: "Spatial Depth 3D", desc: "เอียงการ์ด 3 มิติตามปลายนิ้ว", reqAch: null },
  { key: "glow", attr: "data-fx-glow", icon: "✨", name: "Ambient Edge Glow", desc: "แสงเรืองขอบการ์ดตามสีธีม", reqAch: "first_pay" },
  { key: "aura", attr: "data-fx-aura", icon: "🔦", name: "Spotlight Aura", desc: "วงแสงส่องสว่างใต้ปลายนิ้ว", reqAch: null },
  { key: "frost", attr: "data-fx-frost", icon: "❄️", name: "Frost Rim", desc: "ขอบน้ำแข็งเกาะด้านบนการ์ด", reqAch: "duty_hero" },
  { key: "lantern", attr: "data-fx-lantern", icon: "🏮", name: "Lantern Ember", desc: "แสงโคมไฟอุ่นด้านล่างการ์ด", reqAch: "helper_advance" },
  { key: "scanline", attr: "data-fx-scanline", icon: "⚡", name: "Cyber Scanline", desc: "เส้นสแกนดิจิทัล HUD", reqAch: "full_bills" }
];

const AVATAR_FRAMES = [
  { id: "none", name: "มาตรฐาน", cls: "frame-none", badge: "", reqAch: null },
  { id: "lightning", name: "⚡ สายฟ้าโอนไว", cls: "frame-lightning", badge: "⚡", reqAch: "first_pay" },
  { id: "crown", name: "👑 ป๋าเปย์ทองคำ", cls: "frame-crown", badge: "👑", reqAch: "helper_advance" },
  { id: "sakura", name: "🌸 ซากุระเจ้าบ้าน", cls: "frame-sakura", badge: "🌸", reqAch: "duty_hero" },
  { id: "cyber", name: "🌌 ไซเบอร์ฮาโล", cls: "frame-cyber", badge: "🌌", reqAch: "house_legend" }
];

const BILL_COLORS = { rent: "#6366f1", water: "#06b6d4", electric: "#f59e0b", internet: "#10b981" };

// ==========================================================================
// 2. APP STATE & DEPOSIT-DRIVEN WEEKLY FUND CALCULATOR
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

const savedDeviceUserId = localStorage.getItem("sh_user_id");
const hasSavedIdentity = Boolean(savedDeviceUserId && MEMBERS.some((m) => m.id === savedDeviceUserId));

const state = {
  currentUserId: hasSavedIdentity ? savedDeviceUserId : MEMBERS[0].id,
  needsFirstTimeIdentity: !hasSavedIdentity,
  currentTab: "home",
  monthOffset: 0,
  monthKey: getCurrentMonthKey(0),
  monthData: null,
  globalData: null,
  fundTab: "weekly",
  activeFundWeek: 1,
  billsExpanded: false,
  showAllRoutines: false,
  fundChart: null,
  unsubMonth: null,
  unsubGlobal: null
};

// คำนวณยอดโอนเข้ากองกลางรายบุคคลจาก fundDeposits จริงในบัญชี (ไม่ใช้การติ๊กมือ)
function computeDepositDrivenFund(monthData) {
  const rate = Number(monthData?.weeklyTargetPerPerson) || 150;
  const generalDeposits = (monthData?.fundDeposits || []).filter(
    (d) => d && d.purpose !== "settle" && Number(d.amount) > 0
  );

  const byMember = {};
  MEMBERS.forEach((m) => {
    byMember[m.id] = { total: 0, deposits: [] };
  });

  generalDeposits.forEach((d) => {
    if (!byMember[d.memberId]) return;
    byMember[d.memberId].total = Math.round((byMember[d.memberId].total + Number(d.amount)) * 100) / 100;
    byMember[d.memberId].deposits.push(d);
  });

  const totalCollected = Object.values(byMember).reduce((s, x) => s + x.total, 0);

  const getWeekStatus = (memberId, weekNum) => {
    const deposited = byMember[memberId]?.total || 0;
    const neededCumulative = weekNum * rate;
    const isPaid = deposited >= neededCumulative;
    const remainingForWeek = isPaid ? 0 : Math.min(rate, Math.round((neededCumulative - deposited) * 100) / 100);
    const latestSlip = [...(byMember[memberId]?.deposits || [])].reverse().find((x) => x.slipUrl)?.slipUrl || "";
    return { deposited, neededCumulative, isPaid, remainingForWeek, latestSlip };
  };

  return { rate, totalCollected, generalDeposits, byMember, getWeekStatus };
}

function getUserPrefs(userId = state.currentUserId) {
  try {
    const raw = localStorage.getItem(`sh_prefs_v2_${userId}`);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {
    theme: "ocean",
    mode: "dark",
    surface: "liquid-glass",
    forceSurface: true,
    avatarFrame: "none",
    fx: { spatial: false, glow: false, aura: false, frost: false, lantern: false, scanline: false },
    liteMode: false
  };
}

function saveUserPrefs(prefs, userId = state.currentUserId) {
  localStorage.setItem(`sh_prefs_v2_${userId}`, JSON.stringify(prefs));
}

function getActiveMember() {
  return MEMBERS.find((m) => m.id === state.currentUserId) || MEMBERS[0];
}

function getMemberById(id) {
  return MEMBERS.find((m) => m.id === id) || MEMBERS[0];
}

function getUnlockedAchievementIds(userId = state.currentUserId) {
  const stats = state.globalData?.stats?.[userId] || { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 };
  const unlocked = [];
  ACHIEVEMENTS.forEach((a) => {
    if (a.id !== "house_legend" && a.check(stats, unlocked.length)) unlocked.push(a.id);
  });
  if (ACHIEVEMENTS.find((a) => a.id === "house_legend")?.check(stats, unlocked.length)) unlocked.push("house_legend");
  return unlocked;
}

function isCosmeticUnlocked(reqAch, userId = state.currentUserId) {
  if (!reqAch) return true;
  return getUnlockedAchievementIds(userId).includes(reqAch);
}

function getAchTitle(achId) {
  const found = ACHIEVEMENTS.find((a) => a.id === achId);
  return found ? `${found.icon} ${found.title}` : "รางวัลความสำเร็จ";
}

function copyPromptPayId() {
  playMicroSound("tap");
  navigator.clipboard?.writeText(HOUSE_PROMPTPAY_ID).catch(() => {});
  showIsland(`คัดลอกเลขพร้อมเพย์ ${HOUSE_PROMPTPAY_ID} แล้ว`, "📋");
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

  if (prefs.fx?.spatial && rect.width > 0 && rect.height > 0) {
    const rotY = ((px / rect.width) - 0.5) * 7;
    const rotX = -((py / rect.height) - 0.5) * 7;
    card.style.transform = `perspective(700px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(1.012)`;
  }
}

document.addEventListener("pointermove", (e) => {
  const card = e.target.closest(".glass-card, .hero-card");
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
// 4. DYNAMIC ISLAND, BOTTOM SHEET & SLIP VIEWER LIGHTBOX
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
  document.getElementById("sheetTitle").textContent = title;
  const subEl = document.getElementById("sheetSubtitle");
  if (subtitle) {
    subEl.textContent = subtitle;
    subEl.classList.remove("hidden");
  } else {
    subEl.classList.add("hidden");
  }
  document.getElementById("sheetBody").innerHTML = htmlContent;
  backdrop.classList.remove("hidden");
  syncCardEffects();
}

function closeSheet() {
  document.getElementById("sheetBackdrop")?.classList.add("hidden");
}

function openSlipViewer(slipUrl, title = "สลิปโอนเงิน", metaText = "") {
  playMicroSound("tap");
  if (!slipUrl) {
    showIsland("รายการนี้ไม่ได้แนบรูปสลิปไว้", "📄");
    return;
  }
  openSheet(
    `🖼️ ${title}`,
    `
    <div class="space-y-3 text-center">
      ${metaText ? `<div class="text-xs t-muted">${metaText}</div>` : ""}
      <div class="apple-sub rounded-2xl p-2 flex items-center justify-center">
        <img src="${slipUrl}" alt="สลิปโอนเงิน" class="max-h-[60vh] rounded-xl object-contain" />
      </div>
      <a href="${slipUrl}" target="_blank" rel="noopener noreferrer" class="btn-accent inline-block w-full py-2.5 rounded-2xl text-xs font-bold">🔗 เปิดรูปสลิปขนาดเต็ม</a>
    </div>
  `
  );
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
  const themeObj = THEMES.find((t) => t.id === prefs.theme) || THEMES[4];
  const mode = prefs.mode === "light" ? "light" : "dark";
  const pal = themeObj[mode];
  const root = document.documentElement;
  const body = document.body;

  const activeSurfObj = SURFACE_OPTIONS.find((s) => s.id === prefs.surface) || SURFACE_OPTIONS[1];
  const effectiveSurface = isCosmeticUnlocked(activeSurfObj.reqAch) ? activeSurfObj.id : "liquid-glass";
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
  const surf = SURFACE_OPTIONS.find((s) => s.id === effectiveSurface) || SURFACE_OPTIONS[1];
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
    return `
      <button type="button" data-pick-identity="${m.id}" class="apple-sub p-3.5 rounded-2xl flex flex-col items-center gap-2 active:scale-95 transition border-2" style="border-color: ${isSel ? "var(--accent)" : "var(--card-border)"};">
        ${avatarHTML(m.emoji, mPrefs.avatarFrame, "w-12 h-12 text-2xl")}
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
// 7. RENDER ALL 5 TABS
// ==========================================================================
function renderAllViews() {
  renderDateAndMonth();
  renderHomeTab();
  renderBillsTab();
  renderFundTab();
  renderFuelTab();
  renderMoreTab();
  syncCardEffects();
}

function renderDateAndMonth() {
  const now = new Date();
  document.getElementById("todayDateLabel").textContent = `${DAY_FULL_TH[now.getDay()]}ที่ ${now.getDate()} ${formatMonthLabel(getCurrentMonthKey(0))}`;
  const mLabel = formatMonthLabel(state.monthKey);
  document.getElementById("topMonthLabel").textContent = mLabel;
  document.querySelectorAll(".month-inline").forEach((el) => { el.textContent = mLabel; });
}

// --- TAB 1: HOME ---
function renderHomeTab() {
  const routines = state.globalData?.routines || [];
  const ordered = getOrderedRoutines(routines);
  const box = document.getElementById("homeRoutinesList");

  if (ordered.length === 0) {
    box.innerHTML = `<div class="apple-sub rounded-2xl p-4 text-center text-xs t-muted">ยังไม่มีเวรประจำบ้าน กด <strong>⚙️ ตั้งค่าเวร</strong> เพื่อเพิ่มได้เลย</div>`;
  } else {
    const primary = ordered[0];
    const isMine = primary.currentMember.id === state.currentUserId;
    const dayTag = primary.doneThisWeek
      ? "เสร็จแล้วสัปดาห์นี้"
      : primary.isToday
      ? `วันนี้${DAY_FULL_TH[primary.dayOfWeek]}`
      : `ทุก${DAY_FULL_TH[primary.dayOfWeek]} (อีก ${primary.daysUntil} วัน)`;
    const nextText = primary.nextQueue.map((m) => m.name).join(" ➔ ");

    box.innerHTML = `
      <div class="apple-sub rounded-2xl p-3 space-y-2 border ${isMine && !primary.doneThisWeek ? "my-card-highlight" : ""}">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-start gap-2.5 min-w-0">
            <span class="w-10 h-10 rounded-2xl flex items-center justify-center text-xl flex-shrink-0" style="background: var(--accent-soft);">${primary.icon || "📌"}</span>
            <div class="min-w-0">
              <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full" style="background: var(--accent-soft); color: var(--accent);">${dayTag}</span>
              <div class="text-sm font-extrabold t-main mt-0.5 ${primary.doneThisWeek ? "line-through opacity-60" : ""}">${primary.title}</div>
              <div class="text-[11px] font-bold mt-1 ${isMine && !primary.doneThisWeek ? "t-warning" : "t-main"}">
                ${primary.doneThisWeek
                  ? `✅ ${primary.currentMember.emoji} ${primary.currentMember.name} ทำเสร็จแล้ว`
                  : isMine
                  ? `🔥 เวรของคุณ! (${primary.currentMember.emoji} ${primary.currentMember.name})`
                  : `👤 เวรรอบนี้: ${primary.currentMember.emoji} ${primary.currentMember.name}`}
              </div>
            </div>
          </div>
          ${!primary.doneThisWeek
            ? `<button data-complete-routine="${primary.id}" type="button" class="btn-accent px-3 py-2 rounded-xl text-xs font-bold flex-shrink-0">ทำเลย ✓</button>`
            : `<button data-next-queue="${primary.id}" type="button" class="apple-sub px-2.5 py-2 rounded-xl text-[11px] font-bold t-accent flex-shrink-0">⏭️ วนคิว</button>`}
        </div>
        <div class="flex items-center justify-between pt-1.5 border-t text-[10px] t-muted" style="border-color: var(--card-border);">
          <span class="truncate">🔄 คิวถัดไป: <strong>${nextText || "-"}</strong></span>
          <span class="flex-shrink-0">คิวที่ ${primary.currentIndex + 1}/${primary.queue.length}</span>
        </div>
      </div>
      ${ordered.length > 1
        ? `<button id="toggleOtherRoutinesBtn" type="button" class="w-full py-1 text-[11px] font-bold t-muted">${state.showAllRoutines ? "ซ่อนเวรอื่น ๆ ▴" : `ดูเวรอื่น ๆ ที่รออยู่ (+${ordered.length - 1} รายการ) ▾`}</button>`
        : ""}
      ${state.showAllRoutines && ordered.length > 1
        ? `<div class="space-y-1.5">${ordered.slice(1).map((r) => `
            <div class="apple-sub rounded-xl p-2.5 flex items-center justify-between text-xs">
              <div><strong>${r.icon || "📌"} ${r.title}</strong><div class="text-[10px] t-muted">${DAY_NAMES_TH[r.dayOfWeek]} • ${r.currentMember.emoji} ${r.currentMember.name}</div></div>
              <span class="text-[10px] font-bold ${r.doneThisWeek ? "t-success" : "t-muted"}">${r.doneThisWeek ? "เสร็จแล้ว" : "รอคิว"}</span>
            </div>`).join("")}</div>`
        : ""}
    `;

    box.querySelector("[data-complete-routine]")?.addEventListener("click", () => completeRoutine(primary.id));
    box.querySelector("[data-next-queue]")?.addEventListener("click", () => advanceRoutineQueue(primary.id));
    box.querySelector("#toggleOtherRoutinesBtn")?.addEventListener("click", () => {
      playMicroSound("tap"); state.showAllRoutines = !state.showAllRoutines; renderHomeTab();
    });
  }

  // Deposit-Driven Weekly Fund Card on Home (แจ้งเตือนตามยอดเข้าบัญชีจริง)
  const df = computeDepositDrivenFund(state.monthData);
  const wk = state.activeFundWeek;
  const me = getActiveMember();
  const myStatus = df.getWeekStatus(me.id, wk);
  const paidCount = MEMBERS.filter((m) => df.getWeekStatus(m.id, wk).isPaid).length;

  document.getElementById("homeWeeklyFundCard").innerHTML = `
    <div class="flex items-start justify-between gap-2">
      <div>
        <div class="text-xs font-bold t-accent">💎 กองกลางรายสัปดาห์ (สัปดาห์ที่ ${wk})</div>
        <div class="text-3xl font-black t-main mt-0.5">${formatBaht(df.rate)} <span class="text-sm font-bold t-accent">/ คน</span></div>
      </div>
      <button id="goFundFromHomeBtn" type="button" class="apple-sub px-2.5 py-1 rounded-full text-[10px] font-bold t-muted">เข้าบัญชีแล้ว ${paidCount}/${MEMBERS.length} ›</button>
    </div>
    <div class="apple-sub rounded-2xl p-3 flex items-center justify-between gap-2" style="border-color: ${myStatus.isPaid ? "var(--success)" : "var(--warning)"};">
      <div class="min-w-0">
        <div class="text-[10px] t-muted">ยอดโอนเข้าบัญชีของคุณ: ${formatBaht(myStatus.deposited)}</div>
        <div class="text-sm font-extrabold ${myStatus.isPaid ? "t-success" : "t-warning"}">${myStatus.isPaid ? "✅ โอนครบสัปดาห์นี้แล้ว" : `🔔 แจ้งเตือน: ค้างโอน ${formatBaht(myStatus.remainingForWeek)}`}</div>
      </div>
      ${myStatus.isPaid
        ? `<span class="text-xs font-bold px-3 py-1.5 rounded-xl apple-sub t-success">เรียบร้อย</span>`
        : `<button id="homeQuickPayFundBtn" type="button" class="btn-accent px-3.5 py-2 rounded-xl text-xs font-bold flex-shrink-0">โอน ${formatBaht(myStatus.remainingForWeek)}</button>`}
    </div>
    <div class="grid grid-cols-2 gap-1.5">
      ${MEMBERS.map((m) => {
        const st = df.getWeekStatus(m.id, wk);
        return `<div class="apple-sub rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[11px]"><span class="font-bold t-main truncate">${m.emoji} ${m.name}</span><span class="${st.isPaid ? "t-success" : "t-warning"}">${st.isPaid ? "✅" : "🔔"}</span></div>`;
      }).join("")}
    </div>
  `;
  document.getElementById("goFundFromHomeBtn")?.addEventListener("click", () => switchTab("fund"));
  document.getElementById("homeQuickPayFundBtn")?.addEventListener("click", () => openWeeklyFundPaySheet(me.id, wk, myStatus.remainingForWeek));

  // Quick Jump Tiles
  const bills = calculateBillsSummary(state.monthData);
  const myBill = bills.memberStatus.find((x) => x.member.id === state.currentUserId);
  document.getElementById("homeTileBillsAmt").textContent = myBill && myBill.unpaidAmount > 0 ? `ค้าง ${formatBaht(myBill.unpaidAmount)}` : "✅ จ่ายครบ";
  document.getElementById("homeTileBillsSub").textContent = `ทั้งบ้าน ${formatBaht(bills.totalBills)}`;

  const fuel = calculateFuelSummary(state.monthData);
  document.getElementById("homeTileFuelAmt").textContent = fuel.isFilled ? "✨ เต็มถัง" : `${fuel.fillPercent}%`;
  document.getElementById("homeTileFuelSub").textContent = `${formatBaht(fuel.totalCost)} • หาร ${fuel.activeCount} คน`;
}

// --- TAB 2: BILLS (DEMO LAYOUT — แตะจุดสีดูยอด, แตะ "+ แนบสลิป" เพื่อโอน/แนบสลิปรายบุคคล) ---
function renderBillsTab() {
  const summary = calculateBillsSummary(state.monthData);
  document.getElementById("billsPerPersonHero").innerHTML = `${formatBaht(summary.totalPerPerson)} <span class="text-sm font-semibold t-accent">/คน</span>`;
  document.getElementById("billsTotalSub").textContent = `รวมทั้งบ้าน ${formatBaht(summary.totalBills)} • หาร ${MEMBERS.length} คน`;

  document.getElementById("billBreakdownList").innerHTML = BILL_CATEGORIES.map((cat) => {
    const info = summary.perCategory[cat.key];
    return `
      <div class="apple-sub rounded-2xl p-2.5 flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background: ${BILL_COLORS[cat.key]};"></span>
          <span class="text-[11px] font-semibold t-main truncate">${cat.label}</span>
        </div>
        <span class="text-xs font-extrabold t-accent flex-shrink-0">${formatBaht(info.perPerson)}</span>
      </div>`;
  }).join("");

  document.getElementById("billsLegendRow").innerHTML = BILL_CATEGORIES.map((cat) => `
    <span class="inline-flex items-center gap-1 text-[10px] font-semibold t-main">
      <span class="w-2.5 h-2.5 rounded-full" style="background: ${BILL_COLORS[cat.key]};"></span>${cat.label}
    </span>`).join("");

  const sorted = [...summary.memberStatus].sort((a, b) => (a.member.id === state.currentUserId ? -1 : b.member.id === state.currentUserId ? 1 : 0));

  const listBox = document.getElementById("billsMembersList");
  listBox.innerHTML = sorted.map((item) => {
    const isMe = item.member.id === state.currentUserId;
    const allPaid = item.unpaidAmount <= 0 && summary.totalPerPerson > 0;
    const mPrefs = getUserPrefs(item.member.id);

    // แตะจุดสีเพื่อดูยอดและสถานะของหมวดนั้น (ไม่ติ๊กมั่วโดยไม่มีสลิป)
    const dots = BILL_CATEGORIES.map((cat) => {
      const paid = Boolean(item.categories[cat.key]);
      const col = BILL_COLORS[cat.key];
      const catAmt = summary.perCategory[cat.key].perPerson;
      return `<button type="button" data-info-bill-label="${cat.label}" data-info-bill-amt="${catAmt}" data-info-bill-paid="${paid ? "1" : "0"}" class="cat-dot"
        style="${paid ? `background:${col}; box-shadow:0 0 8px ${col}88;` : `background:transparent; border:1.5px dashed ${col}; color:${col};`}"
        title="${cat.label}">${paid ? "✓" : "•"}</button>`;
    }).join("");

    return `
      <div class="glass-card p-3.5 flex items-center justify-between gap-2.5 ${isMe ? "my-card-highlight" : ""}">
        <div class="flex items-center gap-2.5 min-w-0">
          ${avatarHTML(item.member.emoji, mPrefs.avatarFrame, "w-10 h-10 text-lg")}
          <div class="min-w-0 space-y-1">
            <div class="flex items-center gap-1.5">
              <span class="text-sm font-extrabold t-main truncate">${item.member.name}</span>
              ${isMe ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="background:var(--accent); color:var(--accent-text);">คุณ</span>` : ""}
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <div class="flex items-center gap-1">${dots}</div>
              <span class="text-[11px] font-bold ${allPaid ? "t-success" : "t-warning"}">${allPaid ? "✅ จ่ายครบ" : `ค้าง ${formatBaht(item.unpaidAmount)}`}</span>
            </div>
          </div>
        </div>
        <button type="button" data-open-house-pay="${item.member.id}" class="flex-shrink-0 px-3 py-2 rounded-xl text-xs font-bold active:scale-95 transition ${allPaid ? "apple-sub t-muted" : "btn-accent"}">
          ${allPaid ? "ดูสถานะ" : "+ แนบสลิป"}
        </button>
      </div>`;
  }).join("");

  listBox.querySelectorAll("[data-info-bill-label]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playMicroSound("tap");
      const lbl = btn.getAttribute("data-info-bill-label");
      const amt = Number(btn.getAttribute("data-info-bill-amt")) || 0;
      const paid = btn.getAttribute("data-info-bill-paid") === "1";
      showIsland(`${lbl}: ${formatBaht(amt)} (${paid ? "จ่ายแล้ว" : "ยังค้างชำระ"})`, paid ? "✅" : "⏳");
    });
  });

  listBox.querySelectorAll("[data-open-house-pay]").forEach((btn) => {
    btn.addEventListener("click", () => openHousePaySheet(btn.getAttribute("data-open-house-pay")));
  });
}

// --- TAB 3: FUND (AUTO DEPOSIT-DRIVEN WEEKLY STATUS + FULL SLIP HISTORY) ---
function renderFundTab() {
  if (!state.monthData) return;
  const df = computeDepositDrivenFund(state.monthData);
  const settle = calculateSettlementPlan(state.monthData);
  const pendingSettleAmt = settle.transfers.reduce((s, t) => s + t.amount, 0);

  document.getElementById("kpiBankCash").textContent = formatBaht(df.totalCollected);
  document.getElementById("kpiOwedBack").textContent = formatBaht(settle.totalAdvances);
  document.getElementById("kpiUsableCash").textContent = formatBaht(pendingSettleAmt);

  const idx = state.fundTab === "weekly" ? 0 : state.fundTab === "settle" ? 1 : 2;
  document.getElementById("fundSegPill").style.transform = `translateX(${idx * 100}%)`;
  ["weekly", "settle", "history"].forEach((s) => {
    document.getElementById(`fundTab-${s}`).style.color = s === state.fundTab ? "var(--accent-text)" : "var(--text-sub)";
    document.getElementById(`fundView-${s}`).classList.toggle("hidden", s !== state.fundTab);
  });

  // 1) Weekly View (ไม่มีการติ๊กมือ — แจ้งเตือนจ่ายหรือยังตามยอดเงินเข้าบัญชีจริง)
  const wk = state.activeFundWeek;
  const rate = df.rate;

  const wkBox = document.getElementById("fundView-weekly");
  wkBox.innerHTML = `
    <div class="hero-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="text-xs font-bold t-accent">📅 แผนเก็บกองกลางรายสัปดาห์</div>
          <div class="text-3xl font-black t-main mt-0.5">${formatBaht(rate)} <span class="text-xs font-bold t-muted">/ คน / สัปดาห์</span></div>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="decWeeklyRateBtn" type="button" class="apple-sub w-8 h-8 rounded-xl text-sm font-black t-main active:scale-90 transition">−</button>
          <button id="incWeeklyRateBtn" type="button" class="apple-sub w-8 h-8 rounded-xl text-sm font-black t-main active:scale-90 transition">+</button>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2 text-center">
        <div class="apple-sub rounded-xl p-2"><div class="text-[10px] t-muted">รวมต่อสัปดาห์ (${MEMBERS.length} คน)</div><div class="text-sm font-black t-accent">${formatBaht(rate * MEMBERS.length)}</div></div>
        <div class="apple-sub rounded-xl p-2"><div class="text-[10px] t-muted">เป้าหมายเดือนนี้ (4 สัปดาห์)</div><div class="text-sm font-black t-success">${formatBaht(rate * MEMBERS.length * 4)}</div></div>
      </div>
      <div class="flex gap-1.5">
        ${[1, 2, 3, 4].map((w) => `
          <button type="button" data-select-week="${w}" class="flex-1 py-2 rounded-xl text-xs font-bold transition ${w === wk ? "btn-accent" : "apple-sub t-muted"}">สัปดาห์ ${w}</button>`).join("")}
      </div>
      <div class="text-[10px] t-muted text-center">🔔 สถานะคำนวณอัตโนมัติจากยอดเงินที่โอนเข้าบัญชีจริงในเดือนนี้</div>
    </div>

    <div class="space-y-2">
      ${MEMBERS.map((m) => {
        const st = df.getWeekStatus(m.id, wk);
        const isMe = m.id === state.currentUserId;
        const mPrefs = getUserPrefs(m.id);
        return `
          <div class="glass-card p-3 flex items-center justify-between gap-2 ${isMe ? "my-card-highlight" : ""}">
            <div class="flex items-center gap-2.5 min-w-0">
              ${avatarHTML(m.emoji, mPrefs.avatarFrame, "w-9 h-9 text-base")}
              <div class="min-w-0">
                <div class="text-sm font-bold t-main truncate">${m.name}</div>
                <div class="text-[11px] font-bold ${st.isPaid ? "t-success" : "t-warning"}">
                  ${st.isPaid ? `✅ โอนแล้ว (เข้าบัญชีรวม ${formatBaht(st.deposited)})` : `🔔 ค้าง ${formatBaht(st.remainingForWeek)} (เข้าแล้ว ${formatBaht(st.deposited)})`}
                </div>
              </div>
            </div>
            <div class="flex items-center gap-1.5 flex-shrink-0">
              ${st.latestSlip ? `<button type="button" data-view-slip="${st.latestSlip}" data-slip-title="สลิปกองกลาง • ${m.name}" class="apple-sub px-2.5 py-2 rounded-xl text-[11px] font-bold t-accent">🖼️ สลิป</button>` : ""}
              ${st.isPaid
                ? `<span class="apple-sub px-3 py-1.5 rounded-xl text-xs font-bold t-success">ครบแล้ว</span>`
                : `<button type="button" data-pay-wf="${m.id}" data-pay-amt="${st.remainingForWeek}" class="btn-accent px-3 py-2 rounded-xl text-xs font-bold">โอน ${formatBaht(st.remainingForWeek)}</button>`}
            </div>
          </div>`;
      }).join("")}
    </div>
  `;

  wkBox.querySelector("#decWeeklyRateBtn")?.addEventListener("click", () => adjustWeeklyRate(-50));
  wkBox.querySelector("#incWeeklyRateBtn")?.addEventListener("click", () => adjustWeeklyRate(50));
  wkBox.querySelectorAll("[data-select-week]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playMicroSound("tap"); state.activeFundWeek = Number(btn.getAttribute("data-select-week")); renderAllViews();
    });
  });
  wkBox.querySelectorAll("[data-pay-wf]").forEach((btn) => {
    btn.addEventListener("click", () => openWeeklyFundPaySheet(btn.getAttribute("data-pay-wf"), wk, Number(btn.getAttribute("data-pay-amt"))));
  });
  wkBox.querySelectorAll("[data-view-slip]").forEach((btn) => {
    btn.addEventListener("click", () => openSlipViewer(btn.getAttribute("data-view-slip"), btn.getAttribute("data-slip-title")));
  });

  // 2) Settlement View
  const stBox = document.getElementById("fundView-settle");
  stBox.innerHTML = `
    <div class="hero-card p-4 flex items-center justify-between gap-2">
      <div>
        <div class="text-xs font-bold t-accent">⚖️ เคลียร์ยอดสำรองจ่าย</div>
        <div class="text-[11px] t-muted mt-0.5">รวมสำรองจ่ายเดือนนี้ ${formatBaht(settle.totalAdvances)}</div>
      </div>
      <button id="addAdvanceBtn" type="button" class="btn-accent px-3 py-2 rounded-xl text-xs font-bold">+ แนบสลิปสำรองจ่าย</button>
    </div>
    <div class="space-y-2">
      ${settle.transfers.length === 0
        ? `<div class="glass-card p-5 text-center text-xs font-bold t-success">✨ ไม่มียอดค้างเคลียร์ระหว่างกันในเดือนนี้</div>`
        : settle.transfers.map((t) => `
          <div class="glass-card p-3.5 flex items-center justify-between gap-2">
            <div>
              <div class="text-sm font-extrabold t-main">${t.from.emoji} ${t.from.name} ➔ ${t.to.emoji} ${t.to.name}</div>
              <div class="text-base font-black t-warning mt-0.5">${formatBaht(t.amount)}</div>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" data-settle-sheet="${t.from.id}|${t.to.id}|${t.amount}" class="btn-accent px-3 py-2 rounded-xl text-xs font-bold">QR &amp; แนบสลิป</button>
            </div>
          </div>`).join("")}
    </div>
  `;
  stBox.querySelector("#addAdvanceBtn")?.addEventListener("click", openSlipOcrSheet);
  stBox.querySelectorAll("[data-settle-sheet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [fromId, toId, amt] = btn.getAttribute("data-settle-sheet").split("|");
      openSettlementPaySheet(fromId, toId, Number(amt));
    });
  });

  // 3) Unified History & Chart View (แสดงครบ: โอนเข้ากองกลาง, จ่ายบิลบ้าน, สำรองจ่าย, เคลียร์ยอด + ปุ่มดูสลิปทุกใบ)
  const bills = calculateBillsSummary(state.monthData);
  const totalOverview = bills.totalBills + df.totalCollected + settle.totalAdvances;
  document.getElementById("fundDonutTotal").textContent = formatBaht(totalOverview);

  const historyItems = [];

  (state.monthData.fundDeposits || []).forEach((d) => {
    const m = getMemberById(d.memberId);
    historyItems.push({
      icon: "📥",
      title: `${m.name} • ${d.note || "โอนเข้ากองกลาง"}`,
      sub: `${m.emoji} โอนเข้าบัญชี • ${d.date || "-"}`,
      amountText: `+${formatBaht(d.amount)}`,
      amountCls: "t-success",
      slipUrl: d.slipUrl || ""
    });
  });

  (state.monthData.billTransactions || []).forEach((bt) => {
    const m = getMemberById(bt.memberId);
    historyItems.push({
      icon: "🏠",
      title: `${m.name} • ${bt.label || "จ่ายบิลค่าบ้าน"}`,
      sub: `${m.emoji} บิลบ้าน • ${bt.date || "-"}`,
      amountText: `+${formatBaht(bt.amount)}`,
      amountCls: "t-accent",
      slipUrl: bt.slipUrl || ""
    });
  });

  (state.monthData.advances || []).forEach((a) => {
    const m = getMemberById(a.payerId);
    historyItems.push({
      icon: "🛒",
      title: `${a.title || "ค่าใช้จ่าย"}`,
      sub: `${m.emoji} ${m.name} สำรองจ่าย • ${a.date || "-"}`,
      amountText: `-${formatBaht(a.amount)}`,
      amountCls: "t-danger",
      slipUrl: a.slipUrl || ""
    });
  });

  (state.monthData.settlements || []).forEach((s) => {
    const fromM = getMemberById(s.fromId);
    const toM = getMemberById(s.toId);
    historyItems.push({
      icon: "⚖️",
      title: s.note || `${s.fromLabel || fromM.name} ➔ ${s.toLabel || toM.name}`,
      sub: `โอนเคลียร์ยอด • ${s.date || "-"}`,
      amountText: formatBaht(s.amount),
      amountCls: "t-warning",
      slipUrl: s.slipUrl || ""
    });
  });

  const histEl = document.getElementById("fundHistoryList");
  histEl.innerHTML = historyItems.length === 0
    ? `<div class="text-xs t-muted text-center py-3">ยังไม่มีประวัติธุรกรรมในเดือนนี้</div>`
    : historyItems.reverse().map((h) => `
        <div class="apple-sub rounded-2xl p-3 flex items-center justify-between gap-2">
          <div class="min-w-0 flex-1">
            <div class="text-xs font-bold t-main truncate">${h.icon} ${h.title}</div>
            <div class="text-[10px] t-muted mt-0.5 truncate">${h.sub}</div>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0">
            <div class="text-xs font-black ${h.amountCls}">${h.amountText}</div>
            ${h.slipUrl ? `<button type="button" data-hist-slip="${h.slipUrl}" data-hist-title="${h.title}" data-hist-meta="${h.sub} (${h.amountText})" class="apple-sub px-2 py-1 rounded-lg text-[10px] font-bold t-accent">🖼️ สลิป</button>` : ""}
          </div>
        </div>`).join("");

  histEl.querySelectorAll("[data-hist-slip]").forEach((btn) => {
    btn.addEventListener("click", () => openSlipViewer(
      btn.getAttribute("data-hist-slip"),
      btn.getAttribute("data-hist-title"),
      btn.getAttribute("data-hist-meta")
    ));
  });

  if (state.currentTab === "fund" && state.fundTab === "history") {
    renderFundDonut(bills.totalBills, df.totalCollected, settle.totalAdvances);
  }
}

function renderFundDonut(billsAmt, fundAmt, advAmt) {
  const cv = document.getElementById("fundDonutCanvas");
  if (!cv || typeof window.Chart === "undefined") return;
  if (state.fundChart) state.fundChart.destroy();
  const prefs = getUserPrefs();
  const themeObj = THEMES.find((t) => t.id === prefs.theme) || THEMES[4];
  const pal = themeObj[prefs.mode === "light" ? "light" : "dark"];

  state.fundChart = new window.Chart(cv.getContext("2d"), {
    type: "doughnut",
    data: {
      labels: ["บิลบ้าน", "กองกลาง", "สำรองจ่าย"],
      datasets: [{ data: [billsAmt || 1, fundAmt || 0, advAmt || 0], backgroundColor: ["#6366f1", "#10b981", "#f59e0b"], borderWidth: 2, borderColor: pal.cardSolid, borderRadius: 6 }]
    },
    options: {
      cutout: "66%", responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: "right", labels: { color: pal.textMain, font: { family: "Kanit", size: 11 }, boxWidth: 10 } } }
    }
  });
}

// --- TAB 4: FUEL (ANIMATED TANK) ---
function renderFuelTab() {
  const fuel = calculateFuelSummary(state.monthData);
  const prefs = getUserPrefs();
  const themeObj = THEMES.find((t) => t.id === prefs.theme) || THEMES[4];
  const pal = themeObj[prefs.mode === "light" ? "light" : "dark"];

  const fillPct = fuel.isFilled ? 100 : fuel.fillPercent;
  const isFull = fuel.isFilled || fillPct >= 100;
  const fuelTop = isFull ? "#34d399" : pal.fuelTop;
  const fuelMid = isFull ? "#10b981" : pal.fuelMid;
  const fuelBot = isFull ? "#047857" : pal.fuelBot;
  const waveHex = encodeURIComponent(fuelTop);
  const waveSvg = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 20' preserveAspectRatio='none'%3E%3Cpath d='M0 10 Q 30 0 60 10 T 120 10 L 120 20 L 0 20 Z' fill='${waveHex}'/%3E%3C/svg%3E")`;

  document.getElementById("fuelPerPersonBadge").textContent = `${formatBaht(fuel.perPerson)} / คน`;
  const mainCard = document.getElementById("fuelMainCard");
  mainCard.innerHTML = `
    <div class="flex items-start justify-between gap-2">
      <div>
        <div class="text-xs font-bold t-accent">⛽ ค่าน้ำมันประจำเดือน</div>
        <div class="text-[11px] t-muted mt-0.5">หารเฉลี่ย ${fuel.activeCount} คน</div>
      </div>
      <div class="flex items-center gap-2">
        <div class="text-right"><div class="text-xl font-black t-main">${formatBaht(fuel.totalCost)}</div></div>
        <button id="editFuelBtn" type="button" class="apple-sub px-2.5 py-1.5 rounded-xl text-[11px] font-bold t-accent">✏️ แก้ยอด</button>
      </div>
    </div>

    <div class="apple-sub rounded-2xl p-4 flex items-center gap-4">
      <div class="flex items-center gap-2 flex-shrink-0">
        <div class="flex flex-col justify-between h-[126px] text-[10px] font-extrabold t-muted py-1.5 select-none">
          <span class="${isFull ? "t-success" : ""}">F</span><span>1/2</span><span class="${fillPct === 0 ? "t-danger" : ""}">E</span>
        </div>
        <div class="relative">
          ${fuel.isFilled ? `<span class="fuel-sparkle text-amber-300 text-base" style="top:-8px; right:-10px;">✨</span><span class="fuel-sparkle text-emerald-400 text-sm" style="bottom:8px; left:-12px; animation-delay:0.5s;">✦</span><span class="fuel-sparkle text-yellow-300 text-sm" style="top:40%; right:-14px; animation-delay:1s;">✨</span>` : ""}
          <div class="fuel-tank-cap"></div>
          <div class="fuel-tank-shell ${fuel.isFilled ? "fuel-tank-completed" : ""}">
            <div class="fuel-tank-gloss"></div>
            <div class="absolute inset-x-0 top-1/4 border-t border-dashed border-white/20 z-10 pointer-events-none"></div>
            <div class="absolute inset-x-0 top-1/2 border-t border-dashed border-white/30 z-10 pointer-events-none"></div>
            <div class="absolute inset-x-0 top-3/4 border-t border-dashed border-white/20 z-10 pointer-events-none"></div>
            <div class="fuel-liquid" style="height:${fillPct}%; background: linear-gradient(180deg, ${fuelTop} 0%, ${fuelMid} 48%, ${fuelBot} 100%); box-shadow: 0 0 18px ${fuelMid}88;">
              ${fillPct > 0 && fillPct < 100 ? `<div class="fuel-wave" style="background-image: ${waveSvg};"></div><div class="fuel-wave fuel-wave-back" style="background-image: ${waveSvg};"></div>` : ""}
              ${fillPct > 10 ? `<span class="fuel-bubble" style="left:22%; width:6px; height:6px;"></span><span class="fuel-bubble" style="left:56%; width:5px; height:5px; animation-delay:0.8s;"></span><span class="fuel-bubble" style="left:74%; width:4px; height:4px; animation-delay:1.5s;"></span>` : ""}
            </div>
            <div class="absolute inset-0 flex flex-col items-center justify-center z-20 pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
              <span class="text-xl font-black text-white leading-none">${fuel.isFilled ? "DONE" : fillPct + "%"}</span>
              <span class="text-[10px] font-bold text-white/90 mt-0.5">${fuel.activeCount}/${MEMBERS.length} คน</span>
            </div>
          </div>
        </div>
      </div>

      <div class="flex-1 min-w-0 space-y-2">
        <div class="text-xs font-extrabold ${isFull ? "t-success" : "t-accent"}">${fuel.isFilled ? "✨ เติมน้ำมันเสร็จสิ้น" : `กำลังหารค่าน้ำมัน (${fillPct}%)`}</div>
        <div class="space-y-1 text-[11px]">
          <div class="flex justify-between"><span class="t-muted">ยอดรวม:</span><strong class="t-main">${formatBaht(fuel.totalCost)}</strong></div>
          <div class="flex justify-between"><span class="t-muted">คนละ:</span><strong class="t-accent">${formatBaht(fuel.perPerson)}</strong></div>
        </div>
        <div class="w-full h-2 rounded-full overflow-hidden" style="background: var(--track-bg);">
          <div class="h-full rounded-full transition-all duration-700" style="width:${fillPct}%; background: linear-gradient(90deg, ${fuelMid}, ${fuelTop});"></div>
        </div>
      </div>
    </div>

    <button id="confirmFuelBtn" type="button" class="w-full py-3 rounded-2xl text-xs font-bold active:scale-95 transition text-white shadow-lg" style="background: linear-gradient(135deg, #059669, #34d399);">
      ${fuel.isFilled ? "🔄 รีเซ็ตสถานะเพื่อเริ่มรอบใหม่" : "✨ ยืนยันเติมน้ำมันเสร็จสิ้น (ปิดรอบ)"}
    </button>
  `;

  mainCard.querySelector("#editFuelBtn")?.addEventListener("click", openEditFuelSheet);
  mainCard.querySelector("#confirmFuelBtn")?.addEventListener("click", async () => {
    if (!state.monthData) return;
    const nextFuel = structuredClone(state.monthData.fuel || { totalCost: 0, participants: {}, isFilled: false });
    nextFuel.isFilled = !nextFuel.isFilled;
    playMicroSound(nextFuel.isFilled ? "success" : "tap");
    if (nextFuel.isFilled) spawnCelebration("aurora", 34);
    showIsland(nextFuel.isFilled ? "ยืนยันเติมน้ำมันเสร็จสิ้น!" : "รีเซ็ตรอบน้ำมันแล้ว", "⛽");
    await updateMonthField(state.monthKey, { fuel: nextFuel });
  });

  const grid = document.getElementById("fuelMembersGrid");
  grid.innerHTML = MEMBERS.map((m) => {
    const active = fuel.activeMembers.some((am) => am.id === m.id);
    const isMe = m.id === state.currentUserId;
    const mPrefs = getUserPrefs(m.id);
    return `
      <button type="button" data-fuel-member="${m.id}" class="glass-card p-3.5 text-center space-y-2 active:scale-95 transition ${isMe ? "my-card-highlight" : ""}">
        <div class="flex justify-center">${avatarHTML(m.emoji, mPrefs.avatarFrame, "w-10 h-10 text-lg")}</div>
        <div class="text-xs font-extrabold t-main truncate">${m.name}</div>
        <div class="text-[10px] font-bold py-1 rounded-xl ${active ? "btn-accent" : "apple-sub t-muted"}">${active ? `✓ ร่วมหาร ${formatBaht(fuel.perPerson)}` : "ไม่ร่วมรอบนี้"}</div>
      </button>`;
  }).join("");

  grid.querySelectorAll("[data-fuel-member]").forEach((btn) => {
    btn.addEventListener("click", () => toggleFuelParticipant(btn.getAttribute("data-fuel-member")));
  });
}

function renderMoreTab() {
  const unlocked = getUnlockedAchievementIds();
  document.getElementById("moreAchSub").textContent = `ปลดล็อกแล้ว ${unlocked.length}/${ACHIEVEMENTS.length} รางวัล`;
  const rCount = (state.globalData?.routines || []).length;
  document.getElementById("moreRoutineSub").textContent = `ตั้งค่าไว้ ${rCount} กิจวัตร • วนคิวอัตโนมัติ`;
}

// ==========================================================================
// 8. DEMO-STYLE TRANSACTION SHEETS (BILLS, WEEKLY FUND DEPOSIT & SETTLEMENT)
// ==========================================================================
function openHousePaySheet(memberId) {
  playMicroSound("tap");
  const member = getMemberById(memberId);
  const summary = calculateBillsSummary(state.monthData);
  const status = summary.memberStatus.find((x) => x.member.id === member.id);
  const categories = BILL_CATEGORIES.map((c) => ({
    ...c,
    color: BILL_COLORS[c.key],
    perPerson: summary.perCategory[c.key].perPerson,
    paid: Boolean(status?.categories?.[c.key])
  }));
  const existingSlips = (state.monthData?.billTransactions || []).filter((t) => t.memberId === member.id);

  let payMode = "all";
  let uploadedSlipUrl = "";

  openSheet(
    "🧾 แนบสลิปจ่ายค่าบ้าน",
    `
    <div class="seg-2">
      <div id="hpModePill" class="seg-2-pill"></div>
      <button id="hpBtnAll" type="button" class="seg-btn" style="color: var(--accent-text);">💰 จ่ายรวมก้อนเดียว</button>
      <button id="hpBtnSplit" type="button" class="seg-btn t-muted">🧾 จ่ายแยกตามหมวด</button>
    </div>

    <div id="hpLumpBox" class="apple-sub rounded-2xl p-3.5 space-y-2">
      <div class="text-[11px] font-bold t-accent">📋 รายละเอียดที่มาของยอดที่ต้องโอน:</div>
      <div id="hpLumpList" class="space-y-1.5 text-xs"></div>
    </div>

    <div id="hpSplitBox" class="hidden apple-sub rounded-2xl p-3.5 space-y-2">
      <div class="text-[11px] font-bold t-muted">ติ๊กเลือกรายการบิลที่จะจ่ายในสลิปนี้:</div>
      <div class="space-y-1.5">
        ${categories.map((c) => `
          <label class="flex items-center justify-between p-2.5 rounded-xl border ${c.paid ? "opacity-55" : "cursor-pointer"}" style="background: var(--card-bg); border-color: var(--card-border);">
            <div class="flex items-center gap-2">
              <input type="checkbox" value="${c.key}" data-amt="${c.perPerson}" class="hp-cat-cb w-4 h-4 accent-sky-400" ${c.paid ? "disabled" : "checked"}>
              <span class="w-2.5 h-2.5 rounded-full" style="background:${c.color};"></span>
              <span class="text-xs font-semibold t-main ${c.paid ? "line-through" : ""}">${c.label}</span>
              ${c.paid ? '<span class="text-[9px] t-success font-bold">จ่ายแล้ว</span>' : ""}
            </div>
            <span class="text-xs font-extrabold t-accent">${formatBaht(c.perPerson)}</span>
          </label>`).join("")}
      </div>
    </div>

    <div class="apple-sub rounded-2xl p-3.5 flex items-center justify-between">
      <div>
        <div class="text-xs font-bold t-accent">ยอดที่ต้องโอนรอบนี้</div>
        <div id="hpSummarySub" class="text-[10px] t-muted">รวมทุกรายการที่ค้าง</div>
      </div>
      <div id="hpTotalPreview" class="text-2xl font-black t-accent">0 ฿</div>
    </div>

    <div id="hpQrBox" class="apple-sub rounded-2xl p-3.5 flex items-center gap-3.5">
      <div id="hpQrCanvas" class="bg-white p-2 rounded-xl flex-shrink-0 shadow-sm flex items-center justify-center [&_img]:w-24 [&_img]:h-24 [&_canvas]:w-24 [&_canvas]:h-24"></div>
      <div class="min-w-0 flex-1 space-y-1">
        <div class="text-xs font-bold t-main">📱 PromptPay QR (ฝังยอดเป๊ะ)</div>
        <div class="text-[11px] t-muted">พร้อมเพย์: <strong class="t-main">${HOUSE_PROMPTPAY_ID}</strong></div>
        <div class="text-[10px] t-muted">สแกนปุ๊บ ยอดล็อกอัตโนมัติ</div>
        <button id="hpCopyPpBtn" type="button" class="mt-1 px-2.5 py-1 rounded-lg text-[10px] font-bold active:scale-95 transition" style="background: var(--accent-soft); color: var(--accent);">📋 คัดลอกเลขพร้อมเพย์</button>
      </div>
    </div>

    <div id="hpSlipSection" class="space-y-2">
      <label class="block text-[11px] font-bold t-muted">📎 แนบสลิปโอนเงินของ ${member.name} (ย่อภาพ + OCR + กันสลิปซ้ำ):</label>
      <input id="hpSlipInput" type="file" accept="image/*" class="w-full apple-sub rounded-xl p-2 text-xs t-main" />
      <div id="hpOcrStatus" class="text-[11px] t-accent font-semibold hidden"></div>
      <img id="hpSlipPreview" alt="สลิป" class="hidden max-h-36 rounded-2xl mx-auto border" style="border-color: var(--card-border);" />
      <button id="hpConfirmBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">✅ ยืนยันแนบสลิป &amp; บันทึกจ่ายบิล</button>
    </div>

    ${existingSlips.length > 0 ? `
      <div class="pt-2 space-y-1.5 border-t" style="border-color: var(--card-border);">
        <div class="text-[11px] font-bold t-muted">🖼️ สลิปที่แนบแล้วของ ${member.name} ในเดือนนี้:</div>
        ${existingSlips.map((s) => `
          <div class="apple-sub rounded-xl p-2.5 flex items-center justify-between text-xs">
            <div class="min-w-0"><div class="font-bold t-main truncate">${s.label}</div><div class="text-[10px] t-muted">${s.date || "-"} • ${formatBaht(s.amount)}</div></div>
            ${s.slipUrl ? `<button type="button" data-hp-view-slip="${s.slipUrl}" data-hp-slip-title="${member.name} • ${s.label}" class="apple-sub px-2.5 py-1 rounded-lg text-[10px] font-bold t-accent">ดูสลิป</button>` : ""}
          </div>`).join("")}
      </div>` : ""}
  `,
    `ผู้จ่าย: ${member.emoji} ${member.name}`
  );

  const body = document.getElementById("sheetBody");

  body.querySelectorAll("[data-hp-view-slip]").forEach((btn) => {
    btn.addEventListener("click", () => openSlipViewer(btn.getAttribute("data-hp-view-slip"), btn.getAttribute("data-hp-slip-title")));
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
    if (items.length === 0) {
      lumpEl.innerHTML = `<div class="t-success font-bold text-center py-1">✅ จ่ายครบทุกหมวดในเดือนนี้แล้ว</div>`;
    } else {
      lumpEl.innerHTML = items.map((c) => `
        <div class="flex items-center justify-between">
          <span class="flex items-center gap-1.5 t-main"><span class="w-2 h-2 rounded-full" style="background:${c.color};"></span>${c.label}</span>
          <span class="font-bold t-main">${formatBaht(c.perPerson)}</span>
        </div>`).join("") + `
        <div class="border-t pt-1.5 mt-1.5 flex items-center justify-between font-extrabold" style="border-color: var(--card-border);">
          <span class="t-accent">รวมทั้งหมด (${items.length} รายการ)</span>
          <span class="t-accent">${formatBaht(sum)}</span>
        </div>`;
    }
    body.querySelector("#hpSummarySub").textContent = items.length ? `รวม ${items.length} รายการที่เลือก` : "ไม่มียอดค้างชำระ";
    body.querySelector("#hpTotalPreview").textContent = formatBaht(sum);
    const hasPay = sum > 0;
    body.querySelector("#hpQrBox").classList.toggle("hidden", !hasPay);
    body.querySelector("#hpSlipSection").classList.toggle("hidden", !hasPay);
    // เรียกด้วย 2 อาร์กิวเมนต์เพื่อให้ใช้ HOUSE_PROMPTPAY_ID ถูกต้อง
    if (hasPay) renderPromptPayQr(body.querySelector("#hpQrCanvas"), sum);
  };

  const setMode = (m) => {
    payMode = m; playMicroSound("tap");
    body.querySelector("#hpModePill").style.transform = m === "all" ? "translateX(0%)" : "translateX(100%)";
    body.querySelector("#hpBtnAll").style.color = m === "all" ? "var(--accent-text)" : "var(--text-sub)";
    body.querySelector("#hpBtnSplit").style.color = m === "split" ? "var(--accent-text)" : "var(--text-sub)";
    body.querySelector("#hpLumpBox").classList.toggle("hidden", m !== "all");
    body.querySelector("#hpSplitBox").classList.toggle("hidden", m !== "split");
    refreshTotals();
  };

  body.querySelector("#hpBtnAll").addEventListener("click", () => setMode("all"));
  body.querySelector("#hpBtnSplit").addEventListener("click", () => setMode("split"));
  body.querySelectorAll(".hp-cat-cb").forEach((cb) => cb.addEventListener("change", refreshTotals));
  body.querySelector("#hpCopyPpBtn").addEventListener("click", copyPromptPayId);

  body.querySelector("#hpSlipInput").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const statusEl = body.querySelector("#hpOcrStatus");
    const imgEl = body.querySelector("#hpSlipPreview");
    statusEl.classList.remove("hidden");
    statusEl.textContent = "🗜️ กำลังย่อขนาดภาพสลิป...";
    const compressed = await compressSlipImage(file);
    imgEl.src = compressed.dataUrl; imgEl.classList.remove("hidden");
    statusEl.textContent = "🔍 กำลังสแกนยอดเงินด้วย OCR...";
    const ocr = await scanSlipAmount(compressed.dataUrl, (p) => { statusEl.textContent = `🔍 กำลังสแกนสลิป... ${p}%`; });
    statusEl.textContent = ocr.amount ? `✅ อ่านยอดจากสลิปได้ ${formatBaht(ocr.amount)}` : "✅ อัปโหลดสลิปพร้อมบันทึก";
    try { uploadedSlipUrl = (await uploadSlipToImgBB(compressed.base64)).url; } catch (_) { uploadedSlipUrl = compressed.dataUrl; }
  });

  body.querySelector("#hpConfirmBtn").addEventListener("click", async () => {
    const { ids, items, sum } = getSelection();
    if (ids.length === 0 || sum <= 0) return showIsland("กรุณาเลือกรายการที่ต้องการจ่าย", "⚠️");
    const fp = buildSlipFingerprint({ amount: sum, dateStr: getThaiTodayStr(), note: `bill_${member.id}_${ids.join("_")}` });
    const existingHashes = state.monthData?.slipHashes || [];
    if (uploadedSlipUrl && isDuplicateSlip(existingHashes, fp)) {
      playMicroSound("alert"); triggerHaptic([35, 45, 35]);
      return showIsland("🚨 ตรวจพบสลิปซ้ำ! ระบบบล็อกการบันทึกเบิ้ลให้แล้ว", "🚫");
    }

    const memberBills = structuredClone(state.monthData?.memberBills || {});
    if (!memberBills[member.id]) memberBills[member.id] = { rent: false, water: false, electric: false, internet: false };
    ids.forEach((k) => { memberBills[member.id][k] = true; });

    const labelStr = payMode === "all" ? "จ่ายบิลรวมทุกหมวด" : items.map((c) => c.label).join(", ");
    const billTransactions = [
      ...(state.monthData?.billTransactions || []),
      {
        id: `btx_${Date.now()}`,
        memberId: member.id,
        amount: sum,
        date: getThaiTodayStr(),
        label: labelStr,
        slipUrl: uploadedSlipUrl
      }
    ];

    const allFourPaid = BILL_CATEGORIES.every((c) => Boolean(memberBills[member.id][c.key]));
    const stats = { ...(state.globalData?.stats || {}) };
    const uStat = { ...(stats[member.id] || { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 }) };
    uStat.fastPay = (uStat.fastPay || 0) + 1;
    if (allFourPaid) uStat.fullBill = Math.max(1, uStat.fullBill || 0);
    stats[member.id] = uStat;

    playMicroSound("success"); spawnCelebration("confetti", 34); closeSheet();
    showIsland(`${member.name} จ่ายค่าบ้าน ${formatBaht(sum)} สำเร็จ!`, "🏠");
    await Promise.all([
      updateMonthField(state.monthKey, {
        memberBills,
        billTransactions,
        slipHashes: uploadedSlipUrl ? [...existingHashes, fp] : existingHashes
      }),
      updateGlobalField({ stats })
    ]);
  });

  setMode("all");
}

function openWeeklyFundPaySheet(memberId, weekNum, suggestedAmount) {
  playMicroSound("tap");
  const member = getMemberById(memberId);
  const defaultAmt = suggestedAmount || Number(state.monthData?.weeklyTargetPerPerson) || 150;
  let uploadedSlipUrl = "";

  openSheet(
    `💎 โอนเข้ากองกลาง (สัปดาห์ที่ ${weekNum})`,
    `
    <div class="apple-sub rounded-2xl p-3.5 flex items-center justify-between">
      <div><div class="text-xs font-bold t-accent">ยอดโอนเข้าบัญชี</div><div class="text-[10px] t-muted">บันทึกเข้าประวัติและอัปเดตสถานะอัตโนมัติ</div></div>
      <input id="wfAmtInput" type="number" step="0.01" class="apple-sub rounded-xl px-2.5 py-1.5 text-lg font-black t-accent w-28 text-right outline-none" value="${defaultAmt}" />
    </div>
    <div class="apple-sub rounded-2xl p-3.5 flex items-center gap-3.5">
      <div id="wfQrCanvas" class="bg-white p-2 rounded-xl flex-shrink-0 shadow-sm [&_img]:w-24 [&_img]:h-24 [&_canvas]:w-24 [&_canvas]:h-24"></div>
      <div class="min-w-0 flex-1 space-y-1">
        <div class="text-xs font-bold t-main">📱 PromptPay QR (ฝังยอดเป๊ะ)</div>
        <div class="text-[11px] t-muted">พร้อมเพย์: <strong class="t-main">${HOUSE_PROMPTPAY_ID}</strong></div>
        <button id="wfCopyPpBtn" type="button" class="mt-1 px-2.5 py-1 rounded-lg text-[10px] font-bold" style="background: var(--accent-soft); color: var(--accent);">📋 คัดลอกเลข</button>
      </div>
    </div>
    <div class="space-y-2">
      <label class="block text-[11px] font-bold t-muted">📎 แนบสลิปโอนเข้ากองกลาง (ดูย้อนหลังได้ในประวัติ):</label>
      <input id="wfSlipInput" type="file" accept="image/*" class="w-full apple-sub rounded-xl p-2 text-xs t-main" />
      <div id="wfOcrStatus" class="text-[11px] t-accent font-semibold hidden"></div>
      <img id="wfSlipPreview" alt="สลิป" class="hidden max-h-36 rounded-2xl mx-auto border" style="border-color: var(--card-border);" />
      <button id="wfConfirmBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">✅ ยืนยันโอนเข้ากองกลาง</button>
    </div>
  `,
    `ผู้โอน: ${member.emoji} ${member.name}`
  );

  const body = document.getElementById("sheetBody");
  const amtInput = body.querySelector("#wfAmtInput");
  const redrawQr = () => renderPromptPayQr(body.querySelector("#wfQrCanvas"), parseFloat(amtInput.value) || 0);
  setTimeout(redrawQr, 40);
  amtInput.addEventListener("input", redrawQr);
  body.querySelector("#wfCopyPpBtn").addEventListener("click", copyPromptPayId);

  body.querySelector("#wfSlipInput").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const statusEl = body.querySelector("#wfOcrStatus");
    const imgEl = body.querySelector("#wfSlipPreview");
    statusEl.classList.remove("hidden");
    statusEl.textContent = "🗜️ กำลังย่อภาพ & สแกน OCR...";
    const compressed = await compressSlipImage(file);
    imgEl.src = compressed.dataUrl; imgEl.classList.remove("hidden");
    const ocr = await scanSlipAmount(compressed.dataUrl);
    if (ocr.amount) {
      amtInput.value = ocr.amount;
      redrawQr();
      statusEl.textContent = `✅ อ่านยอดจากสลิปได้ ${formatBaht(ocr.amount)}`;
    } else {
      statusEl.textContent = "✅ อัปโหลดสลิปเรียบร้อย";
    }
    try { uploadedSlipUrl = (await uploadSlipToImgBB(compressed.base64)).url; } catch (_) { uploadedSlipUrl = compressed.dataUrl; }
  });

  body.querySelector("#wfConfirmBtn").addEventListener("click", async () => {
    const amount = parseFloat(amtInput.value);
    if (!Number.isFinite(amount) || amount <= 0) return showIsland("กรุณากรอกยอดเงินให้ถูกต้อง", "⚠️");

    const fp = buildSlipFingerprint({ amount, dateStr: getThaiTodayStr(), note: `fund_${member.id}_w${weekNum}` });
    const existingHashes = state.monthData?.slipHashes || [];
    if (uploadedSlipUrl && isDuplicateSlip(existingHashes, fp)) {
      playMicroSound("alert"); triggerHaptic([35, 45, 35]);
      return showIsland("🚨 ตรวจพบสลิปซ้ำในเดือนนี้!", "🚫");
    }

    const fundDeposits = [
      ...(state.monthData?.fundDeposits || []),
      {
        id: `fd_${Date.now()}`,
        memberId: member.id,
        amount,
        date: getThaiTodayStr(),
        note: `สมทบกองกลาง สัปดาห์ ${weekNum}`,
        purpose: "general",
        slipUrl: uploadedSlipUrl
      }
    ];

    const stats = { ...(state.globalData?.stats || {}) };
    const uStat = { ...(stats[member.id] || { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 }) };
    uStat.fastPay = (uStat.fastPay || 0) + 1;
    stats[member.id] = uStat;

    playMicroSound("success"); spawnCelebration("confetti", 30); closeSheet();
    showIsland(`${member.name} โอนเข้ากองกลาง +${formatBaht(amount)} แล้ว!`, "💎");
    await Promise.all([
      updateMonthField(state.monthKey, {
        fundDeposits,
        slipHashes: uploadedSlipUrl ? [...existingHashes, fp] : existingHashes
      }),
      updateGlobalField({ stats })
    ]);
  });
}

function openSettlementPaySheet(fromId, toId, amount) {
  playMicroSound("tap");
  const fromM = getMemberById(fromId);
  const toM = getMemberById(toId);
  let uploadedSlipUrl = "";

  openSheet(
    "⚖️ โอนเคลียร์ยอด & แนบสลิป",
    `
    <div class="apple-sub rounded-2xl p-3.5 flex items-center justify-between">
      <div><div class="text-xs font-bold t-main">${fromM.emoji} ${fromM.name} ➔ ${toM.emoji} ${toM.name}</div><div class="text-[10px] t-muted">ยอดโอนคืนสำรองจ่าย</div></div>
      <div class="text-xl font-black t-warning">${formatBaht(amount)}</div>
    </div>
    <div class="apple-sub rounded-2xl p-3.5 flex items-center gap-3.5">
      <div id="stQrCanvas" class="bg-white p-2 rounded-xl flex-shrink-0 shadow-sm [&_img]:w-24 [&_img]:h-24 [&_canvas]:w-24 [&_canvas]:h-24"></div>
      <div class="min-w-0 flex-1 space-y-1">
        <div class="text-xs font-bold t-main">📱 PromptPay QR</div>
        <div class="text-[11px] t-muted">พร้อมเพย์: <strong class="t-main">${HOUSE_PROMPTPAY_ID}</strong></div>
        <button id="stCopyPpBtn" type="button" class="mt-1 px-2.5 py-1 rounded-lg text-[10px] font-bold" style="background: var(--accent-soft); color: var(--accent);">📋 คัดลอกเลข</button>
      </div>
    </div>
    <input id="stSlipInput" type="file" accept="image/*" class="w-full apple-sub rounded-xl p-2 text-xs t-main" />
    <img id="stSlipPreview" alt="สลิป" class="hidden max-h-36 rounded-2xl mx-auto border" style="border-color: var(--card-border);" />
    <button id="stConfirmBtn" type="button" class="btn-accent w-full py-3.5 rounded-2xl text-sm font-bold">✅ ยืนยันโอนคืนแล้ว</button>
  `
  );

  const body = document.getElementById("sheetBody");
  setTimeout(() => renderPromptPayQr(body.querySelector("#stQrCanvas"), amount), 40);
  body.querySelector("#stCopyPpBtn").addEventListener("click", copyPromptPayId);
  body.querySelector("#stSlipInput").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressSlipImage(file);
    const imgEl = body.querySelector("#stSlipPreview");
    imgEl.src = compressed.dataUrl; imgEl.classList.remove("hidden");
    try { uploadedSlipUrl = (await uploadSlipToImgBB(compressed.base64)).url; } catch (_) { uploadedSlipUrl = compressed.dataUrl; }
  });
  body.querySelector("#stConfirmBtn").addEventListener("click", async () => {
    const settlements = [
      ...(state.monthData?.settlements || []),
      {
        id: `st_${Date.now()}`,
        fromId,
        toId,
        fromLabel: fromM.name,
        toLabel: toM.name,
        note: `${fromM.name} โอนคืนให้ ${toM.name}`,
        amount,
        date: getThaiTodayStr(),
        slipUrl: uploadedSlipUrl
      }
    ];
    playMicroSound("success"); spawnCelebration("gold", 30); closeSheet();
    showIsland(`บันทึกการโอนคืน ${formatBaht(amount)} แล้ว`, "⚖️");
    await updateMonthField(state.monthKey, { settlements });
  });
}

// ==========================================================================
// 9. FIREBASE MUTATIONS
// ==========================================================================
async function adjustWeeklyRate(delta) {
  const cur = Number(state.monthData?.weeklyTargetPerPerson) || 150;
  const next = Math.max(50, cur + delta);
  playMicroSound("tap");
  showIsland(`ปรับเป้ากองกลางเป็น ${next} ฿/สัปดาห์`, "📅");
  await updateMonthField(state.monthKey, { weeklyTargetPerPerson: next });
}

async function completeRoutine(routineId) {
  if (!state.globalData) return;
  const routines = [...(state.globalData.routines || [])];
  const idx = routines.findIndex((r) => r.id === routineId);
  if (idx === -1) return;
  routines[idx] = { ...routines[idx], doneThisWeek: true };

  const stats = { ...(state.globalData.stats || {}) };
  const uStat = { ...(stats[state.currentUserId] || { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 }) };
  uStat.dutyDone = (uStat.dutyDone || 0) + 1;
  stats[state.currentUserId] = uStat;

  playMicroSound("success"); triggerHaptic(18); spawnCelebration("confetti", 28);
  showIsland(`ทำ "${routines[idx].title}" เสร็จแล้ว!`, "✅");
  await updateGlobalField({ routines, stats });
}

async function advanceRoutineQueue(routineId) {
  if (!state.globalData) return;
  const routines = [...(state.globalData.routines || [])];
  const idx = routines.findIndex((r) => r.id === routineId);
  if (idx === -1) return;
  const r = routines[idx];
  const qLen = Math.max(1, (r.queue || MEMBERS.map((m) => m.id)).length);
  routines[idx] = { ...r, currentIndex: ((Number(r.currentIndex) || 0) + 1) % qLen, doneThisWeek: false };
  playMicroSound("tap");
  showIsland(`วนคิว "${r.title}" ไปคนถัดไปแล้ว`, "🔄");
  await updateGlobalField({ routines });
}

async function toggleFuelParticipant(memberId) {
  if (!state.monthData) return;
  const fuel = structuredClone(state.monthData.fuel || { totalCost: 0, participants: {}, isFilled: false });
  fuel.participants[memberId] = fuel.participants?.[memberId] === false;
  playMicroSound("tap");
  await updateMonthField(state.monthKey, { fuel });
}

// ==========================================================================
// 10. COSMETIC STUDIO (WITH LOCK CONDITIONS) & OTHER SHEETS
// ==========================================================================
function openCosmeticSheet() {
  playMicroSound("tap");
  const prefs = getUserPrefs();
  const mode = prefs.mode === "light" ? "light" : "dark";
  const tiers = [
    { key: "normal", label: "⚪ Normal" },
    { key: "premium", label: "💎 Premium" },
    { key: "pro", label: "✨ Pro" },
    { key: "promax", label: "👑 Pro Max" },
    { key: "plus", label: "🎉 Plus!" }
  ];

  openSheet(
    "🎨 Cosmetic Studio",
    `
    <div class="seg-2">
      <div class="seg-2-pill" style="transform: translateX(${mode === "light" ? "0%" : "100%"});"></div>
      <button type="button" data-set-mode="light" class="seg-btn" style="color:${mode === "light" ? "var(--accent-text)" : "var(--text-sub)"};">☀️ โหมดสว่าง</button>
      <button type="button" data-set-mode="dark" class="seg-btn" style="color:${mode === "dark" ? "var(--accent-text)" : "var(--text-sub)"};">🌙 โหมดมืด</button>
    </div>

    <div class="text-xs font-extrabold t-main pt-2">🪩 พื้นผิวการ์ด (ปลดล็อกจากรางวัล)</div>
    <div class="grid grid-cols-2 gap-2">
      ${SURFACE_OPTIONS.map((s) => {
        const unlocked = isCosmeticUnlocked(s.reqAch);
        const active = unlocked && prefs.surface === s.id;
        return `
          <button type="button" data-pick-surface="${s.id}" class="apple-sub p-2.5 rounded-2xl text-left border-2 ${unlocked ? "" : "opacity-55"}" style="border-color:${active ? "var(--accent)" : "var(--card-border)"};">
            <div class="flex justify-between items-center"><span>${s.icon}</span><span class="text-[9px] font-bold">${active ? "✓ ใช้" : unlocked ? "เลือก" : "🔒"}</span></div>
            <div class="text-xs font-bold t-main mt-0.5">${s.name}</div>
            <div class="text-[10px] t-muted leading-snug">${unlocked ? s.desc : `ปลดล็อก: ${getAchTitle(s.reqAch)}`}</div>
          </button>`;
      }).join("")}
    </div>

    <div class="text-xs font-extrabold t-main pt-2">✨ Shader &amp; Overlay FX (เปิดซ้อนได้)</div>
    <div class="grid grid-cols-2 gap-2">
      ${SHADER_FX_LIST.map((fx) => {
        const unlocked = isCosmeticUnlocked(fx.reqAch);
        const on = unlocked && Boolean(prefs.fx?.[fx.key]);
        return `
          <button type="button" data-toggle-fx="${fx.key}" class="apple-sub p-2.5 rounded-2xl text-left border-2 ${unlocked ? "" : "opacity-55"}" style="border-color:${on ? "var(--accent)" : "var(--card-border)"};">
            <div class="flex justify-between items-center"><span>${fx.icon}</span><span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full ${on ? "btn-accent" : "apple-sub t-muted"}">${on ? "ON" : unlocked ? "OFF" : "🔒"}</span></div>
            <div class="text-xs font-bold t-main mt-1">${fx.name}</div>
            <div class="text-[10px] t-muted">${unlocked ? fx.desc : `ปลดล็อก: ${getAchTitle(fx.reqAch)}`}</div>
          </button>`;
      }).join("")}
    </div>

    <div class="text-xs font-extrabold t-main pt-2">🖼️ กรอบอวตารเรืองแสง</div>
    <div class="flex flex-wrap gap-2">
      ${AVATAR_FRAMES.map((f) => {
        const unlocked = isCosmeticUnlocked(f.reqAch);
        const active = unlocked && prefs.avatarFrame === f.id;
        return `<button type="button" data-pick-frame="${f.id}" class="px-3 py-1.5 rounded-full text-xs font-bold ${active ? "btn-accent" : "apple-sub t-main"} ${unlocked ? "" : "opacity-55"}">${unlocked ? "" : "🔒 "}${f.name}</button>`;
      }).join("")}
    </div>

    ${tiers.map((tier) => {
      const list = THEMES.filter((t) => t.tier === tier.key);
      return `
        <div class="pt-2 space-y-2">
          <div class="text-xs font-extrabold t-main">${tier.label}</div>
          <div class="grid grid-cols-2 gap-2">
            ${list.map((t) => {
              const p = t[mode];
              const active = prefs.theme === t.id;
              return `
                <button type="button" data-pick-theme="${t.id}" class="apple-sub p-2 rounded-2xl text-left space-y-1.5 border-2" style="border-color:${active ? "var(--accent)" : "var(--card-border)"};">
                  <div class="h-8 rounded-xl flex items-center justify-between px-2" style="background: linear-gradient(135deg, ${p.preview[0]}, ${p.preview[1]});">
                    <span>${t.icon}</span><span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-black/50 text-white">${mode === "light" ? "Light" : "Dark"}</span>
                  </div>
                  <div class="text-xs font-bold t-main truncate">${t.name}</div>
                </button>`;
            }).join("")}
          </div>
        </div>`;
    }).join("")}
  `,
    `บันทึกแยกเฉพาะของ ${getActiveMember().name}`
  );

  const body = document.getElementById("sheetBody");
  body.querySelectorAll("[data-set-mode]").forEach((b) => b.addEventListener("click", () => {
    const p = getUserPrefs(); p.mode = b.getAttribute("data-set-mode"); saveUserPrefs(p); applyAppearance(); openCosmeticSheet();
  }));
  body.querySelectorAll("[data-pick-surface]").forEach((b) => b.addEventListener("click", () => {
    const sObj = SURFACE_OPTIONS.find((x) => x.id === b.getAttribute("data-pick-surface"));
    if (!sObj || !isCosmeticUnlocked(sObj.reqAch)) {
      playMicroSound("alert"); return showIsland(`ปลดล็อกได้เมื่อทำรางวัล "${getAchTitle(sObj?.reqAch)}" สำเร็จ`, "🔒");
    }
    const p = getUserPrefs(); p.surface = sObj.id; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); openCosmeticSheet();
  }));
  body.querySelectorAll("[data-toggle-fx]").forEach((b) => b.addEventListener("click", () => {
    const fxObj = SHADER_FX_LIST.find((x) => x.key === b.getAttribute("data-toggle-fx"));
    if (!fxObj || !isCosmeticUnlocked(fxObj.reqAch)) {
      playMicroSound("alert"); return showIsland(`ปลดล็อกได้เมื่อทำรางวัล "${getAchTitle(fxObj?.reqAch)}" สำเร็จ`, "🔒");
    }
    const p = getUserPrefs(); p.fx = p.fx || {}; p.fx[fxObj.key] = !p.fx[fxObj.key]; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); openCosmeticSheet();
  }));
  body.querySelectorAll("[data-pick-frame]").forEach((b) => b.addEventListener("click", () => {
    const fObj = AVATAR_FRAMES.find((x) => x.id === b.getAttribute("data-pick-frame"));
    if (!fObj || !isCosmeticUnlocked(fObj.reqAch)) {
      playMicroSound("alert"); return showIsland(`ปลดล็อกได้เมื่อทำรางวัล "${getAchTitle(fObj?.reqAch)}" สำเร็จ`, "🔒");
    }
    const p = getUserPrefs(); p.avatarFrame = fObj.id; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); openCosmeticSheet();
  }));
  body.querySelectorAll("[data-pick-theme]").forEach((b) => b.addEventListener("click", () => {
    const p = getUserPrefs(); p.theme = b.getAttribute("data-pick-theme"); saveUserPrefs(p); playMicroSound("unlock"); applyAppearance(); openCosmeticSheet();
  }));
}

function openDutySettingsSheet() {
  playMicroSound("tap");
  const routines = state.globalData?.routines || [];
  openSheet(
    "⚙️ ตั้งค่าเวร & กิจวัตรประจำบ้าน",
    `
    <div class="flex gap-2">
      <input id="newRoutineIcon" class="apple-sub rounded-xl px-2 py-2 text-center w-14 t-main outline-none" value="🧹" />
      <input id="newRoutineTitle" class="apple-sub rounded-xl px-3 py-2 text-xs t-main flex-1 outline-none" placeholder="ชื่อเวร เช่น ล้างห้องน้ำ / ซื้อน้ำดื่ม" />
    </div>
    <div class="flex gap-2">
      <select id="newRoutineDay" class="apple-sub rounded-xl px-3 py-2 text-xs t-main flex-1 outline-none" style="background: var(--card-solid);">
        ${DAY_FULL_TH.map((d, i) => `<option value="${i}">ทุก${d}</option>`).join("")}
      </select>
      <button id="saveNewRoutineBtn" type="button" class="btn-accent px-4 py-2 rounded-xl text-xs font-bold">+ เพิ่มเวร</button>
    </div>
    <div class="space-y-2 pt-2">
      ${routines.map((r, rIdx) => {
        const qMembers = (r.queue || MEMBERS.map((m) => m.id)).map((id) => MEMBERS.find((m) => m.id === id)).filter(Boolean);
        return `
          <div class="apple-sub rounded-2xl p-3 space-y-2">
            <div class="flex items-center justify-between">
              <div><div class="text-xs font-bold t-main">${r.icon || "📌"} ${r.title}</div><div class="text-[10px] t-muted">ทุก${DAY_FULL_TH[r.dayOfWeek] || "-"}</div></div>
              <button type="button" data-del-routine="${rIdx}" class="apple-sub px-2.5 py-1 rounded-xl text-[11px] font-bold t-danger">ลบ</button>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${qMembers.map((m, qIdx) => `
                <span class="px-2 py-1 rounded-full text-[10px] font-bold ${qIdx === (r.currentIndex % qMembers.length) ? "btn-accent" : "apple-sub t-main"}">
                  ${qIdx + 1}. ${m.emoji} ${m.name}
                  ${qIdx > 0 ? `<button type="button" data-move-q="${rIdx}:${qIdx}:up" class="ml-1">▲</button>` : ""}
                  ${qIdx < qMembers.length - 1 ? `<button type="button" data-move-q="${rIdx}:${qIdx}:down" class="ml-1">▼</button>` : ""}
                </span>`).join("")}
            </div>
          </div>`;
      }).join("")}
    </div>
  `
  );

  const body = document.getElementById("sheetBody");
  body.querySelector("#saveNewRoutineBtn")?.addEventListener("click", async () => {
    const title = body.querySelector("#newRoutineTitle").value.trim();
    if (!title) return showIsland("กรุณาใส่ชื่อเวรก่อนครับ", "⚠️");
    const next = [...(state.globalData?.routines || []), {
      id: `r_${Date.now()}`, title,
      icon: body.querySelector("#newRoutineIcon").value.trim() || "📌",
      dayOfWeek: Number(body.querySelector("#newRoutineDay").value) || 0,
      queue: MEMBERS.map((m) => m.id), currentIndex: 0, doneThisWeek: false
    }];
    playMicroSound("success"); await updateGlobalField({ routines: next }); openDutySettingsSheet();
  });
  body.querySelectorAll("[data-move-q]").forEach((btn) => btn.addEventListener("click", async () => {
    const [rIdx, qIdx, dir] = btn.getAttribute("data-move-q").split(":");
    const next = structuredClone(state.globalData?.routines || []);
    const q = next[Number(rIdx)]?.queue || [];
    const swap = dir === "up" ? Number(qIdx) - 1 : Number(qIdx) + 1;
    if (swap < 0 || swap >= q.length) return;
    [q[Number(qIdx)], q[swap]] = [q[swap], q[Number(qIdx)]];
    playMicroSound("tap"); await updateGlobalField({ routines: next }); openDutySettingsSheet();
  }));
  body.querySelectorAll("[data-del-routine]").forEach((btn) => btn.addEventListener("click", async () => {
    const idx = Number(btn.getAttribute("data-del-routine"));
    playMicroSound("alert"); await updateGlobalField({ routines: (state.globalData?.routines || []).filter((_, i) => i !== idx) }); openDutySettingsSheet();
  }));
}

function openSlipOcrSheet() {
  playMicroSound("tap");
  openSheet(
    "🧾 สแกนสลิป OCR & บันทึกสำรองจ่าย",
    `
    <div class="text-xs t-muted">เลือกรูปสลิปเพื่อบีบอัดรูป สแกนยอดเงิน และกันสลิปซ้ำอัตโนมัติ</div>
    <input id="slipFileInput" type="file" accept="image/*" class="w-full apple-sub rounded-xl p-2.5 text-xs t-main" />
    <div id="ocrStatusText" class="text-xs t-accent font-semibold">ยังไม่ได้เลือกรูปสลิป</div>
    <img id="slipPreviewImg" alt="ตัวอย่างสลิป" class="hidden max-h-40 rounded-2xl mx-auto border" style="border-color:var(--card-border);" />
    <input id="advTitleInput" class="w-full apple-sub rounded-xl px-3 py-2.5 text-xs t-main outline-none" placeholder="รายการ เช่น ค่าน้ำแข็ง / ของใช้ในบ้าน" />
    <input id="advAmountInput" type="number" step="0.01" class="w-full apple-sub rounded-xl px-3 py-2.5 text-xs t-main outline-none" placeholder="ยอดเงิน (บาท)" />
    <input id="advDateInput" type="text" class="w-full apple-sub rounded-xl px-3 py-2.5 text-xs t-main outline-none" value="${getThaiTodayStr()}" />
    <button id="saveAdvanceWithSlipBtn" type="button" class="btn-accent w-full py-3 rounded-2xl text-sm font-bold">บันทึกยอดสำรองจ่าย ✓</button>
  `
  );

  const body = document.getElementById("sheetBody");
  let uploadedSlipUrl = "";

  body.querySelector("#slipFileInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const statusEl = body.querySelector("#ocrStatusText");
    const imgEl = body.querySelector("#slipPreviewImg");
    const amtInput = body.querySelector("#advAmountInput");
    statusEl.textContent = "กำลังบีบอัดรูปสลิป...";
    const compressed = await compressSlipImage(file);
    imgEl.src = compressed.dataUrl; imgEl.classList.remove("hidden");
    statusEl.textContent = "กำลังสแกนยอดเงินด้วย OCR...";
    const ocrRes = await scanSlipAmount(compressed.dataUrl, (pct) => { statusEl.textContent = `กำลังอ่านตัวเลขสลิป... ${pct}%`; });
    if (ocrRes.amount) { amtInput.value = ocrRes.amount; statusEl.textContent = `อ่านยอดได้: ${ocrRes.amount} บาท`; }
    else { statusEl.textContent = "อ่านยอดอัตโนมัติไม่ชัด สามารถกรอกยอดเองได้เลย"; }
    try { uploadedSlipUrl = (await uploadSlipToImgBB(compressed.base64)).url; } catch (_) { uploadedSlipUrl = compressed.dataUrl; }
  });

  body.querySelector("#saveAdvanceWithSlipBtn")?.addEventListener("click", async () => {
    const title = body.querySelector("#advTitleInput").value.trim() || "สำรองจ่ายทั่วไป";
    const amount = parseFloat(body.querySelector("#advAmountInput").value);
    const dateStr = body.querySelector("#advDateInput").value.trim();
    if (!Number.isFinite(amount) || amount <= 0) return showIsland("กรุณากรอกยอดเงินให้ถูกต้องครับ", "⚠️");

    const fp = buildSlipFingerprint({ amount, dateStr, note: title });
    const existingHashes = state.monthData?.slipHashes || [];
    if (isDuplicateSlip(existingHashes, fp)) {
      playMicroSound("alert"); triggerHaptic([30, 40, 30]);
      return showIsland("ตรวจพบสลิปหรือรายการซ้ำในเดือนนี้!", "🚫");
    }

    const advances = [...(state.monthData?.advances || []), {
      id: `adv_${Date.now()}`, payerId: state.currentUserId, title, amount, date: dateStr, slipUrl: uploadedSlipUrl, splitWith: MEMBERS.map((m) => m.id)
    }];
    const stats = { ...(state.globalData?.stats || {}) };
    const uStat = { ...(stats[state.currentUserId] || { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 }) };
    uStat.advanceCount = (uStat.advanceCount || 0) + 1;
    stats[state.currentUserId] = uStat;

    playMicroSound("success"); spawnCelebration("confetti", 30); closeSheet();
    showIsland(`บันทึกสำรองจ่าย ${formatBaht(amount)} แล้ว`, "🧾");
    await Promise.all([updateMonthField(state.monthKey, { advances, slipHashes: [...existingHashes, fp] }), updateGlobalField({ stats })]);
  });
}

function openEditBillsSheet() {
  playMicroSound("tap");
  const b = state.monthData?.bills || {};
  openSheet(
    "✏️ ตั้งยอดบิลประจำเดือน",
    `${BILL_CATEGORIES.map((c) => `
      <div>
        <label class="text-[11px] t-muted">${c.label} (บาท)</label>
        <input id="billInput_${c.key}" type="number" step="0.01" class="w-full apple-sub rounded-xl px-3 py-2 text-sm t-main outline-none mt-1" value="${Number(b[c.key]) || 0}" />
      </div>`).join("")}
    <button id="saveBillsBtn" type="button" class="btn-accent w-full py-3 rounded-2xl text-sm font-bold mt-2">บันทึกยอดบิล ✓</button>`
  );
  document.getElementById("saveBillsBtn")?.addEventListener("click", async () => {
    const nextBills = { ...b };
    BILL_CATEGORIES.forEach((c) => { nextBills[c.key] = parseFloat(document.getElementById(`billInput_${c.key}`).value) || 0; });
    playMicroSound("success"); closeSheet(); showIsland("อัปเดตยอดบิลเรียบร้อย", "🧾");
    await updateMonthField(state.monthKey, { bills: nextBills });
  });
}

function openEditFuelSheet() {
  playMicroSound("tap");
  openSheet(
    "⛽ กรอกยอดค่าน้ำมัน",
    `<input id="fuelCostInput" type="number" step="0.01" class="w-full apple-sub rounded-xl px-3 py-2.5 text-sm t-main outline-none" value="${Number(state.monthData?.fuel?.totalCost) || 0}" />
     <button id="saveFuelCostBtn" type="button" class="btn-accent w-full py-3 rounded-2xl text-sm font-bold">บันทึกค่าน้ำมัน ✓</button>`
  );
  document.getElementById("saveFuelCostBtn")?.addEventListener("click", async () => {
    const fuel = structuredClone(state.monthData?.fuel || { totalCost: 0, participants: {}, isFilled: false });
    fuel.totalCost = parseFloat(document.getElementById("fuelCostInput").value) || 0;
    fuel.isFilled = false;
    playMicroSound("success"); closeSheet(); showIsland(`อัปเดตค่าน้ำมัน ${formatBaht(fuel.totalCost)}`, "⛽");
    await updateMonthField(state.monthKey, { fuel });
  });
}

function openAchievementsSheet() {
  playMicroSound("tap");
  const unlocked = getUnlockedAchievementIds();
  openSheet(
    "🏆 ความสำเร็จ & รางวัลปลดล็อก Cosmetic",
    ACHIEVEMENTS.map((a) => {
      const done = unlocked.includes(a.id);
      return `
        <div class="apple-sub rounded-2xl p-3 space-y-1.5 border" style="border-color:${done ? "var(--success)" : "var(--card-border)"};">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <span class="w-9 h-9 rounded-xl flex items-center justify-center text-lg" style="background:var(--accent-soft);">${done ? a.icon : "🔒"}</span>
              <div><div class="text-xs font-bold t-main">${a.title}</div><div class="text-[10px] t-muted">${a.desc}</div></div>
            </div>
            <span class="text-[10px] font-bold ${done ? "t-success" : "t-muted"}">${done ? "ปลดล็อกแล้ว" : "ล็อกอยู่"}</span>
          </div>
          <div class="text-[10px] font-semibold t-accent">🎁 รางวัล: ${a.reward}</div>
        </div>`;
    }).join(""),
    `ปลดล็อกแล้ว ${unlocked.length} / ${ACHIEVEMENTS.length} รางวัล`
  );
}

// ==========================================================================
// 11. SPOTLIGHT TOUR, NAVIGATION & BOOTSTRAP
// ==========================================================================
const TOUR_STEPS = [
  { target: "#btnMemberPill", title: "👤 สลับตัวตนสมาชิก", desc: "แตะที่นี่เพื่อเปลี่ยนชื่อ ระบบจะจำตัวตนและธีมแยกเฉพาะเครื่องนี้" },
  { target: "#btnQuickSurface", title: "💧 สลับพื้นผิวทันใจ", desc: "สลับพื้นผิวที่ปลดล็อกแล้วได้ทันที" },
  { target: "#btnThemes", title: "🎨 Cosmetic Studio", desc: "เลือก 16 ธีม, Light/Dark Mode และปลดล็อก Surface / FX จากรางวัล" },
  { target: "#bottomDock", title: "📱 แถบเมนูลอย 5 แท็บ", desc: "สลับดูหน้าหลัก บิลบ้าน กองกลาง ปั๊มน้ำมัน และตั้งค่าได้สะดวก" }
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

function switchTab(tab) {
  playMicroSound("tap");
  state.currentTab = tab;
  ["home", "bills", "fund", "fuel", "more"].forEach((t) => {
    document.getElementById(`view-${t}`)?.classList.toggle("hidden", t !== tab);
    const dock = document.getElementById(`dock-${t}`);
    if (dock) {
      dock.style.background = t === tab ? "var(--accent-soft)" : "transparent";
      dock.style.color = t === tab ? "var(--accent)" : "var(--text-sub)";
    }
  });
  if (tab === "fund" && state.fundTab === "history") renderFundTab();
  syncCardEffects();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function bindMonthSubscription() {
  if (typeof state.unsubMonth === "function") state.unsubMonth();
  state.monthKey = getCurrentMonthKey(state.monthOffset);
  renderDateAndMonth();
  state.unsubMonth = await subscribeMonthData(state.monthKey, (data) => {
    state.monthData = data;
    renderAllViews();
  });
}

function bindEvents() {
  document.querySelectorAll("#bottomDock [data-tab]").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab"))));
  document.querySelectorAll("#view-fund [data-fund-tab]").forEach((btn) => btn.addEventListener("click", () => {
    playMicroSound("tap"); state.fundTab = btn.getAttribute("data-fund-tab"); renderFundTab();
  }));

  document.getElementById("btnMemberPill")?.addEventListener("click", () => openIdentityModal(false));
  document.getElementById("moreIdentityBtn")?.addEventListener("click", () => openIdentityModal(false));
  document.getElementById("identityCloseBtn")?.addEventListener("click", () => document.getElementById("identityModal").classList.add("hidden"));
  document.getElementById("identityModal")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget && e.currentTarget.dataset.mandatory !== "1") e.currentTarget.classList.add("hidden");
  });

  document.getElementById("btnModeToggle")?.addEventListener("click", () => {
    const p = getUserPrefs(); p.mode = p.mode === "dark" ? "light" : "dark"; saveUserPrefs(p); playMicroSound("tap"); applyAppearance();
  });
  document.getElementById("btnQuickSurface")?.addEventListener("click", () => {
    const unlockedSurfaces = SURFACE_OPTIONS.filter((s) => isCosmeticUnlocked(s.reqAch));
    const p = getUserPrefs();
    const idx = unlockedSurfaces.findIndex((s) => s.id === p.surface);
    const next = unlockedSurfaces[(idx + 1) % unlockedSurfaces.length] || unlockedSurfaces[0];
    p.surface = next.id; saveUserPrefs(p); playMicroSound("tap"); applyAppearance();
    showIsland(`เปลี่ยนพื้นผิวเป็น ${next.name}`, next.icon);
  });

  [document.getElementById("btnThemes"), document.getElementById("headerSurfacePill"), document.getElementById("homeActiveFxBadge"), document.getElementById("homeAvatarWrap"), document.getElementById("moreStudioBtn")]
    .forEach((el) => el?.addEventListener("click", openCosmeticSheet));

  [document.getElementById("openDutySettingsBtn"), document.getElementById("moreRoutineBtn")].forEach((el) => el?.addEventListener("click", openDutySettingsSheet));
  [document.getElementById("btnOpenAchFromHome"), document.getElementById("moreAchBtn")].forEach((el) => el?.addEventListener("click", openAchievementsSheet));
  [document.getElementById("btnGuide"), document.getElementById("moreTourBtn")].forEach((el) => el?.addEventListener("click", startTour));

  document.getElementById("homeTileBills")?.addEventListener("click", () => switchTab("bills"));
  document.getElementById("homeTileFuel")?.addEventListener("click", () => switchTab("fuel"));
  document.getElementById("editBillsBtn")?.addEventListener("click", openEditBillsSheet);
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

  document.getElementById("moreSplashBtn")?.addEventListener("click", () => {
    const sp = document.getElementById("splashScreen");
    sp.classList.remove("hide");
    setTimeout(() => sp.classList.add("hide"), 950);
  });

  document.getElementById("prevMonthBtn")?.addEventListener("click", async () => { state.monthOffset -= 1; await bindMonthSubscription(); });
  document.getElementById("nextMonthBtn")?.addEventListener("click", async () => { state.monthOffset += 1; await bindMonthSubscription(); });

  document.getElementById("closeSheetBtn")?.addEventListener("click", closeSheet);
  document.getElementById("sheetBackdrop")?.addEventListener("click", (e) => { if (e.target === e.currentTarget) closeSheet(); });

  document.getElementById("tourSkipBtn")?.addEventListener("click", endTour);
  document.getElementById("tourPrevBtn")?.addEventListener("click", () => { tourIdx = Math.max(0, tourIdx - 1); renderTourStep(); });
  document.getElementById("tourNextBtn")?.addEventListener("click", () => {
    if (tourIdx >= TOUR_STEPS.length - 1) endTour(); else { tourIdx += 1; renderTourStep(); }
  });
}

async function bootstrap() {
  initFxCanvas();
  bindEvents();
  applyAppearance();
  switchTab("home");

  state.unsubGlobal = await subscribeHouseGlobal((gData) => {
    state.globalData = gData;
    applyAppearance();
  });

  await bindMonthSubscription();

  const bar = document.getElementById("splashBar");
  if (bar) bar.style.width = "100%";
  document.getElementById("splashMeta").textContent = "ซิงก์ข้อมูลพร้อมใช้งาน";

  setTimeout(() => {
    document.getElementById("splashScreen")?.classList.add("hide");
    if (state.needsFirstTimeIdentity) openIdentityModal(true);
  }, 550);
}

bootstrap();
// ... existing code ...
  {
    id: "songkran", name: "Songkran Splash", tier: "plus", tierLabel: "Plus!", icon: "💦",
    light: makePalette("light", { bgBase: "#ecfeff", bgGrad: "radial-gradient(circle at 18% 12%, rgba(6,182,212,0.24), transparent 46%), radial-gradient(circle at 84% 82%, rgba(250,204,21,0.20), transparent 48%), linear-gradient(165deg, #e0f9fc 0%, #f5feff 60%, #fef9c3 100%)", accent: "#0891b2", accent2: "#eab308", promaxBorder: "linear-gradient(135deg, #06b6d4 0%, #eab308 50%, #ec4899 100%)", fuelTop: "#22d3ee", fuelMid: "#0891b2", fuelBot: "#0284c7", preview: ["#cffafe", "#0891b2"] }),
    dark: makePalette("dark", { bgBase: "#061b29", bgGrad: "radial-gradient(circle at 18% 12%, rgba(6,182,212,0.34), transparent 46%), radial-gradient(circle at 84% 82%, rgba(250,204,21,0.24), transparent 48%), linear-gradient(160deg, #051622 0%, #0b2d42 55%, #061b29 100%)", cardBg: "rgba(11, 42, 62, 0.86)", cardSolid: "#0b2a3e", glassBar: "rgba(6, 26, 40, 0.86)", textMain: "#ecfeff", textSub: "#67e8f9", accent: "#06b6d4", accent2: "#facc15", accentText: "#041d29", promaxBorder: "linear-gradient(135deg, #22d3ee 0%, #facc15 50%, #f472b6 100%)", fuelTop: "#67e8f9", fuelMid: "#06b6d4", fuelBot: "#0284c7", preview: ["#0b2a3e", "#06b6d4"] })
  }
];

// เงื่อนไขปลดล็อกตามระดับธีม (เริ่มต้นปลดล็อกเฉพาะ Normal เท่านั้น)
const TIER_REQ_ACH = {
  normal: null,
  premium: "ach_fast_pay",
  pro: "ach_full_bill",
  plus: "ach_fuel_or_slips",
  promax: "ach_liquid_legend"
};

const RARITY_STYLES = {
  Normal: "background: rgba(148,163,184,0.20); color: #94a3b8;",
  Uncommon: "background: rgba(52,211,153,0.18); color: #34d399;",
  Rare: "background: rgba(56,189,248,0.20); color: #38bdf8;",
  Epic: "background: rgba(168,85,247,0.22); color: #c084fc;",
  Legendary: "background: rgba(251,191,36,0.22); color: #fbbf24;",
  Mythic: "background: linear-gradient(135deg, rgba(236,72,153,0.28), rgba(56,189,248,0.28)); color: #f472b6;"
};

// รางวัลความสำเร็จตามระดับความ Rare (Normal -> Uncommon -> Rare -> Epic -> Legendary -> Mythic)
const ACHIEVEMENTS = [
  {
    id: "ach_fast_pay", rarity: "Uncommon", icon: "⚡", title: "นักจ่ายสายไว",
    desc: "โอนจ่ายบิลบ้านหรือกองกลางครบ 2 ครั้ง",
    reward: "ธีม Premium (3 ธีม) + กรอบ ⚡ สายฟ้าโอนไว",
    progress: (s) => [Math.min(2, s.fastPay || 0), 2],
    check: (s) => (s.fastPay || 0) >= 2
  },
  {
    id: "ach_duty_2", rarity: "Uncommon", icon: "🧹", title: "มือใหม่หัดทำเวร",
    desc: "ทำเวรประจำบ้านสำเร็จครบ 2 รอบ",
    reward: "Shader FX 🔦 Spotlight Aura",
    progress: (s) => [Math.min(2, s.dutyDone || 0), 2],
    check: (s) => (s.dutyDone || 0) >= 2
  },
  {
    id: "ach_full_bill", rarity: "Rare", icon: "🏠", title: "เคลียร์ครบจบในเดือนเดียว",
    desc: "จ่ายบิลบ้านครบทั้ง 4 หมวดอย่างน้อย 1 เดือน",
    reward: "ธีม Pro (4 ธีม) + ✨ Ambient Edge Glow",
    progress: (s) => [Math.min(1, s.fullBill || 0), 1],
    check: (s) => (s.fullBill || 0) >= 1
  },
  {
    id: "ach_advance_2", rarity: "Rare", icon: "💳", title: "ผู้สำรองจ่ายใจป้ำ",
    desc: "สำรองจ่ายซื้อของเข้าบ้านครบ 2 ครั้ง",
    reward: "กรอบ 👑 ป๋าเปย์ทองคำ + 🏮 Lantern Ember",
    progress: (s) => [Math.min(2, s.advanceCount || 0), 2],
    check: (s) => (s.advanceCount || 0) >= 2
  },
  {
    id: "ach_duty_5", rarity: "Rare", icon: "✨", title: "ยอดนักเวรประจำบ้าน",
    desc: "ทำเวรประจำบ้านสำเร็จครบ 5 รอบ",
    reward: "🧊 Frosted Ceramic + กรอบ 🌸 + ❄️ Frost Rim",
    progress: (s) => [Math.min(5, s.dutyDone || 0), 5],
    check: (s) => (s.dutyDone || 0) >= 5
  },
  {
    id: "ach_fuel_or_slips", rarity: "Epic", icon: "⛽", title: "สายซิ่งหรือสายสลิป",
    desc: "ปิดรอบค่าน้ำมันครบ 3 รอบ หรือแนบสลิปจริงรวม 6 ใบ",
    reward: "ธีม Plus! (4 ธีมเทศกาล) + ⚡ Cyber Scanline",
    progress: (s) => ((s.fuelPaid || 0) >= 3 ? [3, 3] : [Math.min(6, s.totalSlips || 0), 6]),
    check: (s) => (s.fuelPaid || 0) >= 3 || (s.totalSlips || 0) >= 6
  },
  {
    id: "ach_slip_master", rarity: "Epic", icon: "🧾", title: "เจ้าพ่อหลักฐานสลิป",
    desc: "แนบสลิปโอนเงินจริงครบ 10 ใบ",
    reward: "Shader FX 🌌 Spatial Depth 3D",
    progress: (s) => [Math.min(10, s.totalSlips || 0), 10],
    check: (s) => (s.totalSlips || 0) >= 10
  },
  {
    id: "ach_liquid_legend", rarity: "Legendary", icon: "💧", title: "ตำนานกระจกใส (Liquid Legend)",
    desc: "ปลดล็อกรางวัลย่อยครบ 4 รางวัล และแนบสลิปจริงครบ 8 ใบ",
    reward: "💧 Liquid Glass + ธีม Pro Max (3 ธีม)",
    isMeta: true,
    progress: (s, subCount) => [Math.min(4, subCount) + Math.min(8, s.totalSlips || 0), 12],
    check: (s, subCount) => subCount >= 4 && (s.totalSlips || 0) >= 8
  },
  {
    id: "ach_mythic_king", rarity: "Mythic", icon: "👑", title: "ราชันย์แห่งบ้านพักเรา",
    desc: "ปลดล็อกรางวัลย่อยครบ 6 รางวัล",
    reward: "🪩 Holographic Foil + กรอบ 🌌 ไซเบอร์ฮาโล",
    isMeta: true,
    progress: (_s, subCount) => [Math.min(6, subCount), 6],
    check: (_s, subCount) => subCount >= 6
  }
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
// ... existing code ...
  const getWeekStatus = (memberId, weekNum) => {
    const deposited = byMember[memberId]?.total || 0;
    const neededCumulative = weekNum * rate;
    const isPaid = deposited >= neededCumulative;
    const remainingForWeek = isPaid ? 0 : Math.min(rate, Math.round((neededCumulative - deposited) * 100) / 100);
    const latestSlip = [...(byMember[memberId]?.deposits || [])].reverse().find((x) => x.slipUrl || x.url);
    const latestSlipUrl = latestSlip ? (latestSlip.slipUrl || latestSlip.url || "") : "";
    return { deposited, neededCumulative, isPaid, remainingForWeek, latestSlip: latestSlipUrl };
  };

  return { rate, totalCollected, generalDeposits, byMember, getWeekStatus };
}

function getUserPrefs(userId = state.currentUserId) {
  try {
    const raw = localStorage.getItem(`sh_prefs_v2_${userId}`);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  // ค่าเริ่มต้นของทุกคน: ปลดล็อกเฉพาะธีม Normal (Apple Classic) และพื้นผิว Default Glass
  return {
    theme: "apple",
    mode: "dark",
    surface: "default",
    forceSurface: true,
    avatarFrame: "none",
    fx: { spatial: false, glow: false, aura: false, frost: false, lantern: false, scanline: false },
    liteMode: false
  };
}

function saveUserPrefs(prefs, userId = state.currentUserId) {
  localStorage.setItem(`sh_prefs_v2_${userId}`, JSON.stringify(prefs));
}

function getActiveMember() {
  return MEMBERS.find((m) => m.id === state.currentUserId) || MEMBERS[0];
}

function getMemberById(id) {
  return MEMBERS.find((m) => m.id === id) || MEMBERS[0];
}

function getMemberStats(userId = state.currentUserId) {
  return {
    fastPay: 0,
    fullBill: 0,
    advanceCount: 0,
    dutyDone: 0,
    fuelPaid: 0,
    totalSlips: 0,
    ...(state.globalData?.stats?.[userId] || {})
  };
}

function getUnlockedAchievementIds(userId = state.currentUserId) {
  const stats = getMemberStats(userId);
  const unlockedSub = [];
  ACHIEVEMENTS.forEach((a) => {
    if (!a.isMeta && a.check(stats, 0)) unlockedSub.push(a.id);
  });
  const unlockedAll = [...unlockedSub];
  ACHIEVEMENTS.forEach((a) => {
    if (a.isMeta && a.check(stats, unlockedSub.length)) unlockedAll.push(a.id);
  });
  return unlockedAll;
}

function isCosmeticUnlocked(reqAch, userId = state.currentUserId) {
  if (!reqAch) return true;
  return getUnlockedAchievementIds(userId).includes(reqAch);
}

function isThemeUnlocked(themeObj, userId = state.currentUserId) {
  if (!themeObj) return false;
  const reqAch = TIER_REQ_ACH[themeObj.tier] ?? null;
  return isCosmeticUnlocked(reqAch, userId);
}

function getAchTitle(achId) {
  const found = ACHIEVEMENTS.find((a) => a.id === achId);
  return found ? `${found.icon} ${found.title}` : "รางวัลความสำเร็จ";
}
// ... existing code ...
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
// ... existing code ...
  const me = getActiveMember();
  const f = AVATAR_FRAMES.find((x) => x.id === effectiveFrame) || AVATAR_FRAMES[0];
  const surf = SURFACE_OPTIONS.find((s) => s.id === effectiveSurface) || SURFACE_OPTIONS[0];
  const modeShort = mode === "light" ? "Light" : "Dark";
  const fxCount = SHADER_FX_LIST.filter((x) => prefs.fx?.[x.key] && isCosmeticUnlocked(x.reqAch)).length;
// ... existing code ...
  (state.monthData.fundDeposits || []).forEach((d) => {
    const m = getMemberById(d.memberId);
    historyItems.push({
      icon: "📥",
      title: `${m.name} • ${d.note || "โอนเข้ากองกลาง"}`,
      sub: `${m.emoji} โอนเข้าบัญชี • ${d.date || "-"}`,
      amountText: `+${formatBaht(d.amount)}`,
      amountCls: "t-success",
      slipUrl: d.slipUrl || d.url || ""
    });
  });

  const allBillSlips = state.monthData.billTransactions?.length
    ? state.monthData.billTransactions
    : (state.monthData.billSlips || []);

  allBillSlips.forEach((bt) => {
    const m = getMemberById(bt.memberId);
    historyItems.push({
      icon: "🏠",
      title: `${m.name} • ${bt.label || "จ่ายบิลค่าบ้าน"}`,
      sub: `${m.emoji} บิลบ้าน • ${bt.date || "-"}`,
      amountText: `+${formatBaht(bt.amount)}`,
      amountCls: "t-accent",
      slipUrl: bt.slipUrl || bt.url || ""
    });
  });

  (state.monthData.advances || []).forEach((a) => {
    const m = getMemberById(a.payerId);
    historyItems.push({
      icon: "🛒",
      title: `${a.title || "ค่าใช้จ่าย"}`,
      sub: `${m.emoji} ${m.name} สำรองจ่าย • ${a.date || "-"}`,
      amountText: `-${formatBaht(a.amount)}`,
      amountCls: "t-danger",
      slipUrl: a.slipUrl || a.url || ""
    });
  });

  (state.monthData.settlements || []).forEach((s) => {
    const fromM = getMemberById(s.fromId);
    const toM = getMemberById(s.toId);
    historyItems.push({
      icon: "⚖️",
      title: s.note || `${s.fromLabel || fromM.name} ➔ ${s.toLabel || toM.name}`,
      sub: `โอนเคลียร์ยอด • ${s.date || "-"}`,
      amountText: formatBaht(s.amount),
      amountCls: "t-warning",
      slipUrl: s.slipUrl || s.url || ""
    });
  });
// ... existing code ...
  mainCard.querySelector("#confirmFuelBtn")?.addEventListener("click", async () => {
    if (!state.monthData) return;
    const nextFuel = structuredClone(state.monthData.fuel || { totalCost: 0, participants: {}, isFilled: false });
    nextFuel.isFilled = !nextFuel.isFilled;
    playMicroSound(nextFuel.isFilled ? "success" : "tap");
    const tasks = [updateMonthField(state.monthKey, { fuel: nextFuel })];
    if (nextFuel.isFilled) {
      spawnCelebration("aurora", 34);
      const stats = { ...(state.globalData?.stats || {}) };
      const uStat = getMemberStats(state.currentUserId);
      uStat.fuelPaid = (uStat.fuelPaid || 0) + 1;
      stats[state.currentUserId] = uStat;
      tasks.push(updateGlobalField({ stats }));
    }
    showIsland(nextFuel.isFilled ? "ยืนยันเติมน้ำมันเสร็จสิ้น!" : "รีเซ็ตรอบน้ำมันแล้ว", "⛽");
    await Promise.all(tasks);
  });
// ... existing code ...
  const allMemberBillSlips = state.monthData?.billTransactions?.length
    ? state.monthData.billTransactions
    : (state.monthData?.billSlips || []);
  const existingSlips = allMemberBillSlips.filter((t) => t.memberId === member.id);
// ... existing code ...
        ${existingSlips.map((s) => {
          const sUrl = s.slipUrl || s.url || "";
          return `
          <div class="apple-sub rounded-xl p-2.5 flex items-center justify-between text-xs">
            <div class="min-w-0"><div class="font-bold t-main truncate">${s.label}</div><div class="text-[10px] t-muted">${s.date || "-"} • ${formatBaht(s.amount)}</div></div>
            ${sUrl ? `<button type="button" data-hp-view-slip="${sUrl}" data-hp-slip-title="${member.name} • ${s.label}" class="apple-sub px-2.5 py-1 rounded-lg text-[10px] font-bold t-accent">ดูสลิป</button>` : ""}
          </div>`;
        }).join("")}
// ... existing code ...
    const labelStr = payMode === "all" ? "จ่ายบิลรวมทุกหมวด" : items.map((c) => c.label).join(", ");
    const newBillEntry = {
      id: `btx_${Date.now()}`,
      memberId: member.id,
      amount: sum,
      date: getThaiTodayStr(),
      label: labelStr,
      slipUrl: uploadedSlipUrl,
      url: uploadedSlipUrl
    };
    const billTransactions = [...allMemberBillSlips, newBillEntry];

    const allFourPaid = BILL_CATEGORIES.every((c) => Boolean(memberBills[member.id][c.key]));
    const stats = { ...(state.globalData?.stats || {}) };
    const uStat = getMemberStats(member.id);
    uStat.fastPay = (uStat.fastPay || 0) + 1;
    if (uploadedSlipUrl) uStat.totalSlips = (uStat.totalSlips || 0) + 1;
    if (allFourPaid) uStat.fullBill = Math.max(1, uStat.fullBill || 0);
    stats[member.id] = uStat;

    playMicroSound("success"); spawnCelebration("confetti", 34); closeSheet();
    showIsland(`${member.name} จ่ายค่าบ้าน ${formatBaht(sum)} สำเร็จ!`, "🏠");
    await Promise.all([
      updateMonthField(state.monthKey, {
        memberBills,
        billTransactions,
        billSlips: billTransactions,
        slipHashes: uploadedSlipUrl ? [...existingHashes, fp] : existingHashes
      }),
      updateGlobalField({ stats })
    ]);
  });
// ... existing code ...
    const fundDeposits = [
      ...(state.monthData?.fundDeposits || []),
      {
        id: `fd_${Date.now()}`,
        memberId: member.id,
        amount,
        date: getThaiTodayStr(),
        note: `สมทบกองกลาง สัปดาห์ ${weekNum}`,
        purpose: "general",
        slipUrl: uploadedSlipUrl,
        url: uploadedSlipUrl
      }
    ];

    const stats = { ...(state.globalData?.stats || {}) };
    const uStat = getMemberStats(member.id);
    uStat.fastPay = (uStat.fastPay || 0) + 1;
    if (uploadedSlipUrl) uStat.totalSlips = (uStat.totalSlips || 0) + 1;
    stats[member.id] = uStat;

    playMicroSound("success"); spawnCelebration("confetti", 30); closeSheet();
    showIsland(`${member.name} โอนเข้ากองกลาง +${formatBaht(amount)} แล้ว!`, "💎");
    await Promise.all([
      updateMonthField(state.monthKey, {
        fundDeposits,
        slipHashes: uploadedSlipUrl ? [...existingHashes, fp] : existingHashes
      }),
      updateGlobalField({ stats })
    ]);
  });
}
// ... existing code ...
        amount,
        date: getThaiTodayStr(),
        slipUrl: uploadedSlipUrl,
        url: uploadedSlipUrl
      }
    ];
    const tasks = [updateMonthField(state.monthKey, { settlements })];
    if (uploadedSlipUrl) {
      const stats = { ...(state.globalData?.stats || {}) };
      const uStat = getMemberStats(fromId);
      uStat.totalSlips = (uStat.totalSlips || 0) + 1;
      stats[fromId] = uStat;
      tasks.push(updateGlobalField({ stats }));
    }
    playMicroSound("success"); spawnCelebration("gold", 30); closeSheet();
    showIsland(`บันทึกการโอนคืน ${formatBaht(amount)} แล้ว`, "⚖️");
    await Promise.all(tasks);
  });
}
// ... existing code ...
// ==========================================================================
// 10. COSMETIC STUDIO (RARITY-BASED LOCK SYSTEM) & OTHER SHEETS
// ==========================================================================
function openCosmeticSheet() {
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
    `
    <div class="seg-2">
      <div class="seg-2-pill" style="transform: translateX(${mode === "light" ? "0%" : "100%"});"></div>
      <button type="button" data-set-mode="light" class="seg-btn" style="color:${mode === "light" ? "var(--accent-text)" : "var(--text-sub)"};">☀️ โหมดสว่าง</button>
      <button type="button" data-set-mode="dark" class="seg-btn" style="color:${mode === "dark" ? "var(--accent-text)" : "var(--text-sub)"};">🌙 โหมดมืด</button>
    </div>

    <div class="text-xs font-extrabold t-main pt-2">🪩 พื้นผิวการ์ด (ปลดล็อกตามความ Rare)</div>
    <div class="grid grid-cols-2 gap-2">
      ${SURFACE_OPTIONS.map((s) => {
        const unlocked = isCosmeticUnlocked(s.reqAch);
        const active = unlocked && prefs.surface === s.id;
        return `
          <button type="button" data-pick-surface="${s.id}" class="apple-sub p-2.5 rounded-2xl text-left border-2 ${unlocked ? "" : "opacity-55"}" style="border-color:${active ? "var(--accent)" : "var(--card-border)"};">
            <div class="flex justify-between items-center gap-1">
              <span>${s.icon}</span>
              <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="${RARITY_STYLES[s.rarity]}">${s.rarity}</span>
            </div>
            <div class="text-xs font-bold t-main mt-1">${unlocked ? "" : "🔒 "}${s.name}</div>
            <div class="text-[10px] t-muted leading-snug">${unlocked ? (active ? "✓ กำลังใช้งาน" : s.desc) : `เงื่อนไข: ${getAchTitle(s.reqAch)}`}</div>
          </button>`;
      }).join("")}
    </div>

    <div class="text-xs font-extrabold t-main pt-2">✨ Shader &amp; Overlay FX (ล็อกทั้งหมด — ปลดล็อกจากรางวัล)</div>
    <div class="grid grid-cols-2 gap-2">
      ${SHADER_FX_LIST.map((fx) => {
        const unlocked = isCosmeticUnlocked(fx.reqAch);
        const on = unlocked && Boolean(prefs.fx?.[fx.key]);
        return `
          <button type="button" data-toggle-fx="${fx.key}" class="apple-sub p-2.5 rounded-2xl text-left border-2 ${unlocked ? "" : "opacity-55"}" style="border-color:${on ? "var(--accent)" : "var(--card-border)"};">
            <div class="flex justify-between items-center gap-1">
              <span>${fx.icon}</span>
              <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="${RARITY_STYLES[fx.rarity]}">${on ? "ON" : unlocked ? fx.rarity : "🔒 " + fx.rarity}</span>
            </div>
            <div class="text-xs font-bold t-main mt-1">${fx.name}</div>
            <div class="text-[10px] t-muted leading-snug">${unlocked ? fx.desc : `เงื่อนไข: ${getAchTitle(fx.reqAch)}`}</div>
          </button>`;
      }).join("")}
    </div>

    <div class="text-xs font-extrabold t-main pt-2">🖼️ กรอบอวตารเรืองแสง</div>
    <div class="flex flex-wrap gap-2">
      ${AVATAR_FRAMES.map((f) => {
        const unlocked = isCosmeticUnlocked(f.reqAch);
        const active = unlocked && prefs.avatarFrame === f.id;
        return `<button type="button" data-pick-frame="${f.id}" class="px-3 py-1.5 rounded-full text-xs font-bold ${active ? "btn-accent" : "apple-sub t-main"} ${unlocked ? "" : "opacity-55"}">${unlocked ? "" : "🔒 "}${f.name}</button>`;
      }).join("")}
    </div>

    ${tiers.map((tier) => {
      const list = THEMES.filter((t) => t.tier === tier.key);
      const tierReq = TIER_REQ_ACH[tier.key];
      const tierUnlocked = isCosmeticUnlocked(tierReq);
      return `
        <div class="pt-2 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="text-xs font-extrabold t-main">${tierUnlocked ? "" : "🔒 "}${tier.label}</div>
            <span class="text-[9px] font-bold px-2 py-0.5 rounded-full" style="${RARITY_STYLES[tier.rarity]}">${tier.rarity}</span>
          </div>
          ${!tierUnlocked ? `<div class="text-[10px] t-muted -mt-1">ปลดล็อกเมื่อทำสำเร็จ: <strong class="t-accent">${getAchTitle(tierReq)}</strong></div>` : ""}
          <div class="grid grid-cols-2 gap-2">
            ${list.map((t) => {
              const p = t[mode];
              const active = tierUnlocked && prefs.theme === t.id;
              return `
                <button type="button" data-pick-theme="${t.id}" class="apple-sub p-2 rounded-2xl text-left space-y-1.5 border-2 ${tierUnlocked ? "" : "opacity-55"}" style="border-color:${active ? "var(--accent)" : "var(--card-border)"};">
                  <div class="h-8 rounded-xl flex items-center justify-between px-2" style="background: linear-gradient(135deg, ${p.preview[0]}, ${p.preview[1]});">
                    <span>${tierUnlocked ? t.icon : "🔒"}</span><span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-black/50 text-white">${mode === "light" ? "Light" : "Dark"}</span>
                  </div>
                  <div class="text-xs font-bold t-main truncate">${t.name}</div>
                </button>`;
            }).join("")}
          </div>
        </div>`;
    }).join("")}
  `,
    `บันทึกแยกเฉพาะของ ${getActiveMember().name}`
  );

  const body = document.getElementById("sheetBody");
  body.querySelectorAll("[data-set-mode]").forEach((b) => b.addEventListener("click", () => {
    const p = getUserPrefs(); p.mode = b.getAttribute("data-set-mode"); saveUserPrefs(p); applyAppearance(); openCosmeticSheet();
  }));
  body.querySelectorAll("[data-pick-surface]").forEach((b) => b.addEventListener("click", () => {
    const sObj = SURFACE_OPTIONS.find((x) => x.id === b.getAttribute("data-pick-surface"));
    if (!sObj || !isCosmeticUnlocked(sObj.reqAch)) {
      playMicroSound("alert"); return showIsland(`ปลดล็อก ${sObj?.name} เมื่อทำ "${getAchTitle(sObj?.reqAch)}" สำเร็จ`, "🔒");
    }
    const p = getUserPrefs(); p.surface = sObj.id; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); openCosmeticSheet();
  }));
  body.querySelectorAll("[data-toggle-fx]").forEach((b) => b.addEventListener("click", () => {
    const fxObj = SHADER_FX_LIST.find((x) => x.key === b.getAttribute("data-toggle-fx"));
    if (!fxObj || !isCosmeticUnlocked(fxObj.reqAch)) {
      playMicroSound("alert"); return showIsland(`ปลดล็อก ${fxObj?.name} เมื่อทำ "${getAchTitle(fxObj?.reqAch)}" สำเร็จ`, "🔒");
    }
    const p = getUserPrefs(); p.fx = p.fx || {}; p.fx[fxObj.key] = !p.fx[fxObj.key]; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); openCosmeticSheet();
  }));
  body.querySelectorAll("[data-pick-frame]").forEach((b) => b.addEventListener("click", () => {
    const fObj = AVATAR_FRAMES.find((x) => x.id === b.getAttribute("data-pick-frame"));
    if (!fObj || !isCosmeticUnlocked(fObj.reqAch)) {
      playMicroSound("alert"); return showIsland(`ปลดล็อกกรอบนี้เมื่อทำ "${getAchTitle(fObj?.reqAch)}" สำเร็จ`, "🔒");
    }
    const p = getUserPrefs(); p.avatarFrame = fObj.id; saveUserPrefs(p); playMicroSound("tap"); applyAppearance(); openCosmeticSheet();
  }));
  body.querySelectorAll("[data-pick-theme]").forEach((b) => b.addEventListener("click", () => {
    const tObj = THEMES.find((x) => x.id === b.getAttribute("data-pick-theme"));
    if (!tObj || !isThemeUnlocked(tObj)) {
      const reqAch = TIER_REQ_ACH[tObj?.tier];
      playMicroSound("alert"); return showIsland(`ธีมระดับ ${tObj?.tierLabel} ปลดล็อกเมื่อทำ "${getAchTitle(reqAch)}" สำเร็จ`, "🔒");
    }
    const p = getUserPrefs(); p.theme = tObj.id; saveUserPrefs(p); playMicroSound("unlock"); applyAppearance(); openCosmeticSheet();
  }));
}
// ... existing code ...
    const advances = [...(state.monthData?.advances || []), {
      id: `adv_${Date.now()}`, payerId: state.currentUserId, title, amount, date: dateStr, slipUrl: uploadedSlipUrl, url: uploadedSlipUrl, splitWith: MEMBERS.map((m) => m.id)
    }];
    const stats = { ...(state.globalData?.stats || {}) };
    const uStat = getMemberStats(state.currentUserId);
    uStat.advanceCount = (uStat.advanceCount || 0) + 1;
    if (uploadedSlipUrl) uStat.totalSlips = (uStat.totalSlips || 0) + 1;
    stats[state.currentUserId] = uStat;

    playMicroSound("success"); spawnCelebration("confetti", 30); closeSheet();
    showIsland(`บันทึกสำรองจ่าย ${formatBaht(amount)} แล้ว`, "🧾");
    await Promise.all([updateMonthField(state.monthKey, { advances, slipHashes: [...existingHashes, fp] }), updateGlobalField({ stats })]);
  });
}
// ... existing code ...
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
      return `
        <div class="apple-sub rounded-2xl p-3 space-y-2 border" style="border-color:${done ? "var(--success)" : "var(--card-border)"};">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0" style="background:var(--accent-soft);">${done ? a.icon : "🔒"}</span>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-bold t-main">${a.title}</span>
                  <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style="${RARITY_STYLES[a.rarity]}">${a.rarity}</span>
                </div>
                <div class="text-[10px] t-muted mt-0.5">${a.desc}</div>
              </div>
            </div>
            <span class="text-[11px] font-extrabold flex-shrink-0 ${done ? "t-success" : "t-accent"}">${cur}/${target}</span>
          </div>
          <div class="w-full h-1.5 rounded-full overflow-hidden" style="background: var(--track-bg);">
            <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%; background:${done ? "var(--success)" : "linear-gradient(90deg, var(--accent), var(--accent-2))"};"></div>
          </div>
          <div class="text-[10px] font-semibold t-accent">🎁 รางวัล: ${a.reward}</div>
        </div>`;
    }).join(""),
    `ปลดล็อกแล้ว ${unlocked.length} / ${ACHIEVEMENTS.length} รางวัล • สลิปสะสม ${stats.totalSlips} ใบ`
  );
}
// ... existing code ...
