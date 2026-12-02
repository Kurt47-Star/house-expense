// js/app.js — Main Application Controller, UI Rendering, Cosmetics, Routines & Firebase Sync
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
  calculateWeeklyFundSummary,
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
// 1. THEME CATALOG (16 Themes across 5 Tiers: Normal, Premium, Pro, Pro Max, Plus!)
// ==========================================================================
export const THEME_CATALOG = [
  // Normal (2)
  { id: "apple", name: "Apple Classic", tier: "normal", tierLabel: "Normal", icon: "🍎", swatch: "#007aff" },
  { id: "emerald", name: "Minimal Emerald", tier: "normal", tierLabel: "Normal", icon: "🌿", swatch: "#10b981" },

  // Premium (3)
  { id: "matcha", name: "Matcha Zen", tier: "premium", tierLabel: "Premium", icon: "🍵", swatch: "#65913a" },
  { id: "sunset", name: "Sunset Peach", tier: "premium", tierLabel: "Premium", icon: "🍑", swatch: "#ea580c" },
  { id: "ocean", name: "Deep Ocean", tier: "premium", tierLabel: "Premium", icon: "🌊", swatch: "#0284c7" },

  // Pro (4)
  { id: "sakura", name: "Sakura Blossom", tier: "pro", tierLabel: "Pro", icon: "🌸", swatch: "#db2777" },
  { id: "aurora", name: "Midnight Aurora", tier: "pro", tierLabel: "Pro", icon: "🌌", swatch: "#0d9488" },
  { id: "lavender", name: "Lavender Dream", tier: "pro", tierLabel: "Pro", icon: "💜", swatch: "#7c3aed" },
  { id: "golden", name: "Golden Hour", tier: "pro", tierLabel: "Pro", icon: "✨", swatch: "#d97706" },

  // Pro Max (3)
  { id: "cyber", name: "Cyber Neon", tier: "promax", tierLabel: "Pro Max", icon: "⚡", swatch: "#22d3ee" },
  { id: "obsidian", name: "Obsidian Gold", tier: "promax", tierLabel: "Pro Max", icon: "👑", swatch: "#eab308" },
  { id: "prism", name: "Prism Vision", tier: "promax", tierLabel: "Pro Max", icon: "🔮", swatch: "#818cf8" },

  // Plus! (4)
  { id: "christmas", name: "Christmas Frost", tier: "plus", tierLabel: "Plus!", icon: "🎄", swatch: "#ef4444" },
  { id: "halloween", name: "Halloween Night", tier: "plus", tierLabel: "Plus!", icon: "🎃", swatch: "#f97316" },
  { id: "lunar", name: "Lunar Gold", tier: "plus", tierLabel: "Plus!", icon: "🧧", swatch: "#fbbf24" },
  { id: "songkran", name: "Songkran Splash", tier: "plus", tierLabel: "Plus!", icon: "💦", swatch: "#22d3ee" }
];

const SURFACE_OPTIONS = [
  { id: "default", name: "กระจกมาตรฐาน", desc: "โปร่งแสงสมดุล อ่านง่ายทุกสภาพแสง" },
  { id: "liquid", name: "Optical Liquid Glass", desc: "กระจกใสหักเหแสง + Dock ลอย" },
  { id: "ceramic", name: "Frosted Ceramic", desc: "เซรามิกด้าน 3D Neomorphism นุ่มนวล" },
  { id: "holo", name: "Holographic Foil", desc: "ฟอยล์โฮโลแกรมเหลือบรุ้งสะท้อนแสง" }
];

const AVATAR_FRAMES = [
  { id: "", name: "กรอบปกติ", cls: "", reqText: "ค่าเริ่มต้น" },
  { id: "bolt", name: "⚡ ⚡ Bolt Aura", cls: "frame-bolt", reqText: "จ่ายบิลตรงเวลา 1 ครั้ง" },
  { id: "sakura", name: "🌸 Sakura Ring", cls: "frame-sakura", reqText: "เคลียร์บิลครบ 4 หมวด" },
  { id: "aurora", name: "🌌 Aurora Halo", cls: "frame-aurora", reqText: "สำรองจ่ายให้บ้าน 1 ครั้ง" },
  { id: "crown", name: "👑 Royal Gold", cls: "frame-crown", reqText: "ทำเวรประจำบ้านครบ 2 ครั้ง" },
  { id: "prism", name: "🔮 Prism Core", cls: "frame-prism", reqText: "ปลดล็อก 3 รางวัลขึ้นไป" }
];

const ACHIEVEMENTS = [
  { id: "first_pay", title: "นักจ่ายสายไว", desc: "บันทึกการจ่ายบิลหรือกองกลางอย่างน้อย 1 ครั้ง", check: (s) => s.fastPay >= 1 },
  { id: "full_bills", title: "เคลียร์ครบจบในเดือนเดียว", desc: "จ่ายบิลครบทั้ง 4 หมวด (เช่า น้ำ ไฟ เน็ต)", check: (s) => s.fullBill >= 1 },
  { id: "helper_advance", title: "ผู้สำรองจ่ายใจป้ำ", desc: "บันทึกสำรองจ่ายค่าของใช้/บิลให้บ้าน 1 ครั้ง", check: (s) => s.advanceCount >= 1 },
  { id: "duty_hero", title: "ยอดนักเวรประจำบ้าน", desc: "ทำเวรหรือกิจวัตรสำเร็จครบ 2 รอบ", check: (s) => s.dutyDone >= 2 },
  { id: "house_legend", title: "ตำนานแห่งบ้านพักเรา", desc: "ปลดล็อกรางวัลย่อยครบ 3 รางวัล", check: (_s, unlockedCount) => unlockedCount >= 3 }
];

// ==========================================================================
// 2. APP STATE & STORAGE
// ==========================================================================
function getCurrentMonthKey(offsetMonths = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() + offsetMonths);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  const monthsTh = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  return `${monthsTh[(m - 1 + 12) % 12]} ${y}`;
}

const state = {
  currentUserId: localStorage.getItem("sh_user_id") || MEMBERS[0].id,
  monthOffset: 0,
  monthKey: getCurrentMonthKey(0),
  monthData: null,
  globalData: null,
  fundTab: "weekly",
  showAllRoutines: false,
  unsubMonth: null,
  unsubGlobal: null
};

function getUserPrefs(userId = state.currentUserId) {
  try {
    const raw = localStorage.getItem(`sh_prefs_${userId}`);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {
    theme: "ocean",
    mode: "dark",
    surface: "liquid",
    avatarFrame: "",
    fxGlow: false,
    fxFrost: false,
    fxLantern: false,
    fxScanline: false,
    liteMode: false
  };
}

function saveUserPrefs(prefs, userId = state.currentUserId) {
  localStorage.setItem(`sh_prefs_${userId}`, JSON.stringify(prefs));
}

function getUnlockedAchievementIds(userId = state.currentUserId) {
  const stats = state.globalData?.stats?.[userId] || { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 };
  const unlocked = [];
  ACHIEVEMENTS.forEach((a) => {
    if (a.id !== "house_legend" && a.check(stats, unlocked.length)) {
      unlocked.push(a.id);
    }
  });
  if (ACHIEVEMENTS.find((a) => a.id === "house_legend")?.check(stats, unlocked.length)) {
    unlocked.push("house_legend");
  }
  return unlocked;
}

// ==========================================================================
// 3. DYNAMIC ISLAND & BOTTOM SHEET HELPERS
// ==========================================================================
let islandTimer = null;
export function showIsland(text, icon = "✨") {
  const el = document.getElementById("dynamicIsland");
  const iconEl = document.getElementById("islandIcon");
  const textEl = document.getElementById("islandText");
  if (!el || !textEl) return;
  if (iconEl) iconEl.textContent = icon;
  textEl.textContent = text;
  el.classList.add("show");
  clearTimeout(islandTimer);
  islandTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

export function openSheet(title, htmlContent) {
  const backdrop = document.getElementById("sheetBackdrop");
  const titleEl = document.getElementById("sheetTitle");
  const bodyEl = document.getElementById("sheetBody");
  if (!backdrop || !titleEl || !bodyEl) return;
  titleEl.textContent = title;
  bodyEl.innerHTML = htmlContent;
  backdrop.classList.add("open");
}

export function closeSheet() {
  const backdrop = document.getElementById("sheetBackdrop");
  if (backdrop) backdrop.classList.remove("open");
}

// ==========================================================================
// 4. APPLY THEME, MODE, TIER & SURFACE ADD-ONS
// ==========================================================================
export function applyAppearance() {
  const prefs = getUserPrefs();
  const themeObj = THEME_CATALOG.find((t) => t.id === prefs.theme) || THEME_CATALOG[4];
  const mode = prefs.mode === "light" ? "light" : "dark";

  document.documentElement.setAttribute("data-theme", themeObj.id);
  document.documentElement.setAttribute("data-mode", mode);
  document.documentElement.setAttribute("data-tier", themeObj.tier);
  document.documentElement.setAttribute("data-surface", prefs.surface || "default");

  document.body.setAttribute("data-fx-glow", String(Boolean(prefs.fxGlow)));
  document.body.setAttribute("data-fx-frost", String(Boolean(prefs.fxFrost)));
  document.body.setAttribute("data-fx-lantern", String(Boolean(prefs.fxLantern)));
  document.body.setAttribute("data-fx-scanline", String(Boolean(prefs.fxScanline)));
  document.body.classList.toggle("lite-mode", Boolean(prefs.liteMode));

  // Update Top Bar & Sub-header badges
  const member = MEMBERS.find((m) => m.id === state.currentUserId) || MEMBERS[0];
  document.getElementById("topMemberName").textContent = member.name;
  document.getElementById("topAvatar").textContent = member.emoji;

  const frameObj = AVATAR_FRAMES.find((f) => f.id === prefs.avatarFrame);
  const avatarWrap = document.getElementById("topAvatarWrap");
  avatarWrap.className = `avatar-frame ${frameObj?.cls || ""}`.trim();

  document.getElementById("activeThemeLabel").textContent = themeObj.name;
  document.getElementById("activeTierLabel").textContent = `• ${themeObj.tierLabel}`;
  document.getElementById("modeToggleBtn").textContent = mode === "dark" ? "🌙" : "☀️";
  document.getElementById("liteModeToggleBtn").textContent = prefs.liteMode ? "เปิดอยู่" : "ปิดอยู่";

  rebuildBackgroundParticles();
  renderAllViews();
}

// ==========================================================================
// 5. RENDERERS FOR ALL TABS
// ==========================================================================
function renderAllViews() {
  renderDateAndMonth();
  renderHomeTab();
  renderBillsTab();
  renderFundTab();
  renderFuelTab();
  renderMoreTab();
}

function renderDateAndMonth() {
  const now = new Date();
  const dateLabel = document.getElementById("todayDateLabel");
  if (dateLabel) {
    dateLabel.textContent = `${DAY_FULL_TH[now.getDay()]}ที่ ${now.getDate()} ${formatMonthLabel(getCurrentMonthKey(0))}`;
  }
  document.getElementById("monthLabel").textContent = formatMonthLabel(state.monthKey);
}

// --- TAB 1: HOME (Shows ONLY the single most urgent routine first) ---
function renderHomeTab() {
  const dutyBox = document.getElementById("homeDutyContent");
  const routines = state.globalData?.routines || [];
  const ordered = getOrderedRoutines(routines);

  if (ordered.length === 0) {
    dutyBox.innerHTML = `<div class="text-muted">ยังไม่มีรายการเวรประจำบ้าน กด "ตั้งค่าเวร" เพื่อเพิ่มได้เลย</div>`;
  } else {
    const primary = ordered[0];
    const isMine = primary.currentMember.id === state.currentUserId;
    const dayTag = primary.doneThisWeek
      ? "เสร็จแล้วสัปดาห์นี้"
      : primary.isToday
      ? `วันนี้${DAY_FULL_TH[primary.dayOfWeek]}`
      : `ทุก${DAY_FULL_TH[primary.dayOfWeek]} (อีก ${primary.daysUntil} วัน)`;

    const nextText = primary.nextQueue.map((m) => m.name).join(" ➔ ");

    dutyBox.innerHTML = `
      <div class="member-row ${isMine && !primary.doneThisWeek ? "is-me" : ""}" style="margin-bottom: 0;">
        <div style="flex: 1;">
          <div class="flex-gap mb-2">
            <span style="font-size: 22px;">${primary.icon || "📌"}</span>
            <div>
              <span class="pill-badge ${primary.doneThisWeek ? "success" : primary.isToday ? "warning" : "accent"}">${dayTag}</span>
              <div style="font-weight: 800; font-size: 15px; margin-top: 3px;">${primary.title}</div>
            </div>
          </div>

          <div class="mb-2">
            ${
              primary.doneThisWeek
                ? `<span class="pill-badge success">✅ ${primary.currentMember.emoji} ${primary.currentMember.name} ทำเสร็จเรียบร้อย</span>`
                : isMine
                ? `<span class="pill-badge warning">🔥 เวรของคุณ! (${memberLabel(primary.currentMember)})</span>`
                : `<span class="pill-badge">👤 เวรรอบนี้: ${memberLabel(primary.currentMember)}</span>`
            }
          </div>

          <div class="text-muted" style="font-size: 11.5px;">
            🔄 คิวถัดไป: <strong>${nextText || "-"}</strong> • คิวที่ ${primary.currentIndex + 1}/${primary.queue.length}
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 6px; min-width: 96px;">
          ${
            !primary.doneThisWeek
              ? `<button class="btn-primary" style="padding: 10px 12px; font-size: 12.5px;" data-complete-routine="${primary.id}" type="button">ทำเลย ✓</button>`
              : `<button class="btn-secondary" style="font-size: 11.5px;" data-next-queue="${primary.id}" type="button">⏭️ วนคิวถัดไป</button>`
          }
        </div>
      </div>

      ${
        ordered.length > 1
          ? `<button id="toggleOtherRoutinesBtn" class="btn-secondary mt-2" style="width: 100%; font-size: 12px;" type="button">
              ${state.showAllRoutines ? "ซ่อนเวรอื่น ๆ ▲" : `ดูเวรอื่น ๆ ที่รออยู่ (+${ordered.length - 1} รายการ) ▾`}
            </button>`
          : ""
      }

      ${
        state.showAllRoutines && ordered.length > 1
          ? `<div class="mt-2">${ordered
              .slice(1)
              .map(
                (r) => `
              <div class="member-row" style="padding: 8px 10px; font-size: 12.5px;">
                <div>
                  <strong>${r.icon || "📌"} ${r.title}</strong>
                  <div class="text-muted" style="font-size: 11px;">${DAY_NAMES_TH[r.dayOfWeek]} • เวร: ${r.currentMember.emoji} ${r.currentMember.name}</div>
                </div>
                <span class="pill-badge ${r.doneThisWeek ? "success" : ""}">${r.doneThisWeek ? "เสร็จแล้ว" : "รอคิว"}</span>
              </div>`
              )
              .join("")}</div>`
          : ""
      }
    `;

    // Bind routine actions
    dutyBox.querySelector("[data-complete-routine]")?.addEventListener("click", async () => {
      await completeRoutine(primary.id);
    });
    dutyBox.querySelector("[data-next-queue]")?.addEventListener("click", async () => {
      await advanceRoutineQueue(primary.id);
    });
    dutyBox.querySelector("#toggleOtherRoutinesBtn")?.addEventListener("click", () => {
      playMicroSound("tap");
      state.showAllRoutines = !state.showAllRoutines;
      renderHomeTab();
    });
  }

  // Weekly Fund Summary on Home
  const wf = calculateWeeklyFundSummary(state.monthData);
  document.getElementById("homeWeeklyRateBadge").textContent = `${wf.targetPerWeek} ฿ / คน / สัปดาห์`;
  document.getElementById("homeWeeklyContent").innerHTML = `
    <div class="flex-between mb-2">
      <div>
        <div class="text-muted" style="font-size: 12px;">ยอดกองกลางรวมเดือนนี้</div>
        <div class="big-num">${formatBaht(wf.totalCollected)} <span class="text-muted" style="font-size: 13px; font-weight: 500;">/ ${formatBaht(wf.totalExpected)}</span></div>
      </div>
      <button id="goFundFromHomeBtn" class="btn-secondary" type="button">ดูรายสัปดาห์ →</button>
    </div>
    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px;">
      ${wf.perMember
        .map(
          (item) => `
        <div style="padding: 8px 10px; border-radius: 12px; background: var(--bg-subtle); font-size: 12px;">
          <div><strong>${item.member.emoji} ${item.member.name}</strong></div>
          <div class="text-muted">จ่ายแล้ว ${item.paidCount}/4 สัปดาห์ (${formatBaht(item.paidAmount)})</div>
        </div>`
        )
        .join("")}
    </div>
  `;
  document.getElementById("goFundFromHomeBtn")?.addEventListener("click", () => switchTab("tab-fund"));

  // Quick Monthly Summary
  const bills = calculateBillsSummary(state.monthData);
  const settle = calculateSettlementPlan(state.monthData);
  document.getElementById("homeSummaryContent").innerHTML = `
    <div class="flex-between" style="font-size: 13px;">
      <div>
        <div class="text-muted" style="font-size: 11.5px;">บิลบ้านรวมทั้งเดือน</div>
        <strong>${formatBaht(bills.totalBills)}</strong> <span class="text-muted">(เฉลี่ย ${formatBaht(bills.totalPerPerson)}/คน)</span>
      </div>
      <div style="text-align: right;">
        <div class="text-muted" style="font-size: 11.5px;">รายการเคลียร์ยอด</div>
        <strong class="${settle.transfers.length === 0 ? "text-success" : "text-warning"}">${
          settle.transfers.length === 0 ? "ลงตัวครบแล้ว ✓" : `รอโอน ${settle.transfers.length} รายการ`
        }</strong>
      </div>
    </div>
  `;
}

function memberLabel(m) {
  return `${m.emoji} ${m.name}`;
}

// --- TAB 2: BILLS ---
function renderBillsTab() {
  const summary = calculateBillsSummary(state.monthData);
  const breakdownBox = document.getElementById("billsBreakdownBox");

  breakdownBox.innerHTML = `
    <div class="mb-2">
      <div class="text-muted" style="font-size: 12px;">ยอดบิลรวมทั้งหมด</div>
      <div class="big-num">${formatBaht(summary.totalBills)} <span class="text-muted" style="font-size: 13px; font-weight: 500;">(คนละ ${formatBaht(summary.totalPerPerson)})</span></div>
    </div>
    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;">
      ${BILL_CATEGORIES.map((cat) => {
        const info = summary.perCategory[cat.key];
        return `
          <div style="padding: 10px; border-radius: 14px; background: var(--bg-subtle); border: 1px solid var(--border-color);">
            <div class="flex-gap" style="font-size: 12px; font-weight: 700;">
              <span class="bill-dot paid ${cat.dotClass}" style="width:10px;height:10px;"></span>
              <span>${cat.label}</span>
            </div>
            <div style="font-weight: 800; font-size: 15px; margin-top: 4px;">${formatBaht(info.total)}</div>
            <div class="text-muted" style="font-size: 11px;">หาร 4: ${formatBaht(info.perPerson)}</div>
          </div>`;
      }).join("")}
    </div>
  `;

  const listBox = document.getElementById("memberBillsList");
  listBox.innerHTML = summary.memberStatus
    .map((item) => {
      const isMe = item.member.id === state.currentUserId;
      return `
        <div class="member-row ${isMe ? "is-me" : ""}">
          <div>
            <div style="font-weight: 700; font-size: 13.5px;">${item.member.emoji} ${item.member.name} ${isMe ? `<span class="pill-badge accent" style="margin-left:4px;">คุณ</span>` : ""}</div>
            <div class="text-muted" style="font-size: 11.5px;">จ่ายแล้ว ${formatBaht(item.paidAmount)} • ค้าง ${formatBaht(item.unpaidAmount)}</div>
          </div>
          <div class="bill-dots">
            ${BILL_CATEGORIES.map((cat) => {
              const paid = Boolean(item.categories[cat.key]);
              return `<button class="bill-dot ${cat.dotClass} ${paid ? "paid" : ""}"
                data-toggle-bill-member="${item.member.id}"
                data-toggle-bill-cat="${cat.key}"
                title="${cat.label}: ${paid ? "จ่ายแล้ว" : "ยังไม่จ่าย"}"
                type="button">${paid ? "✓" : ""}</button>`;
            }).join("")}
          </div>
        </div>`;
    })
    .join("");

  listBox.querySelectorAll("[data-toggle-bill-member]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const mid = btn.getAttribute("data-toggle-bill-member");
      const catKey = btn.getAttribute("data-toggle-bill-cat");
      await toggleMemberBillCategory(mid, catKey);
    });
  });
}

// --- TAB 3: FUND (Weekly Fund FIRST -> Settlement SECOND -> History THIRD) ---
function renderFundTab() {
  document.querySelectorAll("#tab-fund .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.getAttribute("data-fund-tab") === state.fundTab);
  });

  const box = document.getElementById("fundSubContent");
  if (!state.monthData) return;

  if (state.fundTab === "weekly") {
    const wf = calculateWeeklyFundSummary(state.monthData);
    box.innerHTML = `
      <div class="card-header">
        <h3 class="card-title">📅 ยอดกองกลางรายสัปดาห์</h3>
        <button id="editWeeklyRateBtn" class="pill-badge accent" type="button">✏️ ${wf.targetPerWeek} ฿/สัปดาห์</button>
      </div>
      <div class="text-muted mb-2" style="font-size: 12px;">แตะช่อง W1–W4 เพื่อสลับสถานะการโอนกองกลางแต่ละสัปดาห์</div>
      ${wf.perMember
        .map(
          (row) => `
        <div class="member-row ${row.member.id === state.currentUserId ? "is-me" : ""}">
          <div>
            <div style="font-weight: 700; font-size: 13.5px;">${row.member.emoji} ${row.member.name}</div>
            <div class="text-muted" style="font-size: 11.5px;">รวม ${formatBaht(row.paidAmount)} (${row.paidCount}/4 สัปดาห์)</div>
          </div>
          <div class="flex-gap">
            ${wf.weeks
              .map((wk, idx) => {
                const done = row.paidWeeks.includes(wk);
                return `<button class="pill-badge ${done ? "success" : ""}" style="padding: 5px 8px;" data-wf-member="${row.member.id}" data-wf-week="${wk}" type="button">W${idx + 1} ${done ? "✓" : ""}</button>`;
              })
              .join("")}
          </div>
        </div>`
        )
        .join("")}
    `;

    box.querySelector("#editWeeklyRateBtn")?.addEventListener("click", openWeeklyRateSheet);
    box.querySelectorAll("[data-wf-member]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await toggleWeeklyFundSlot(btn.getAttribute("data-wf-member"), btn.getAttribute("data-wf-week"));
      });
    });
  } else if (state.fundTab === "settle") {
    const settle = calculateSettlementPlan(state.monthData);
    box.innerHTML = `
      <div class="card-header">
        <h3 class="card-title">⚖️ เคลียร์ยอดค่าใช้จ่าย &amp; สำรองจ่าย</h3>
        <button id="addAdvanceBtn" class="pill-badge accent" type="button">+ สำรองจ่าย</button>
      </div>

      ${
        settle.transfers.length === 0
          ? `<div class="member-row"><span class="text-success" style="font-weight:700;">✨ ไม่มียอดค้างเคลียร์ระหว่างกัน</span></div>`
          : settle.transfers
              .map(
                (t) => `
              <div class="member-row">
                <div>
                  <div style="font-weight: 700; font-size: 13.5px;">${t.from.emoji} ${t.from.name} ➔ ${t.to.emoji} ${t.to.name}</div>
                  <div class="text-warning" style="font-weight: 800; font-size: 14px;">ยอดโอนคืน: ${formatBaht(t.amount)}</div>
                </div>
                <div class="flex-gap">
                  <button class="btn-secondary" data-qr-amount="${t.amount}" data-qr-to="${t.to.name}" type="button">QR</button>
                  <button class="btn-primary" style="width:auto;padding:8px 12px;font-size:12px;" data-settle-from="${t.from.id}" data-settle-to="${t.to.id}" data-settle-amt="${t.amount}" type="button">โอนแล้ว ✓</button>
                </div>
              </div>`
              )
              .join("")
      }

      <div class="mt-3">
        <div style="font-weight: 700; font-size: 13px; margin-bottom: 6px;">รายการสำรองจ่ายเดือนนี้ (${formatBaht(settle.totalAdvances)})</div>
        ${
          (state.monthData.advances || []).length === 0
            ? `<div class="text-muted" style="font-size: 12px;">ยังไม่มีรายการสำรองจ่าย</div>`
            : state.monthData.advances
                .map((a) => {
                  const payer = MEMBERS.find((m) => m.id === a.payerId) || MEMBERS[0];
                  return `<div class="member-row" style="padding: 8px 10px; font-size: 12.5px;">
                    <div><strong>${a.title}</strong> <span class="text-muted">โดย ${payer.emoji} ${payer.name}</span></div>
                    <strong>${formatBaht(a.amount)}</strong>
                  </div>`;
                })
                .join("")
        }
      </div>
    `;

    box.querySelector("#addAdvanceBtn")?.addEventListener("click", openAddAdvanceSheet);
    box.querySelectorAll("[data-qr-amount]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openPromptPaySheet(Number(btn.getAttribute("data-qr-amount")), `โอนให้ ${btn.getAttribute("data-qr-to")}`);
      });
    });
    box.querySelectorAll("[data-settle-from]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await recordSettlement(
          btn.getAttribute("data-settle-from"),
          btn.getAttribute("data-settle-to"),
          Number(btn.getAttribute("data-settle-amt"))
        );
      });
    });
  } else {
    const wf = calculateWeeklyFundSummary(state.monthData);
    const settle = calculateSettlementPlan(state.monthData);
    const bills = calculateBillsSummary(state.monthData);
    box.innerHTML = `
      <h3 class="card-title mb-2">📋 สรุปภาพรวม &amp; ประวัติเดือน ${formatMonthLabel(state.monthKey)}</h3>
      <div class="member-row"><span>🧾 บิลบ้านรวม</span><strong>${formatBaht(bills.totalBills)}</strong></div>
      <div class="member-row"><span>💎 กองกลางเก็บได้</span><strong>${formatBaht(wf.totalCollected)}</strong></div>
      <div class="member-row"><span>🛒 สำรองจ่ายรวม</span><strong>${formatBaht(settle.totalAdvances)}</strong></div>
      <div class="member-row"><span>✅ โอนเคลียร์แล้ว</span><strong>${(state.monthData.settlements || []).length} ครั้ง</strong></div>
    `;
  }
}

// --- TAB 4: FUEL ---
function renderFuelTab() {
  const fuel = calculateFuelSummary(state.monthData);
  document.getElementById("fuelLiquid").style.height = `${fuel.fillPercent}%`;
  document.getElementById("fuelPercentText").textContent = `${fuel.fillPercent}%`;
  document.getElementById("fuelTotalText").textContent = formatBaht(fuel.totalCost);
  document.getElementById("fuelPerHeadText").textContent = `หารเฉลี่ย ${formatBaht(fuel.perPerson)} / คน (${fuel.activeCount} คน)`;

  const badge = document.getElementById("fuelStatusBadge");
  badge.textContent = fuel.isFilled ? "เติมน้ำมันเรียบร้อย ✓" : "รอเติมน้ำมัน";
  badge.className = `pill-badge ${fuel.isFilled ? "success" : "warning"}`;

  const partBox = document.getElementById("fuelParticipantsBox");
  partBox.innerHTML = `
    <div class="text-muted mb-2" style="font-size: 12px;">เลือกผู้ร่วมหารค่าน้ำมัน:</div>
    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;">
      ${MEMBERS.map((m) => {
        const active = fuel.activeMembers.some((am) => am.id === m.id);
        return `<button class="pill-badge ${active ? "accent" : ""}" style="justify-content: center; padding: 8px;" data-fuel-member="${m.id}" type="button">
          ${m.emoji} ${m.name} ${active ? "✓" : ""}
        </button>`;
      }).join("")}
    </div>
  `;

  partBox.querySelectorAll("[data-fuel-member]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await toggleFuelParticipant(btn.getAttribute("data-fuel-member"));
    });
  });
}

// --- TAB 5: MORE & ACHIEVEMENTS ---
function renderMoreTab() {
  const unlockedIds = getUnlockedAchievementIds();
  document.getElementById("achCountBadge").textContent = `${unlockedIds.length} / ${ACHIEVEMENTS.length}`;

  document.getElementById("achievementsBox").innerHTML = ACHIEVEMENTS.map((ach) => {
    const done = unlockedIds.includes(ach.id);
    return `
      <div class="member-row">
        <div>
          <div style="font-weight: 700; font-size: 13.5px;">${done ? "🏅" : "🔒"} ${ach.title}</div>
          <div class="text-muted" style="font-size: 11.5px;">${ach.desc}</div>
        </div>
        <span class="pill-badge ${done ? "success" : ""}">${done ? "ปลดล็อกแล้ว" : "ยังไม่สำเร็จ"}</span>
      </div>`;
  }).join("");
}

// ==========================================================================
// 6. MUTATIONS (ROUTINES, BILLS, WEEKLY FUND, SETTLEMENT, FUEL)
// ==========================================================================
async function completeRoutine(routineId) {
  if (!state.globalData) return;
  const routines = [...(state.globalData.routines || [])];
  const idx = routines.findIndex((r) => r.id === routineId);
  if (idx === -1) return;

  routines[idx] = { ...routines[idx], doneThisWeek: true };

  // Increment dutyDone stat for current user
  const stats = { ...(state.globalData.stats || {}) };
  const uStat = { ...(stats[state.currentUserId] || { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 }) };
  uStat.dutyDone = (uStat.dutyDone || 0) + 1;
  stats[state.currentUserId] = uStat;

  playMicroSound("success");
  triggerHaptic(18);
  spawnCelebration("confetti", 28);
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
  routines[idx] = {
    ...r,
    currentIndex: ((Number(r.currentIndex) || 0) + 1) % qLen,
    doneThisWeek: false
  };

  playMicroSound("tap");
  showIsland(`วนคิว "${r.title}" ไปคนถัดไปแล้ว`, "🔄");
  await updateGlobalField({ routines });
}

async function toggleMemberBillCategory(memberId, catKey) {
  if (!state.monthData) return;
  const memberBills = structuredClone(state.monthData.memberBills || {});
  if (!memberBills[memberId]) {
    memberBills[memberId] = { rent: false, water: false, electric: false, internet: false };
  }
  memberBills[memberId][catKey] = !memberBills[memberId][catKey];

  // Update stats if member paid full 4 bills
  const allFourPaid = BILL_CATEGORIES.every((c) => Boolean(memberBills[memberId][c.key]));
  const stats = { ...(state.globalData?.stats || {}) };
  const uStat = { ...(stats[memberId] || { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 }) };
  uStat.fastPay = (uStat.fastPay || 0) + 1;
  if (allFourPaid) uStat.fullBill = Math.max(1, uStat.fullBill || 0);
  stats[memberId] = uStat;

  playMicroSound("success");
  spawnCelebration("confetti", 18);
  await Promise.all([
    updateMonthField(state.monthKey, { memberBills }),
    updateGlobalField({ stats })
  ]);
}

async function toggleWeeklyFundSlot(memberId, weekKey) {
  if (!state.monthData) return;
  const weeklyFund = structuredClone(state.monthData.weeklyFund || { w1: {}, w2: {}, w3: {}, w4: {} });
  if (!weeklyFund[weekKey]) weeklyFund[weekKey] = {};
  weeklyFund[weekKey][memberId] = !weeklyFund[weekKey][memberId];

  playMicroSound("success");
  showIsland(`อัปเดตกองกลาง ${weekKey.toUpperCase()} แล้ว`, "💎");
  await updateMonthField(state.monthKey, { weeklyFund });
}

async function toggleFuelParticipant(memberId) {
  if (!state.monthData) return;
  const fuel = structuredClone(state.monthData.fuel || { totalCost: 0, participants: {}, isFilled: false });
  const current = fuel.participants?.[memberId] !== false;
  fuel.participants[memberId] = !current;
  playMicroSound("tap");
  await updateMonthField(state.monthKey, { fuel });
}

async function recordSettlement(fromId, toId, amount) {
  if (!state.monthData) return;
  const settlements = [...(state.monthData.settlements || [])];
  settlements.push({
    id: `st_${Date.now()}`,
    fromId,
    toId,
    amount,
    date: new Date().toISOString().slice(0, 10)
  });
  playMicroSound("success");
  spawnCelebration("gold", 30);
  showIsland(`บันทึกการโอนคืน ${formatBaht(amount)} แล้ว`, "⚖️");
  await updateMonthField(state.monthKey, { settlements });
}

// ==========================================================================
// 7. SHEETS (COSMETIC STUDIO, DUTY SETTINGS, OCR SLIP PAY, PROMPTPAY QR)
// ==========================================================================
function openCosmeticSheet() {
  playMicroSound("tap");
  const prefs = getUserPrefs();
  const tiers = [
    { key: "normal", label: "⚪ Normal" },
    { key: "premium", label: "💎 Premium" },
    { key: "pro", label: "✨ Pro" },
    { key: "promax", label: "👑 Pro Max" },
    { key: "plus", label: "🎉 Plus!" }
  ];

  const themeSectionsHtml = tiers
    .map((tier) => {
      const list = THEME_CATALOG.filter((t) => t.tier === tier.key);
      return `
        <div class="mt-3">
          <div style="font-weight: 800; font-size: 13px; margin-bottom: 6px;">${tier.label}</div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;">
            ${list
              .map((t) => {
                const active = prefs.theme === t.id;
                return `<button class="member-row ${active ? "is-me" : ""}" style="margin:0;padding:10px;text-align:left;" data-pick-theme="${t.id}" type="button">
                  <div>
                    <div style="font-weight:700;font-size:13px;">${t.icon} ${t.name}</div>
                    <div class="text-muted" style="font-size:11px;">โหมด ${prefs.mode === "light" ? "สว่าง" : "มืด"}</div>
                  </div>
                  <span style="width:14px;height:14px;border-radius:50%;background:${t.swatch};display:inline-block;"></span>
                </button>`;
              })
              .join("")}
          </div>
        </div>`;
    })
    .join("");

  const surfaceHtml = SURFACE_OPTIONS.map(
    (s) => `
    <button class="member-row ${prefs.surface === s.id ? "is-me" : ""}" style="width:100%;text-align:left;" data-pick-surface="${s.id}" type="button">
      <div>
        <div style="font-weight:700;font-size:13px;">${s.name}</div>
        <div class="text-muted" style="font-size:11.5px;">${s.desc}</div>
      </div>
      <span>${prefs.surface === s.id ? "✓" : ""}</span>
    </button>`
  ).join("");

  const overlayToggles = [
    { key: "fxGlow", label: "✨ Ambient Edge Glow (ขอบเรืองแสงสถานะ)" },
    { key: "fxFrost", label: "❄️ Frost Rim (ขอบน้ำแข็งบนการ์ด)" },
    { key: "fxLantern", label: "🏮 Lantern Ember (แสงโคมอุ่น)" },
    { key: "fxScanline", label: "⚡ Cyber Scanline HUD" }
  ];

  const overlayHtml = overlayToggles
    .map(
      (o) => `
    <div class="member-row">
      <span style="font-size:12.5px;font-weight:600;">${o.label}</span>
      <button class="pill-badge ${prefs[o.key] ? "accent" : ""}" data-toggle-overlay="${o.key}" type="button">${prefs[o.key] ? "เปิด" : "ปิด"}</button>
    </div>`
    )
    .join("");

  const frameHtml = AVATAR_FRAMES.map(
    (f) => `
    <button class="member-row ${prefs.avatarFrame === f.id ? "is-me" : ""}" style="width:100%;text-align:left;" data-pick-frame="${f.id}" type="button">
      <div>
        <div style="font-weight:700;font-size:13px;">${f.name}</div>
        <div class="text-muted" style="font-size:11px;">${f.reqText}</div>
      </div>
      <span>${prefs.avatarFrame === f.id ? "✓" : ""}</span>
    </button>`
  ).join("");

  openSheet(
    "🎨 Cosmetic Studio",
    `
    <div class="segmented" style="grid-template-columns: repeat(2, 1fr);">
      <button class="seg-btn ${prefs.mode === "light" ? "active" : ""}" data-set-mode="light" type="button">☀️ โหมดสว่าง (Light)</button>
      <button class="seg-btn ${prefs.mode === "dark" ? "active" : ""}" data-set-mode="dark" type="button">🌙 โหมดมืด (Dark)</button>
    </div>

    <div style="font-weight:800;font-size:14px;margin-top:8px;">พื้นผิวการ์ด (Surface Material)</div>
    ${surfaceHtml}

    <div style="font-weight:800;font-size:14px;margin-top:12px;">เอฟเฟกต์แสง &amp; โอเวอร์เลย์เสริม</div>
    ${overlayHtml}

    <div style="font-weight:800;font-size:14px;margin-top:12px;">กรอบอวตารเรืองแสง</div>
    ${frameHtml}

    ${themeSectionsHtml}
  `
  );

  const body = document.getElementById("sheetBody");
  body.querySelectorAll("[data-set-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = getUserPrefs();
      p.mode = btn.getAttribute("data-set-mode");
      saveUserPrefs(p);
      applyAppearance();
      openCosmeticSheet();
    });
  });

  body.querySelectorAll("[data-pick-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = getUserPrefs();
      p.theme = btn.getAttribute("data-pick-theme");
      saveUserPrefs(p);
      playMicroSound("unlock");
      applyAppearance();
      openCosmeticSheet();
    });
  });

  body.querySelectorAll("[data-pick-surface]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = getUserPrefs();
      p.surface = btn.getAttribute("data-pick-surface");
      saveUserPrefs(p);
      playMicroSound("tap");
      applyAppearance();
      openCosmeticSheet();
    });
  });

  body.querySelectorAll("[data-toggle-overlay]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-toggle-overlay");
      const p = getUserPrefs();
      p[key] = !p[key];
      saveUserPrefs(p);
      playMicroSound("tap");
      applyAppearance();
      openCosmeticSheet();
    });
  });

  body.querySelectorAll("[data-pick-frame]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = getUserPrefs();
      p.avatarFrame = btn.getAttribute("data-pick-frame");
      saveUserPrefs(p);
      playMicroSound("tap");
      applyAppearance();
      openCosmeticSheet();
    });
  });
}

function openDutySettingsSheet() {
  playMicroSound("tap");
  const routines = state.globalData?.routines || [];

  const listHtml = routines
    .map((r, rIdx) => {
      const queueMembers = (r.queue || MEMBERS.map((m) => m.id))
        .map((id) => MEMBERS.find((m) => m.id === id))
        .filter(Boolean);

      return `
        <div class="member-row" style="flex-direction: column; align-items: stretch; gap: 8px;">
          <div class="flex-between">
            <div>
              <strong style="font-size: 14px;">${r.icon || "📌"} ${r.title}</strong>
              <div class="text-muted" style="font-size: 11.5px;">แจ้งเตือน: ${DAY_FULL_TH[r.dayOfWeek] || "-"}</div>
            </div>
            <div class="flex-gap">
              <button class="pill-badge" data-reset-done="${rIdx}" type="button">${r.doneThisWeek ? "รีเซ็ตสัปดาห์" : "รอทำ"}</button>
              <button class="pill-badge" data-del-routine="${rIdx}" type="button">ลบ</button>
            </div>
          </div>

          <div class="flex-gap" style="flex-wrap: wrap;">
            ${queueMembers
              .map((m, qIdx) => {
                const isCurrent = qIdx === (r.currentIndex % queueMembers.length);
                return `<span class="pill-badge ${isCurrent ? "accent" : ""}">
                  ${qIdx + 1}. ${m.emoji} ${m.name}
                  ${qIdx > 0 ? `<button data-move-q="${rIdx}:${qIdx}:up" style="padding:0 3px;" type="button">▲</button>` : ""}
                  ${qIdx < queueMembers.length - 1 ? `<button data-move-q="${rIdx}:${qIdx}:down" style="padding:0 3px;" type="button">▼</button>` : ""}
                </span>`;
              })
              .join("")}
          </div>
        </div>`;
    })
    .join("");

  openSheet(
    "⚙️ ตั้งค่าเวร & กิจวัตรประจำบ้าน",
    `
    <div style="font-weight: 700; font-size: 13.5px; margin-bottom: 6px;">+ เพิ่มกิจวัตรหรือเวรใหม่</div>
    <div class="flex-gap mb-2">
      <input id="newRoutineIcon" class="input-field" style="width: 64px; text-align: center;" value="🧹" />
      <input id="newRoutineTitle" class="input-field" placeholder="เช่น ล้างห้องน้ำ / ซื้อน้ำดื่ม" />
    </div>
    <div class="flex-gap mb-3">
      <select id="newRoutineDay" class="input-field">
        ${DAY_FULL_TH.map((d, i) => `<option value="${i}">ทุก${d}</option>`).join("")}
      </select>
      <button id="saveNewRoutineBtn" class="btn-primary" style="width: auto; white-space: nowrap;" type="button">+ เพิ่มเวร</button>
    </div>

    <div style="font-weight: 700; font-size: 13.5px; margin-bottom: 6px;">ลำดับคิวปัจจุบัน (เรียงจากคนทำก่อนไปหลัง)</div>
    ${listHtml || `<div class="text-muted" style="font-size:12px;">ยังไม่มีเวรในระบบ</div>`}
  `
  );

  const body = document.getElementById("sheetBody");

  body.querySelector("#saveNewRoutineBtn")?.addEventListener("click", async () => {
    const title = body.querySelector("#newRoutineTitle").value.trim();
    const icon = body.querySelector("#newRoutineIcon").value.trim() || "📌";
    const dayOfWeek = Number(body.querySelector("#newRoutineDay").value) || 0;
    if (!title) {
      showIsland("กรุณาใส่ชื่อเวรก่อนครับ", "⚠️");
      return;
    }
    const nextRoutines = [...(state.globalData?.routines || [])];
    nextRoutines.push({
      id: `r_${Date.now()}`,
      title,
      icon,
      dayOfWeek,
      queue: MEMBERS.map((m) => m.id),
      currentIndex: 0,
      doneThisWeek: false
    });
    playMicroSound("success");
    await updateGlobalField({ routines: nextRoutines });
    openDutySettingsSheet();
  });

  body.querySelectorAll("[data-move-q]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const [rIdxStr, qIdxStr, dir] = btn.getAttribute("data-move-q").split(":");
      const rIdx = Number(rIdxStr);
      const qIdx = Number(qIdxStr);
      const nextRoutines = structuredClone(state.globalData?.routines || []);
      const q = nextRoutines[rIdx]?.queue || [];
      const swapIdx = dir === "up" ? qIdx - 1 : qIdx + 1;
      if (swapIdx < 0 || swapIdx >= q.length) return;
      [q[qIdx], q[swapIdx]] = [q[swapIdx], q[qIdx]];
      nextRoutines[rIdx].queue = q;
      playMicroSound("tap");
      await updateGlobalField({ routines: nextRoutines });
      openDutySettingsSheet();
    });
  });

  body.querySelectorAll("[data-reset-done]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const rIdx = Number(btn.getAttribute("data-reset-done"));
      const nextRoutines = structuredClone(state.globalData?.routines || []);
      if (!nextRoutines[rIdx]) return;
      const qLen = Math.max(1, (nextRoutines[rIdx].queue || []).length);
      if (nextRoutines[rIdx].doneThisWeek) {
        nextRoutines[rIdx].currentIndex = ((nextRoutines[rIdx].currentIndex || 0) + 1) % qLen;
        nextRoutines[rIdx].doneThisWeek = false;
      } else {
        nextRoutines[rIdx].doneThisWeek = true;
      }
      playMicroSound("tap");
      await updateGlobalField({ routines: nextRoutines });
      openDutySettingsSheet();
    });
  });

  body.querySelectorAll("[data-del-routine]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const rIdx = Number(btn.getAttribute("data-del-routine"));
      const nextRoutines = (state.globalData?.routines || []).filter((_, i) => i !== rIdx);
      playMicroSound("alert");
      await updateGlobalField({ routines: nextRoutines });
      openDutySettingsSheet();
    });
  });
}

function openSlipOcrSheet() {
  playMicroSound("tap");
  openSheet(
    "🧾 สแกนสลิป OCR & บันทึกสำรองจ่าย",
    `
    <div class="text-muted mb-2" style="font-size: 12px;">เลือกรูปสลิปเพื่อบีบอัดรูป สแกนตัวเลขยอดเงิน และตรวจสอบสลิปซ้ำอัตโนมัติ</div>
    <input id="slipFileInput" type="file" accept="image/*" class="input-field mb-2" />
    <div id="ocrStatusText" class="text-muted mb-2" style="font-size: 12px;">ยังไม่ได้เลือกรูปสลิป</div>
    <img id="slipPreviewImg" alt="ตัวอย่างสลิป" style="display:none;max-height:150px;border-radius:12px;margin-bottom:10px;border:1px solid var(--border-color);" />

    <input id="advTitleInput" class="input-field mb-2" placeholder="รายการ เช่น ค่าน้ำแข็ง / ของใช้ในบ้าน" />
    <input id="advAmountInput" type="number" step="0.01" class="input-field mb-2" placeholder="ยอดเงิน (บาท)" />
    <input id="advDateInput" type="text" class="input-field mb-3" value="${new Date().toISOString().slice(0, 10)}" placeholder="วันที่/เวลาสลิป" />
    <button id="saveAdvanceWithSlipBtn" class="btn-primary" type="button">บันทึกยอดสำรองจ่าย ✓</button>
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
    imgEl.src = compressed.dataUrl;
    imgEl.style.display = "block";

    statusEl.textContent = "กำลังสแกนยอดเงินด้วย OCR...";
    const ocrRes = await scanSlipAmount(compressed.dataUrl, (pct) => {
      statusEl.textContent = `กำลังอ่านตัวเลขสลิป... ${pct}%`;
    });

    if (ocrRes.amount) {
      amtInput.value = ocrRes.amount;
      statusEl.textContent = `อ่านยอดได้: ${ocrRes.amount} บาท (ตรวจสอบความถูกต้องก่อนบันทึกได้)`;
    } else {
      statusEl.textContent = "อ่านยอดอัตโนมัติไม่ชัด สามารถกรอกยอดเงินเองได้เลยครับ";
    }

    try {
      const up = await uploadSlipToImgBB(compressed.base64);
      uploadedSlipUrl = up.url;
    } catch (_) {
      uploadedSlipUrl = compressed.dataUrl;
    }
  });

  body.querySelector("#saveAdvanceWithSlipBtn")?.addEventListener("click", async () => {
    const title = body.querySelector("#advTitleInput").value.trim() || "สำรองจ่ายทั่วไป";
    const amount = parseFloat(body.querySelector("#advAmountInput").value);
    const dateStr = body.querySelector("#advDateInput").value.trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      showIsland("กรุณากรอกยอดเงินให้ถูกต้องครับ", "⚠️");
      return;
    }

    const fingerprint = buildSlipFingerprint({ amount, dateStr, note: title });
    const existingHashes = state.monthData?.slipHashes || [];
    if (isDuplicateSlip(existingHashes, fingerprint)) {
      playMicroSound("alert");
      triggerHaptic([30, 40, 30]);
      showIsland("ตรวจพบสลิปหรือรายการซ้ำในเดือนนี้!", "🚫");
      return;
    }

    const advances = [...(state.monthData?.advances || [])];
    advances.push({
      id: `adv_${Date.now()}`,
      payerId: state.currentUserId,
      title,
      amount,
      date: dateStr,
      slipUrl: uploadedSlipUrl,
      splitWith: MEMBERS.map((m) => m.id)
    });

    const stats = { ...(state.globalData?.stats || {}) };
    const uStat = { ...(stats[state.currentUserId] || { fastPay: 0, fullBill: 0, advanceCount: 0, dutyDone: 0 }) };
    uStat.advanceCount = (uStat.advanceCount || 0) + 1;
    stats[state.currentUserId] = uStat;

    playMicroSound("success");
    spawnCelebration("confetti", 30);
    closeSheet();
    showIsland(`บันทึกสำรองจ่าย ${formatBaht(amount)} แล้ว`, "🧾");

    await Promise.all([
      updateMonthField(state.monthKey, { advances, slipHashes: [...existingHashes, fingerprint] }),
      updateGlobalField({ stats })
    ]);
  });
}

function openPromptPaySheet(amount = 0, label = "พร้อมเพย์บ้านพัก") {
  playMicroSound("tap");
  openSheet(
    `📱 PromptPay QR (${label})`,
    `
    <div style="text-align:center;">
      <div class="text-muted mb-2" style="font-size:12.5px;">เบอร์รับเงิน: <strong>${HOUSE_PROMPTPAY_ID}</strong> • ยอด: <strong>${formatBaht(amount)}</strong></div>
      <div id="qrRenderBox" style="display:inline-flex;padding:12px;border-radius:16px;background:#ffffff;"></div>
    </div>
  `
  );
  setTimeout(() => {
    renderPromptPayQr(document.getElementById("qrRenderBox"), amount);
  }, 50);
}

function openEditBillsSheet() {
  playMicroSound("tap");
  const b = state.monthData?.bills || {};
  openSheet(
    "✏️ ตั้งยอดบิลประจำเดือน",
    `
    ${BILL_CATEGORIES.map(
      (c) => `
      <div class="mb-2">
        <label class="text-muted" style="font-size:12px;">${c.label} (บาท)</label>
        <input id="billInput_${c.key}" type="number" step="0.01" class="input-field" value="${Number(b[c.key]) || 0}" />
      </div>`
    ).join("")}
    <button id="saveBillsBtn" class="btn-primary mt-2" type="button">บันทึกยอดบิล ✓</button>
  `
  );

  document.getElementById("saveBillsBtn")?.addEventListener("click", async () => {
    const nextBills = { ...b };
    BILL_CATEGORIES.forEach((c) => {
      nextBills[c.key] = parseFloat(document.getElementById(`billInput_${c.key}`).value) || 0;
    });
    playMicroSound("success");
    closeSheet();
    showIsland("อัปเดตยอดบิลเรียบร้อย", "🧾");
    await updateMonthField(state.monthKey, { bills: nextBills });
  });
}

function openEditFuelSheet() {
  playMicroSound("tap");
  const curCost = Number(state.monthData?.fuel?.totalCost) || 0;
  openSheet(
    "⛽ กรอกยอดค่าน้ำมัน",
    `
    <label class="text-muted" style="font-size:12px;">ยอดเติมน้ำมันรวม (บาท)</label>
    <input id="fuelCostInput" type="number" step="0.01" class="input-field mb-3" value="${curCost}" />
    <button id="saveFuelCostBtn" class="btn-primary" type="button">บันทึกค่าน้ำมัน ✓</button>
  `
  );

  document.getElementById("saveFuelCostBtn")?.addEventListener("click", async () => {
    const totalCost = parseFloat(document.getElementById("fuelCostInput").value) || 0;
    const fuel = structuredClone(state.monthData?.fuel || { totalCost: 0, participants: {}, isFilled: false });
    fuel.totalCost = totalCost;
    fuel.isFilled = false;
    playMicroSound("success");
    closeSheet();
    showIsland(`อัปเดตค่าน้ำมัน ${formatBaht(totalCost)}`, "⛽");
    await updateMonthField(state.monthKey, { fuel });
  });
}

function openWeeklyRateSheet() {
  playMicroSound("tap");
  const curRate = Number(state.monthData?.weeklyTargetPerPerson) || 150;
  openSheet(
    "✏️ เป้ากองกลางรายสัปดาห์",
    `
    <label class="text-muted" style="font-size:12px;">ยอดโอนต่อคน / สัปดาห์ (บาท)</label>
    <input id="weeklyRateInput" type="number" step="10" class="input-field mb-3" value="${curRate}" />
    <button id="saveWeeklyRateBtn" class="btn-primary" type="button">บันทึกยอดรายสัปดาห์ ✓</button>
  `
  );

  document.getElementById("saveWeeklyRateBtn")?.addEventListener("click", async () => {
    const rate = Math.max(0, parseFloat(document.getElementById("weeklyRateInput").value) || 150);
    playMicroSound("success");
    closeSheet();
    showIsland(`ตั้งเป้ากองกลาง ${rate} ฿ / สัปดาห์`, "💎");
    await updateMonthField(state.monthKey, { weeklyTargetPerPerson: rate });
  });
}

function openAddAdvanceSheet() {
  openSlipOcrSheet();
}

function openIdentitySheet() {
  playMicroSound("tap");
  openSheet(
    "👤 เลือกตัวตนสมาชิกที่กำลังใช้งาน",
    MEMBERS.map(
      (m) => `
      <button class="member-row ${m.id === state.currentUserId ? "is-me" : ""}" style="width:100%;text-align:left;" data-pick-member="${m.id}" type="button">
        <span style="font-weight:700;font-size:14px;">${m.emoji} ${m.name}</span>
        <span>${m.id === state.currentUserId ? "✓ กำลังใช้" : ""}</span>
      </button>`
    ).join("")
  );

  document.getElementById("sheetBody").querySelectorAll("[data-pick-member]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.currentUserId = btn.getAttribute("data-pick-member");
      localStorage.setItem("sh_user_id", state.currentUserId);
      playMicroSound("tap");
      closeSheet();
      applyAppearance();
      showIsland(`สลับเป็น ${MEMBERS.find((m) => m.id === state.currentUserId)?.name || ""}`, "👤");
    });
  });
}

// ==========================================================================
// 8. TAB NAVIGATION, MONTH SWITCHING & FIREBASE SUBSCRIPTIONS
// ==========================================================================
function switchTab(tabId) {
  playMicroSound("tap");
  document.querySelectorAll(".page-view").forEach((p) => p.classList.toggle("active", p.id === tabId));
  document.querySelectorAll(".nav-item").forEach((n) => n.classList.toggle("active", n.getAttribute("data-tab") === tabId));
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
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
  });

  document.querySelectorAll("#tab-fund .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playMicroSound("tap");
      state.fundTab = btn.getAttribute("data-fund-tab");
      renderFundTab();
    });
  });

  document.getElementById("identityBtn")?.addEventListener("click", openIdentitySheet);
  document.getElementById("cosmeticBtn")?.addEventListener("click", openCosmeticSheet);
  document.getElementById("themeBadgeBtn")?.addEventListener("click", openCosmeticSheet);
  document.getElementById("openDutySettingsBtn")?.addEventListener("click", openDutySettingsSheet);
  document.getElementById("moreDutyBtn")?.addEventListener("click", openDutySettingsSheet);
  document.getElementById("editBillsBtn")?.addEventListener("click", openEditBillsSheet);
  document.getElementById("openPaySheetBtn")?.addEventListener("click", openSlipOcrSheet);
  document.getElementById("editFuelBtn")?.addEventListener("click", openEditFuelSheet);

  document.getElementById("confirmFuelBtn")?.addEventListener("click", async () => {
    if (!state.monthData) return;
    const fuel = structuredClone(state.monthData.fuel || { totalCost: 0, participants: {}, isFilled: false });
    fuel.isFilled = true;
    playMicroSound("success");
    spawnCelebration("aurora", 32);
    showIsland("ยืนยันเติมน้ำมันเรียบร้อยแล้ว!", "⛽");
    await updateMonthField(state.monthKey, { fuel });
  });

  document.getElementById("soundToggleBtn")?.addEventListener("click", (e) => {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    e.currentTarget.textContent = next ? "🔊" : "🔇";
    e.currentTarget.classList.toggle("active", next);
    showIsland(next ? "เปิดเสียงตอบสนองแล้ว" : "ปิดเสียงตอบสนองแล้ว", next ? "🔊" : "🔇");
  });

  document.getElementById("modeToggleBtn")?.addEventListener("click", () => {
    const p = getUserPrefs();
    p.mode = p.mode === "dark" ? "light" : "dark";
    saveUserPrefs(p);
    playMicroSound("tap");
    applyAppearance();
  });

  document.getElementById("liteModeToggleBtn")?.addEventListener("click", () => {
    const p = getUserPrefs();
    p.liteMode = !p.liteMode;
    saveUserPrefs(p);
    applyAppearance();
    showIsland(p.liteMode ? "เปิดโหมดประหยัดพลังงาน" : "ปิดโหมดประหยัดพลังงาน", "🔋");
  });

  document.getElementById("morePwaBtn")?.addEventListener("click", () => {
    openSheet(
      "📲 ติดตั้งเป็นแอป (PWA) & ดู Splash Screen",
      `
      <div class="text-muted mb-3" style="font-size: 13px;">
        <strong>iPhone/iPad (Safari):</strong> กดปุ่มแชร์ (□↑) แล้วเลือก <em>"เพิ่มไปยังหน้าจอโฮม"</em><br/>
        <strong>Android (Chrome):</strong> กดเมนู (⋮) แล้วเลือก <em>"ติดตั้งแอป"</em> หรือ <em>"เพิ่มลงหน้าจอหลัก"</em>
      </div>
      <button id="replaySplashBtn" class="btn-primary" type="button">🔄 เล่น Splash Screen ซ้ำ</button>
    `
    );
    document.getElementById("replaySplashBtn")?.addEventListener("click", () => {
      closeSheet();
      const splash = document.getElementById("splashScreen");
      splash.classList.remove("hidden");
      setTimeout(() => splash.classList.add("hidden"), 1100);
    });
  });

  document.getElementById("helpTourBtn")?.addEventListener("click", () => {
    openSheet(
      "💡 คู่มือใช้งานไว",
      `
      <div style="font-size:13px;line-height:1.6;" class="text-muted">
        • <strong>สลับตัวตน:</strong> กดปุ่มชื่อมุมซ้ายบนเพื่อเลือกตัวตนสมาชิก<br/>
        • <strong>แต่งธีม &amp; พื้นผิว:</strong> กดปุ่ม 🎨 เพื่อเลือก Light/Dark, 16 ธีม 5 ระดับ, Liquid Glass และกรอบอวตาร<br/>
        • <strong>เวรประจำบ้าน:</strong> หน้าหลักจะโชว์อันที่เร่งด่วนที่สุดก่อน และกด "ตั้งค่าเวร" เพื่อเรียงคิว/วันได้<br/>
        • <strong>สแกนสลิป &amp; QR:</strong> กด "แนบสลิป / จ่าย" ในหน้าบิลบ้าน หรือกดปุ่ม QR ในหน้าเคลียร์ยอด
      </div>
    `
    );
  });

  document.getElementById("prevMonthBtn")?.addEventListener("click", async () => {
    state.monthOffset -= 1;
    await bindMonthSubscription();
  });

  document.getElementById("nextMonthBtn")?.addEventListener("click", async () => {
    state.monthOffset += 1;
    await bindMonthSubscription();
  });

  document.getElementById("closeSheetBtn")?.addEventListener("click", closeSheet);
  document.getElementById("sheetBackdrop")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeSheet();
  });
}

// ==========================================================================
// 9. BOOTSTRAP
// ==========================================================================
async function bootstrap() {
  initFxCanvas();
  bindEvents();
  applyAppearance();

  state.unsubGlobal = await subscribeHouseGlobal((gData) => {
    state.globalData = gData;
    renderAllViews();
  });

  await bindMonthSubscription();

  const splashMeta = document.getElementById("splashMeta");
  if (splashMeta) splashMeta.textContent = "ซิงก์ข้อมูลพร้อมใช้งาน";
  setTimeout(() => {
    document.getElementById("splashScreen")?.classList.add("hidden");
  }, 550);
}

bootstrap();
