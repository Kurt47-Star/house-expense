// js/fx-canvas.js — Dual Canvas Motion, Tier-Gated Tap FX, Celebration & Micro-Sound

const bgCanvas = document.getElementById("bgCanvas");
const fxCanvas = document.getElementById("fxCanvas");
const bgCtx = bgCanvas ? bgCanvas.getContext("2d") : null;
const fxCtx = fxCanvas ? fxCanvas.getContext("2d") : null;

let soundEnabled = true;
let bgParticles = [];
let fxParticles = [];
let animFrameId = null;

// Web Audio API Micro-Sound Generator (no external audio files needed)
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundEnabled(enabled) {
  soundEnabled = Boolean(enabled);
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function playMicroSound(type = "tap") {
  if (!soundEnabled || document.body.classList.contains("lite-mode")) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (type === "tap") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.055);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.start(now);
    osc.stop(now + 0.065);
  } else if (type === "success") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(587.33, now);       // D5
    osc.frequency.setValueAtTime(880, now + 0.08);      // A5
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.start(now);
    osc.stop(now + 0.25);
  } else if (type === "unlock") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, now);      // C5
    osc.frequency.setValueAtTime(659.25, now + 0.07);  // E5
    osc.frequency.setValueAtTime(783.99, now + 0.14);  // G5
    osc.frequency.setValueAtTime(1046.5, now + 0.21);  // C6
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.start(now);
    osc.stop(now + 0.37);
  } else if (type === "alert") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.linearRampToValueAtTime(175, now + 0.16);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.19);
  }
}

export function triggerHaptic(pattern = 12) {
  if (navigator.vibrate && !document.body.classList.contains("lite-mode")) {
    try { navigator.vibrate(pattern); } catch (_) {}
  }
}

function resizeCanvases() {
  if (!bgCanvas || !fxCanvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;

  [bgCanvas, fxCanvas].forEach((cvs) => {
    cvs.width = Math.floor(w * dpr);
    cvs.height = Math.floor(h * dpr);
    const ctx = cvs.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  });
}

function getCssVar(name, fallback) {
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
}

export function rebuildBackgroundParticles() {
  if (!bgCanvas) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isMobile = w < 600;
  const theme = document.documentElement.getAttribute("data-theme") || "ocean";
  const count = isMobile ? 22 : 36;

  const accent = getCssVar("--accent", "#38bdf8");
  const accent2 = getCssVar("--accent-2", "#818cf8");

  let kind = "orb";
  if (theme === "sakura") kind = "petal";
  else if (theme === "christmas") kind = "snow";
  else if (theme === "halloween" || theme === "obsidian" || theme === "golden") kind = "ember";
  else if (theme === "aurora" || theme === "prism" || theme === "cyber") kind = "spark";

  bgParticles = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: kind === "orb" ? 28 + Math.random() * 55 : 2.5 + Math.random() * 4.5,
    vx: (Math.random() - 0.5) * 0.45,
    vy: kind === "snow" || kind === "petal" ? 0.45 + Math.random() * 0.85 : (Math.random() - 0.5) * 0.35,
    phase: Math.random() * Math.PI * 2,
    color: Math.random() > 0.45 ? accent : accent2,
    kind
  }));
}

export function spawnCelebration(style = "confetti", count = 34) {
  if (!fxCanvas || document.body.classList.contains("lite-mode")) return;
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight * 0.42;
  const accent = getCssVar("--accent", "#38bdf8");
  const accent2 = getCssVar("--accent-2", "#f59e0b");
  const palette =
    style === "gold"
      ? ["#facc15", "#f59e0b", "#fef08a", "#eab308"]
      : style === "sakura"
      ? ["#f472b6", "#fbcfe8", "#fb7185", "#ffffff"]
      : style === "aurora"
      ? ["#2dd4bf", "#818cf8", "#38bdf8", "#a78bfa"]
      : [accent, accent2, "#10b981", "#f43f5e", "#facc15"];

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
    const speed = 2.5 + Math.random() * 5.5;
    fxParticles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.2,
      size: style === "gold" ? 5 + Math.random() * 4 : 4 + Math.random() * 5,
      color: palette[i % palette.length],
      alpha: 1,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      shape: style === "gold" ? "circle" : i % 2 === 0 ? "rect" : "circle"
    });
  }
}

// Tap FX strictly gated to Pro Max and Plus! tiers only
function handlePointerTap(e) {
  const tier = document.documentElement.getAttribute("data-tier") || "normal";
  if (tier !== "promax" && tier !== "plus") return;
  if (document.body.classList.contains("lite-mode") || !fxCanvas) return;

  const x = e.clientX ?? (e.touches && e.touches[0]?.clientX);
  const y = e.clientY ?? (e.touches && e.touches[0]?.clientY);
  if (typeof x !== "number" || typeof y !== "number") return;

  const accent = getCssVar("--accent", "#22d3ee");
  const accent2 = getCssVar("--accent-2", "#a855f7");

  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.25;
    const speed = 1.6 + Math.random() * 3.4;
    fxParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3 + Math.random() * 3.5,
      color: i % 2 === 0 ? accent : accent2,
      alpha: 0.95,
      rot: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 0.2,
      shape: tier === "plus" ? "circle" : "rect"
    });
  }
}

function renderLoop() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isLite = document.body.classList.contains("lite-mode");

  // 1. Background Canvas
  if (bgCtx) {
    bgCtx.clearRect(0, 0, w, h);
    if (!isLite) {
      for (const p of bgParticles) {
        p.x += p.vx + Math.sin(p.phase) * 0.2;
        p.y += p.vy;
        p.phase += 0.02;

        if (p.y > h + 60) { p.y = -40; p.x = Math.random() * w; }
        if (p.y < -60) { p.y = h + 40; }
        if (p.x > w + 60) { p.x = -40; }
        if (p.x < -60) { p.x = w + 40; }

        bgCtx.save();
        if (p.kind === "orb") {
          const grad = bgCtx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, "transparent");
          bgCtx.globalAlpha = 0.16;
          bgCtx.fillStyle = grad;
          bgCtx.beginPath();
          bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          bgCtx.fill();
        } else {
          bgCtx.globalAlpha = 0.45;
          bgCtx.fillStyle = p.color;
          bgCtx.translate(p.x, p.y);
          bgCtx.rotate(p.phase);
          bgCtx.beginPath();
          bgCtx.arc(0, 0, p.r, 0, Math.PI * 2);
          bgCtx.fill();
        }
        bgCtx.restore();
      }
    }
  }

  // 2. Foreground FX Canvas (Tap & Celebration)
  if (fxCtx) {
    fxCtx.clearRect(0, 0, w, h);
    if (!isLite && fxParticles.length > 0) {
      for (let i = fxParticles.length - 1; i >= 0; i--) {
        const pt = fxParticles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.12;
        pt.vx *= 0.985;
        pt.rot += pt.vRot;
        pt.alpha -= 0.022;

        if (pt.alpha <= 0) {
          fxParticles.splice(i, 1);
          continue;
        }

        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, pt.alpha);
        fxCtx.fillStyle = pt.color;
        fxCtx.translate(pt.x, pt.y);
        fxCtx.rotate(pt.rot);
        if (pt.shape === "circle") {
          fxCtx.beginPath();
          fxCtx.arc(0, 0, pt.size, 0, Math.PI * 2);
          fxCtx.fill();
        } else {
          fxCtx.fillRect(-pt.size, -pt.size * 0.55, pt.size * 2, pt.size * 1.1);
        }
        fxCtx.restore();
      }
    }
  }

  animFrameId = requestAnimationFrame(renderLoop);
}

export function initFxCanvas() {
  resizeCanvases();
  rebuildBackgroundParticles();
  window.addEventListener("resize", () => {
    resizeCanvases();
    rebuildBackgroundParticles();
  });
  window.addEventListener("pointerdown", handlePointerTap, { passive: true });
  if (!animFrameId) {
    animFrameId = requestAnimationFrame(renderLoop);
  }
}
