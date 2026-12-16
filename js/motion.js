// js/motion.js — Spring Sheet, Button Send Morph, Split-Spring Pill (s-split) & Badge Pop

function prefersReducedMotion() {
  return (
    document.body?.classList.contains("lite-mode") ||
    (typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

// ==========================================================================
// 1. SPRING BOTTOM SHEET (spring(260, 20, 1) open + easeInCubic close + drag)
// ==========================================================================
let sheetRaf = 0;
let sheetCloseTimer = 0;

function cancelSheetMotion() {
  if (sheetRaf) {
    cancelAnimationFrame(sheetRaf);
    sheetRaf = 0;
  }
  if (sheetCloseTimer) {
    clearTimeout(sheetCloseTimer);
    sheetCloseTimer = 0;
  }
}

export function animateSpringSheetOpen(backdropEl, panelEl) {
  if (!backdropEl || !panelEl) return;
  cancelSheetMotion();

  backdropEl.style.backgroundColor = "";
  backdropEl.classList.remove("hidden", "sheet-closing");
  // Force layout so backdrop opacity transition runs smoothly
  void backdropEl.offsetWidth;
  backdropEl.classList.add("sheet-open");

  if (prefersReducedMotion()) {
    panelEl.style.transform = "translateY(0px)";
    return;
  }

  const startY = Math.min(window.innerHeight * 0.72, Math.max(320, panelEl.offsetHeight || 420));
  let y = startY;
  let v = 0;
  const stiffness = 260;
  const damping = 20;
  const mass = 1;
  let lastTs = performance.now();

  panelEl.style.transform = `translateY(${y.toFixed(1)}px)`;

  const step = (now) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastTs) / 1000));
    lastTs = now;

    // Semi-implicit Euler integration of spring(260, 20, 1) -> ~8% upward overshoot
    const force = -stiffness * y - damping * v;
    const acc = force / mass;
    v += acc * dt;
    y += v * dt;

    // Clamp slight upward overshoot nicely so bottom edge stays grounded
    const visualY = Math.max(-22, y);
    panelEl.style.transform = `translateY(${visualY.toFixed(2)}px)`;

    if (Math.abs(y) < 0.35 && Math.abs(v) < 2.5) {
      panelEl.style.transform = "translateY(0px)";
      sheetRaf = 0;
      return;
    }
    sheetRaf = requestAnimationFrame(step);
  };

  sheetRaf = requestAnimationFrame(step);
}

export function animateSpringSheetClose(backdropEl, panelEl, onDone = null) {
  if (!backdropEl || !panelEl || backdropEl.classList.contains("hidden")) {
    if (typeof onDone === "function") onDone();
    return;
  }
  cancelSheetMotion();

  if (prefersReducedMotion()) {
    backdropEl.style.backgroundColor = "";
    backdropEl.classList.remove("sheet-open", "sheet-closing");
    backdropEl.classList.add("hidden");
    panelEl.style.transform = "translateY(105%)";
    if (typeof onDone === "function") onDone();
    return;
  }

  backdropEl.style.backgroundColor = "";
  backdropEl.classList.remove("sheet-open");
  backdropEl.classList.add("sheet-closing");

  const startMatch = panelEl.style.transform.match(/translateY\((-?[\d.]+)px\)/);
  const startY = startMatch ? parseFloat(startMatch[1]) : 0;
  const endY = Math.max(panelEl.offsetHeight + 40, window.innerHeight * 0.65);
  const duration = 240;
  const t0 = performance.now();

  const step = (now) => {
    const p = Math.min(1, (now - t0) / duration);
    // easeInCubic (matches reference close curve)
    const eased = p * p * p;
    const curY = startY + (endY - startY) * eased;
    panelEl.style.transform = `translateY(${curY.toFixed(1)}px)`;

    if (p >= 1) {
      sheetRaf = 0;
      backdropEl.classList.remove("sheet-closing");
      backdropEl.classList.add("hidden");
      panelEl.style.transform = "translateY(105%)";
      if (typeof onDone === "function") onDone();
      return;
    }
    sheetRaf = requestAnimationFrame(step);
  };

  sheetRaf = requestAnimationFrame(step);
}

function animateSheetToOffset(backdropEl, panelEl, targetY, duration = 560) {
  cancelSheetMotion();
  const curMatch = panelEl.style.transform.match(/translateY\((-?[\d.]+)px\)/);
  const startY = curMatch ? parseFloat(curMatch[1]) : 0;
  const maxRange = Math.max(260, panelEl.offsetHeight || window.innerHeight * 0.65);

  const setBackdropAlpha = (alpha) => {
    backdropEl.style.backgroundColor = alpha >= 0.675 ? "" : `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
  };

  if (prefersReducedMotion()) {
    panelEl.style.transform = `translateY(${targetY.toFixed(1)}px)`;
    const openProg = Math.max(0.15, Math.min(1, 1 - Math.max(0, targetY) / maxRange));
    setBackdropAlpha(targetY <= 1 ? 0.68 : 0.68 * openProg);
    return;
  }

  const curBgMatch = backdropEl.style.backgroundColor.match(/rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*([\d.]+)\s*\)/);
  const startAlpha = curBgMatch ? parseFloat(curBgMatch[1]) : 0.68;
  const targetAlpha = targetY <= 1 ? 0.68 : Math.max(0.20, Math.min(0.68, 0.68 * (1 - targetY / maxRange)));
  const t0 = performance.now();

  const step = (now) => {
    const p = Math.min(1, (now - t0) / duration);
    // easeOutCubic: 1 - (1 - p)^3 (matches #motion=bottom-sheet-drag snap curve)
    const eased = 1 - Math.pow(1 - p, 3);
    const curY = startY + (targetY - startY) * eased;
    const curAlpha = startAlpha + (targetAlpha - startAlpha) * eased;
    panelEl.style.transform = `translateY(${curY.toFixed(2)}px)`;
    setBackdropAlpha(p >= 1 && targetY <= 1 ? 0.68 : curAlpha);

    if (p >= 1) {
      sheetRaf = 0;
      panelEl.style.transform = `translateY(${targetY.toFixed(1)}px)`;
      return;
    }
    sheetRaf = requestAnimationFrame(step);
  };
  sheetRaf = requestAnimationFrame(step);
}

export function initSpringSheetGestures(backdropEl, panelEl, handleEl, onRequestClose) {
  if (!backdropEl || !panelEl || !handleEl) return;
  let dragging = false;
  let startY = 0;
  let baseOffset = 0;
  let lastY = 0;
  let lastTime = 0;
  let velocity = 0;
  let currentOffset = 0;

  const getCurrentY = () => {
    const m = panelEl.style.transform.match(/translateY\((-?[\d.]+)px\)/);
    return m ? parseFloat(m[1]) : 0;
  };

  const getDetents = () => {
    const h = Math.max(300, panelEl.offsetHeight || window.innerHeight * 0.65);
    return {
      full: 0,
      mid: Math.round(h * 0.38),      // ~62% visible height detent
      dismiss: Math.round(h * 0.62),  // past ~38% remaining -> dismiss
      maxRange: h
    };
  };

  const onStart = (clientY) => {
    if (backdropEl.classList.contains("hidden")) return;
    cancelSheetMotion();
    dragging = true;
    baseOffset = Math.max(0, getCurrentY());
    startY = clientY;
    lastY = clientY;
    lastTime = performance.now();
    velocity = 0;
    currentOffset = baseOffset;
    backdropEl.classList.add("is-dragging");
  };

  const onMove = (clientY) => {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastTime);
    velocity = ((clientY - lastY) / dt) * 1000;
    lastY = clientY;
    lastTime = now;

    const rawOffset = baseOffset + (clientY - startY);
    // Rubber-band resistance when pulling above full detent; 1:1 tracking downward
    currentOffset = rawOffset < 0 ? rawOffset * 0.22 : rawOffset;
    panelEl.style.transform = `translateY(${currentOffset.toFixed(1)}px)`;

    // Couple backdrop darkness (NOT parent opacity) directly to sheet open progress
    const { maxRange } = getDetents();
    const openProgress = Math.max(0.08, Math.min(1, 1 - Math.max(0, currentOffset) / maxRange));
    backdropEl.style.backgroundColor = `rgba(0, 0, 0, ${(0.68 * openProgress).toFixed(3)})`;
  };

  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    backdropEl.classList.remove("is-dragging");

    const { full, mid, dismiss } = getDetents();
    // Project release point using velocity (matches #motion=bottom-sheet-drag)
    const projected = currentOffset + velocity * 0.16;

    if (currentOffset > dismiss || (projected > dismiss && velocity > 280) || (currentOffset > 44 && velocity > 680)) {
      backdropEl.style.backgroundColor = "";
      if (typeof onRequestClose === "function") onRequestClose();
      return;
    }

    // Choose nearest detent between full (100%) and mid (~60%)
    const snapTarget = projected > mid * 0.55 ? mid : full;
    animateSheetToOffset(backdropEl, panelEl, snapTarget, 560);
  };

  handleEl.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    handleEl.setPointerCapture?.(e.pointerId);
    onStart(e.clientY);
  });
  handleEl.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    onMove(e.clientY);
  });
  handleEl.addEventListener("pointerup", onEnd);
  handleEl.addEventListener("pointercancel", onEnd);

  // Double-tap handle to toggle between 100% and 60% detents
  handleEl.addEventListener("dblclick", (e) => {
    if (e.target.closest("button")) return;
    const { full, mid } = getDetents();
    const cur = getCurrentY();
    animateSheetToOffset(backdropEl, panelEl, cur > mid * 0.4 ? full : mid, 520);
  });

  // Pull-down handoff from inner scroll body ONLY when scrollTop === 0
  const bodyEl = panelEl.querySelector("#sheetBody");
  if (bodyEl) {
    let bodyStartY = 0;
    let bodyTracking = false;
    bodyEl.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      bodyStartY = e.touches[0].clientY;
      bodyTracking = bodyEl.scrollTop <= 0;
    }, { passive: true });
    bodyEl.addEventListener("touchmove", (e) => {
      if (!bodyTracking || e.touches.length !== 1) return;
      const dy = e.touches[0].clientY - bodyStartY;
      if (!dragging && dy > 10 && bodyEl.scrollTop <= 0) {
        onStart(e.touches[0].clientY);
      }
      if (dragging) {
        if (e.cancelable) e.preventDefault();
        onMove(e.touches[0].clientY);
      }
    }, { passive: false });
    bodyEl.addEventListener("touchend", () => {
      bodyTracking = false;
      onEnd();
    }, { passive: true });
    bodyEl.addEventListener("touchcancel", () => {
      bodyTracking = false;
      onEnd();
    }, { passive: true });
  }

  // Keyboard accessibility: Escape closes open sheet
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdropEl.classList.contains("hidden")) {
      if (typeof onRequestClose === "function") onRequestClose();
    }
  });
}

// ==========================================================================
// 2. SPLIT-SPRING STRETCHING PILL (s-split: lead 320/30, trail 140/22)
// ==========================================================================
const splitPillStates = new WeakMap();

export function animateSplitPill(pillEl, trackEl, targetBtn, { instant = false } = {}) {
  if (!pillEl || !trackEl || !targetBtn) return;

  const trackRect = trackEl.getBoundingClientRect();
  const btnRect = targetBtn.getBoundingClientRect();
  if (trackRect.width <= 0 || btnRect.width <= 0) return;

  const targetLeft = btnRect.left - trackRect.left - (trackEl.clientLeft || 0);
  const targetRight = targetLeft + btnRect.width;

  pillEl.classList.add("split-pill-spring");

  let st = splitPillStates.get(pillEl);
  if (!st || instant || prefersReducedMotion()) {
    if (st?.raf) cancelAnimationFrame(st.raf);
    st = {
      left: targetLeft,
      right: targetRight,
      vLeft: 0,
      vRight: 0,
      targetLeft,
      targetRight,
      raf: 0,
      lastTs: 0
    };
    splitPillStates.set(pillEl, st);
    pillEl.style.transform = `translateX(${targetLeft.toFixed(2)}px)`;
    pillEl.style.width = `${Math.max(8, targetRight - targetLeft).toFixed(2)}px`;
    return;
  }

  st.targetLeft = targetLeft;
  st.targetRight = targetRight;
  if (st.raf) cancelAnimationFrame(st.raf);
  st.lastTs = performance.now();

  const step = (now) => {
    const dt = Math.min(0.032, Math.max(0.004, (now - st.lastTs) / 1000));
    st.lastTs = now;

    // Moving right -> right edge is leading (fast 320/30), left edge is trailing (soft 140/22)
    // Moving left  -> left edge is leading (fast 320/30), right edge is trailing (soft 140/22)
    const movingRight = st.targetLeft >= st.left;
    const kLeft = movingRight ? 140 : 320;
    const dLeft = movingRight ? 22 : 30;
    const kRight = movingRight ? 320 : 140;
    const dRight = movingRight ? 30 : 22;

    st.vLeft += (kLeft * (st.targetLeft - st.left) - dLeft * st.vLeft) * dt;
    st.left += st.vLeft * dt;

    st.vRight += (kRight * (st.targetRight - st.right) - dRight * st.vRight) * dt;
    st.right += st.vRight * dt;

    const minL = Math.min(st.left, st.right);
    const maxR = Math.max(st.left, st.right);
    const width = Math.max(12, maxR - minL);

    pillEl.style.transform = `translateX(${minL.toFixed(2)}px)`;
    pillEl.style.width = `${width.toFixed(2)}px`;

    const settled =
      Math.abs(st.targetLeft - st.left) < 0.25 &&
      Math.abs(st.targetRight - st.right) < 0.25 &&
      Math.abs(st.vLeft) < 1.5 &&
      Math.abs(st.vRight) < 1.5;

    if (settled) {
      st.left = st.targetLeft;
      st.right = st.targetRight;
      st.vLeft = 0;
      st.vRight = 0;
      st.raf = 0;
      pillEl.style.transform = `translateX(${st.targetLeft.toFixed(2)}px)`;
      pillEl.style.width = `${Math.max(8, st.targetRight - st.targetLeft).toFixed(2)}px`;
      return;
    }

    st.raf = requestAnimationFrame(step);
  };

  st.raf = requestAnimationFrame(step);
}

// ==========================================================================
// 3. BUTTON SEND MORPH (Shrink -> Paper Plane -> Green Checkmark Pop)
// ==========================================================================
const PLANE_SVG = `
  <svg class="sm-plane-svg w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M22 2L11 13"></path>
    <path d="M22 2L15 22L11 13L2 9L22 2Z"></path>
  </svg>
  <span class="flex items-center gap-0.5 absolute bottom-2 left-2.5">
    <span class="sm-trail-dot w-1 h-1 rounded-full bg-current"></span>
    <span class="sm-trail-dot w-1 h-1 rounded-full bg-current"></span>
    <span class="sm-trail-dot w-1 h-1 rounded-full bg-current"></span>
  </span>`;

const CHECK_SVG = `
  <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path class="sm-check-path" d="M5 13l4 4L19 7"></path>
  </svg>`;

export function prepareSendMorphButton(btn) {
  if (!btn || btn.dataset.sendMorphReady === "1") return btn;

  // Wrap button inside a stable-height flex slot so morphing width to 48px centers smoothly
  if (!btn.parentElement?.classList.contains("send-morph-slot")) {
    const slot = document.createElement("div");
    slot.className = "send-morph-slot";
    btn.parentNode?.insertBefore(slot, btn);
    slot.appendChild(btn);
  }

  const labelText = btn.textContent?.trim() || "ยืนยัน";
  btn.classList.add("send-morph-btn");
  btn.innerHTML = `
    <span class="sm-label">${labelText}</span>
    <span class="sm-stage sm-plane-stage" aria-hidden="true">${PLANE_SVG}</span>
    <span class="sm-stage sm-check-stage" aria-hidden="true">${CHECK_SVG}</span>`;
  btn.dataset.sendMorphReady = "1";
  return btn;
}

export function setSendMorphLabel(btn, text) {
  if (!btn) return;
  const lbl = btn.querySelector(".sm-label");
  if (lbl) lbl.textContent = text;
  else btn.textContent = text;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function runSendMorph(btn, asyncTask, { minSendMs = 380, successHoldMs = 460 } = {}) {
  if (!btn) return asyncTask();
  prepareSendMorphButton(btn);

  btn.disabled = true;
  btn.classList.remove("is-success", "is-error");
  btn.classList.add("is-sending");

  const startTs = performance.now();
  try {
    const result = await asyncTask();
    if (result === false) {
      btn.classList.remove("is-sending");
      btn.classList.add("is-error");
      btn.disabled = false;
      setTimeout(() => btn.classList.remove("is-error"), 400);
      return false;
    }

    if (!prefersReducedMotion()) {
      const elapsed = performance.now() - startTs;
      if (elapsed < minSendMs) await sleep(minSendMs - elapsed);
    }

    btn.classList.remove("is-sending");
    btn.classList.add("is-success");

    if (!prefersReducedMotion() && successHoldMs > 0) {
      await sleep(successHoldMs);
    }
    return result;
  } catch (err) {
    btn.classList.remove("is-sending", "is-success");
    btn.classList.add("is-error");
    btn.disabled = false;
    setTimeout(() => btn.classList.remove("is-error"), 400);
    throw err;
  }
}

// ==========================================================================
// 4. BADGE POP (Static parent icon, bouncy overshoot corner badge)
// ==========================================================================
export function updateBadgePop(badgeEl, count, { label = "" } = {}) {
  if (!badgeEl) return;
  const num = Number(count) || 0;
  const prev = Number(badgeEl.dataset.badgeCount || 0);
  const nextText = label || (num > 9 ? "9+" : num > 0 ? String(num) : "");

  if (num <= 0) {
    badgeEl.dataset.badgeCount = "0";
    badgeEl.textContent = "";
    badgeEl.classList.remove("is-visible", "badge-pop-anim");
    return;
  }

  badgeEl.textContent = nextText;
  badgeEl.classList.add("is-visible");

  if (prev !== num) {
    badgeEl.dataset.badgeCount = String(num);
    if (!prefersReducedMotion()) {
      badgeEl.classList.remove("badge-pop-anim");
      void badgeEl.offsetWidth;
      badgeEl.classList.add("badge-pop-anim");
    }
  }
}

// ==========================================================================
// 5. DRAGGABLE TAB BAR (Finger-following drag + velocity snap: bottom-sheet-drag)
// ==========================================================================
const boundDragTracks = new WeakSet();

export function initDraggableTabBar(trackEl, pillEl, itemSelector, onSelect) {
  if (!trackEl || !pillEl || boundDragTracks.has(trackEl)) return;
  boundDragTracks.add(trackEl);

  let pointerDown = false;
  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastTs = 0;
  let velocityX = 0;
  let pillOffset = 0;
  let pillWidth = 0;
  let suppressNextClick = false;

  const getItems = () => Array.from(trackEl.querySelectorAll(itemSelector));

  const findNearestButton = (centerX) => {
    const items = getItems();
    const trackRect = trackEl.getBoundingClientRect();
    let best = items[0] || null;
    let bestDist = Infinity;
    for (const btn of items) {
      const r = btn.getBoundingClientRect();
      const btnCenter = r.left - trackRect.left - (trackEl.clientLeft || 0) + r.width / 2;
      const d = Math.abs(btnCenter - centerX);
      if (d < bestDist) {
        bestDist = d;
        best = btn;
      }
    }
    return best;
  };

  trackEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const items = getItems();
    if (items.length < 2) return;
    pointerDown = true;
    dragging = false;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    lastTs = performance.now();
    velocityX = 0;
  });

  trackEl.addEventListener("pointermove", (e) => {
    if (!pointerDown || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        pointerDown = false;
        return;
      }
      if (Math.abs(dx) < 7) return;
      dragging = true;
      trackEl.classList.add("is-dragging");
      trackEl.setPointerCapture?.(pointerId);

      // Pause any active split-pill RAF so pill tracks finger 1:1 with zero lag
      const st = splitPillStates.get(pillEl);
      if (st?.raf) {
        cancelAnimationFrame(st.raf);
        st.raf = 0;
      }
      const items = getItems();
      const trackRect = trackEl.getBoundingClientRect();
      const activeRect = items[0]?.getBoundingClientRect();
      pillWidth = activeRect ? activeRect.width : trackRect.width / items.length;
    }

    const now = performance.now();
    const dt = Math.max(1, now - lastTs);
    velocityX = ((e.clientX - lastX) / dt) * 1000;
    lastX = e.clientX;
    lastTs = now;

    const trackRect = trackEl.getBoundingClientRect();
    const padLeft = (trackEl.clientLeft || 0);
    const items = getItems();
    const firstRect = items[0].getBoundingClientRect();
    const lastRect = items[items.length - 1].getBoundingClientRect();
    const minLeft = firstRect.left - trackRect.left - padLeft;
    const maxLeft = lastRect.left - trackRect.left - padLeft;

    const pointerLocalX = e.clientX - trackRect.left - padLeft;
    let rawLeft = pointerLocalX - pillWidth / 2;

    // Gentle rubber-band at edges
    if (rawLeft < minLeft) rawLeft = minLeft + (rawLeft - minLeft) * 0.25;
    if (rawLeft > maxLeft) rawLeft = maxLeft + (rawLeft - maxLeft) * 0.25;

    pillOffset = rawLeft;
    // Slight velocity stretch while scrubbing
    const speedStretch = Math.min(14, Math.abs(velocityX) * 0.012);
    const visualLeft = velocityX < 0 ? rawLeft - speedStretch * 0.5 : rawLeft;
    pillEl.classList.add("split-pill-spring");
    pillEl.style.transform = `translateX(${visualLeft.toFixed(2)}px)`;
    pillEl.style.width = `${(pillWidth + speedStretch).toFixed(2)}px`;

    // Sync splitPillStates so releasing snaps smoothly from the finger's live position!
    splitPillStates.set(pillEl, {
      left: visualLeft,
      right: visualLeft + pillWidth + speedStretch,
      vLeft: velocityX * 0.35,
      vRight: velocityX * 0.35,
      targetLeft: visualLeft,
      targetRight: visualLeft + pillWidth + speedStretch,
      raf: 0,
      lastTs: now
    });
  });

  const finishDrag = (e) => {
    if (!pointerDown || e.pointerId !== pointerId) return;
    pointerDown = false;
    if (!dragging) return;
    dragging = false;
    trackEl.classList.remove("is-dragging");
    suppressNextClick = true;
    setTimeout(() => { suppressNextClick = false; }, 120);

    // Project destination using release position + horizontal velocity
    const projectedCenter = pillOffset + pillWidth / 2 + velocityX * 0.13;
    const targetBtn = findNearestButton(projectedCenter);
    if (targetBtn) {
      animateSplitPill(pillEl, trackEl, targetBtn);
      if (typeof onSelect === "function") onSelect(targetBtn);
    }
  };

  trackEl.addEventListener("pointerup", finishDrag);
  trackEl.addEventListener("pointercancel", finishDrag);
  trackEl.addEventListener("click", (e) => {
    if (suppressNextClick) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}

// ==========================================================================
// 6. CASCADE LIST (#motion=list-cascade: Y -20 -> +3 -> 0, 60ms stagger)
// ==========================================================================
export function animateListCascade(containerEl, { staggerMs = 60, maxItems = 10 } = {}) {
  if (!containerEl || prefersReducedMotion()) return;

  // Collect top-level visible visual cards inside the tab/section without double-animating nested children
  const rawNodes = [];
  const walk = (parent, depth = 0) => {
    if (!parent || depth > 2) return;
    for (const child of Array.from(parent.children)) {
      if (child.classList.contains("hidden")) continue;
      if (
        child.classList.contains("hero-card") ||
        child.classList.contains("glass-card") ||
        child.classList.contains("action-guide-banner") ||
        child.classList.contains("seg-2") ||
        child.classList.contains("seg-3") ||
        child.classList.contains("seg-4")
      ) {
        rawNodes.push(child);
      } else if (child.tagName === "DIV" || child.tagName === "SECTION") {
        // Recurse into layout wrappers (like #fundView-weekly, #billsMembersList, grids)
        if (child.children.length > 0 && depth < 2) {
          walk(child, depth + 1);
        } else {
          rawNodes.push(child);
        }
      }
    }
  };
  walk(containerEl, 0);

  const items = rawNodes.slice(0, maxItems);
  items.forEach((el, idx) => {
    el.classList.remove("cascade-item");
    el.style.setProperty("--cascade-delay", `${idx * staggerMs}ms`);
  });

  // Trigger clean reflow once for the whole batch
  if (items.length > 0) void containerEl.offsetWidth;

  items.forEach((el, idx) => {
    el.classList.add("cascade-item");
    const totalMs = 660 + idx * staggerMs;
    setTimeout(() => {
      el.classList.remove("cascade-item");
      el.style.removeProperty("--cascade-delay");
    }, totalMs);
  });
}

// ==========================================================================
// 7. LIST TRIM COLLAPSE (#motion=list-trim-collapse)
// ==========================================================================
export function animateListTrimCollapse(rowEl) {
  if (!rowEl || !rowEl.isConnected || prefersReducedMotion()) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const rect = rowEl.getBoundingClientRect();
    const cs = getComputedStyle(rowEl);
    const startH = rect.height;
    const startMT = parseFloat(cs.marginTop) || 0;
    const startMB = parseFloat(cs.marginBottom) || 0;
    const startPT = parseFloat(cs.paddingTop) || 0;
    const startPB = parseFloat(cs.paddingBottom) || 0;

    rowEl.classList.add("trim-collapsing");
    rowEl.style.height = `${startH}px`;
    rowEl.style.boxSizing = "border-box";

    const collapseDur = 250; // easeInCubic opacity 1->0, scaleY 1->0
    const shiftDelay = 90;   // 90-100ms stagger before freeing vertical slot
    const shiftDur = 300;    // easeOutCubic height/margin -> 0 so siblings slide up smoothly
    const totalDur = shiftDelay + shiftDur;
    const t0 = performance.now();

    const step = (now) => {
      const elapsed = now - t0;

      // Phase 1: row fades & shrinks vertically around center (0..250ms, easeInCubic)
      const p1 = Math.min(1, elapsed / collapseDur);
      const e1 = p1 * p1 * p1;
      rowEl.style.opacity = String(Math.max(0, 1 - e1).toFixed(3));
      rowEl.style.transform = `scaleY(${Math.max(0.01, 1 - e1).toFixed(3)})`;

      // Phase 2: slot height & margins trim to 0 so following rows slide upward smoothly (90..390ms, easeOutCubic)
      if (elapsed >= shiftDelay) {
        const p2 = Math.min(1, (elapsed - shiftDelay) / shiftDur);
        const e2 = 1 - Math.pow(1 - p2, 3);
        const rem = 1 - e2;
        rowEl.style.height = `${(startH * rem).toFixed(2)}px`;
        rowEl.style.marginTop = `${(startMT * rem).toFixed(2)}px`;
        rowEl.style.marginBottom = `${(startMB * rem).toFixed(2)}px`;
        rowEl.style.paddingTop = `${(startPT * rem).toFixed(2)}px`;
        rowEl.style.paddingBottom = `${(startPB * rem).toFixed(2)}px`;
        rowEl.style.borderWidth = p2 > 0.7 ? "0px" : "";
      }

      if (elapsed >= totalDur) {
        rowEl.style.display = "none";
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
  });
}

// ==========================================================================
// 8. IN-PAGE ACTION SPOTLIGHT FLASH (Pairs with Badge Pop guidance)
// ==========================================================================
export function spotlightActionTarget(targetEl) {
  if (!targetEl) return;
  targetEl.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
  if (prefersReducedMotion()) return;
  targetEl.classList.remove("action-spotlight-flash");
  void targetEl.offsetWidth;
  targetEl.classList.add("action-spotlight-flash");
  setTimeout(() => targetEl.classList.remove("action-spotlight-flash"), 760);
}

