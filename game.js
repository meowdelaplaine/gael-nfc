(() => {
"use strict";

/* ==========================================
   HERO GAME - CYBERSTAGE
   VERSION COMPLETE
   ========================================== */

const CFG = window.CONFIG || {};
const $ = s => document.querySelector(s);

const W = 400;
const H = 720;
const TOP = 105;
const HIT = 590;
const BOTTOM = 710;

const GOOD = 0.15;
const PERFECT = 0.07;

const KEYS = { d: 0, f: 1, j: 2, k: 3 };
const LABELS = ["D", "F", "J", "K"];

const clamp = (v, a, b) =>
  Number.isFinite(Number(v))
    ? Math.max(a, Math.min(b, Number(v)))
    : a;

const fmt = n => Math.round(n).toLocaleString("fr-FR");

/* ==========================================
   SAUVEGARDE
   ========================================== */

const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem("heroGame:" + k);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },

  set(k, v) {
    try {
      localStorage.setItem(
        "heroGame:" + k,
        JSON.stringify(v)
      );
    } catch {}
  },

  remove(k) {
    try {
      localStorage.removeItem("heroGame:" + k);
    } catch {}
  }
};

/* ==========================================
   SKINS
   ========================================== */

const SKINS = [
  {
    id: "classic",
    name: "Classique Rock",
    bg: ["#190b30", "#04040d"],
    colors: ["#39e75f", "#ff4d6d", "#ffd447", "#3b91ff"],
    accent: "#b78cff"
  },
  {
    id: "neon",
    name: "Cyber Genji",
    bg: ["#092e1b", "#010b08"],
    colors: ["#b6ff00", "#00ffa3", "#00eaff", "#8aff45"],
    accent: "#9dff00"
  },
  {
    id: "shuriken",
    name: "Shuriken Master",
    bg: ["#082b3d", "#020711"],
    colors: ["#00eaff", "#00ffc8", "#a5f7ff", "#65ff9c"],
    accent: "#00eaff"
  },
  {
    id: "dragon",
    name: "Dragon Blade",
    bg: ["#053a2b", "#010d0c"],
    colors: ["#00ff99", "#37ff54", "#00eaff", "#c2ff00"],
    accent: "#00ffae"
  },
  {
    id: "gold",
    name: "Légende Dorée",
    bg: ["#4b2d05", "#110900"],
    colors: ["#ffd700", "#ffae00", "#fff0a3", "#ff7b00"],
    accent: "#ffd700"
  },
  {
    id: "christmas",
    name: "Christmas Hero",
    bg: ["#123b4b", "#061321"],
    colors: ["#ff4242", "#ffffff", "#43e888", "#83ddff"],
    accent: "#ffffff"
  }
];

const thresholds =
  CFG.skinThresholds || [0, 15000, 45000, 100000, 200000];

SKINS.forEach((s, i) => {
  s.threshold = i < 5
    ? clamp(thresholds[i] ?? i * 50000, 0, 1e9)
    : null;
});

/* ==========================================
   NOEL
   ========================================== */

const XMAS = CFG.christmas || {
  enabled: true,
  requiredScore: 10000,
  deadline: "2026-12-31T23:59:59"
};

const deadline = new Date(
  XMAS.deadline || "2026-12-31T23:59:59"
).getTime();

const xmasOpen = () =>
  XMAS.enabled !== false &&
  Number.isFinite(deadline) &&
  Date.now() <= deadline;

const xmasOwned = () =>
  store.get("christmasSkin", false) === true;

let total = Number(store.get("total", 0)) || 0;
let selectedSkin = store.get("skin", "classic");

const unlocked = s =>
  s.id === "christmas"
    ? xmasOwned()
    : total >= s.threshold;

const skinNow = () => {
  const s = SKINS.find(k => k.id === selectedSkin);
  return s && unlocked(s) ? s : SKINS[0];
};

/* ==========================================
   MORCEAUX
   ========================================== */

const defaults = [
  {
    name: "Morceau 1",
    bpm: 90,
    level: "Facile",
    approach: 1.7,
    file: "Music/song1.mp3",
    offset: 0
  },
  {
    name: "Morceau 2",
    bpm: 118,
    level: "Normal",
    approach: 1.6,
    file: "Music/song2.mp3",
    offset: 0
  },
  {
    name: "Morceau 3",
    bpm: 126,
    level: "Difficile",
    approach: 1.5,
    file: "Music/song3.mp3",
    offset: 0
  }
];

const SONGS = defaults.map((s, i) => {
  const c = CFG.songs?.[i] || {};

  return {
    ...s,
    ...c,
    bpm: clamp(c.bpm ?? s.bpm, 40, 220),
    approach: clamp(c.approach ?? s.approach, 1, 3),
    offset: clamp(c.offset ?? s.offset, 0, 30),
    length: clamp(c.length ?? s.length ?? 0, 0, 900)
  };
});


const CHORDS = [
  [
    [220, 261.63, 329.63, 440],
    [174.61, 220, 261.63, 349.23],
    [261.63, 329.63, 392, 523.25],
    [196, 246.94, 293.66, 392]
  ],
  [
    [164.81, 196, 246.94, 329.63],
    [261.63, 329.63, 392, 523.25],
    [196, 246.94, 293.66, 392],
    [293.66, 369.99, 440, 587.33]
  ],
  [
    [293.66, 349.23, 440, 587.33],
    [233.08, 293.66, 349.23, 466.16],
    [174.61, 220, 261.63, 349.23],
    [261.63, 329.63, 392, 523.25]
  ]
];

let songIndex = Math.floor(
  clamp(store.get("song", 0), 0, 2)
);

/* ==========================================
   OPTIONS DE TEST
   ========================================== */

const params = new URLSearchParams(location.search);

if (params.get("reset") === "1") {
  [
    "total", "best", "skin", "song",
    "secret", "isis", "christmasSkin"
  ].forEach(k => store.remove(k));

  total = 0;
  selectedSkin = "classic";
  songIndex = 0;
}

if (params.get("unlock") === "all") {
  total = Math.max(total, SKINS[4].threshold);
  store.set("total", total);
}

if (params.get("unlock") === "christmas") {
  store.set("christmasSkin", true);
}

if (params.get("isis") === "1") {
  store.set("isis", 1);
}

if (params.get("isis") === "0") {
  store.set("isis", 0);
}

/* ==========================================
   CANVAS
   ========================================== */

const canvas = $("#c");
const ctx = canvas.getContext("2d");
const stage = $("#stage");

canvas.width = W * 2;
canvas.height = H * 2;
ctx.scale(2, 2);
canvas.style.touchAction = "none";

function fit() {
  const wrap = $("#wrap");

  const scale = Math.max(
    0.01,
    Math.min(
      wrap.clientWidth / W,
      wrap.clientHeight / H
    )
  );

  stage.style.width = Math.floor(W * scale) + "px";
  stage.style.height = Math.floor(H * scale) + "px";
  stage.style.setProperty("--s", scale.toFixed(3));
}

window.addEventListener("resize", fit);
fit();

/* ==========================================
   AUDIO
   ========================================== */

let audio = null;
let startTime = 0;

let musicSource = null;
let musicBuffer = null;
let musicGain = null;
let loadToken = 0;
const rawMusic = {};

async function loadMusic(i, ac) {
  const url = SONGS[i].file;
  if (!url) return null;

  try {
    if (!rawMusic[i]) {
      const res = await fetch(encodeURI(url));
      if (!res.ok) throw new Error("HTTP " + res.status);
      rawMusic[i] = await res.arrayBuffer();
    }

    return await ac.decodeAudioData(rawMusic[i].slice(0));
  } catch (err) {
    console.warn("Musique non chargée :", url, err);
    return null;
  }
}

function stopAudio() {
  if (musicSource) {
    try { musicSource.stop(); } catch {}
    musicSource = null;
  }

  if (audio) {
    const a = audio;
    audio = null;
    a.close().catch(() => {});
  }
}

function initAudio() {
  const A =
    window.AudioContext ||
    window.webkitAudioContext;

  if (!A) return false;

  stopAudio();

  audio = new A();
  audio.resume().catch(() => {});

  return true;
}

function tone(freq, dur = 0.2, vol = 0.12) {
  if (!audio || audio.state !== "running") return;

  const t = audio.currentTime;
  const o = audio.createOscillator();
  const g = audio.createGain();

  o.type = "sawtooth";
  o.frequency.value = freq;

  g.gain.setValueAtTime(Math.max(0.001, vol), t);
  g.gain.exponentialRampToValueAtTime(
    0.001,
    t + dur
  );

  o.connect(g);
  g.connect(audio.destination);

  o.start(t);
  o.stop(t + dur);
}

function kick() {
  if (!audio || audio.state !== "running") return;

  const t = audio.currentTime;
  const o = audio.createOscillator();
  const g = audio.createGain();

  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(
    45,
    t + 0.12
  );

  g.gain.setValueAtTime(0.35, t);
  g.gain.exponentialRampToValueAtTime(
    0.001,
    t + 0.2
  );

  o.connect(g);
  g.connect(audio.destination);

  o.start(t);
  o.stop(t + 0.2);
}

function beatSound(i) {
  if (i % 2 === 0) {
    kick();
  } else {
    tone(180, 0.07, 0.07);
  }

  tone(
    CHORDS[songIndex][Math.floor(i / 4) % 4][0] / 2,
    0.15,
    0.035
  );
}

/* ==========================================
   ETAT DU JEU
   ========================================== */

let state = "menu";
let notes = [];

let score = 0;
let combo = 0;
let maxCombo = 0;

let perfects = 0;
let goods = 0;
let misses = 0;

let songTime = 0;
let duration = 0;
let beatLength = 0.5;
let nextBeat = 0;
let lastFrame = 0;

let feedback = "";
let feedbackTime = 0;
let particles = [];

const flashes = [0, 0, 0, 0];
let christmasNew = false;

/* ==========================================
   GENERATION DES NOTES
   ========================================== */

function rng(seed) {
  return () => {
    seed |= 0;
    seed = seed + 0x6D2B79F5 | 0;

    let t = Math.imul(
      seed ^ seed >>> 15,
      1 | seed
    );

    t = t + Math.imul(
      t ^ t >>> 7,
      61 | t
    ) ^ t;

    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function chart() {
  beatLength = 60 / SONGS[songIndex].bpm;

  const offset = musicBuffer ? SONGS[songIndex].offset : 0;
  const len = SONGS[songIndex].length;

  const songLen = musicBuffer
    ? (len > 0
        ? Math.min(len, musicBuffer.duration)
        : musicBuffer.duration)
    : 0;

  const bars = musicBuffer
    ? Math.max(
        4,
        Math.floor((songLen - offset) / (4 * beatLength)) - 3
      )
    : 30;

  const random = rng(2026 + songIndex * 137);
  const out = [];

  const patterns = [
    [0, 1, 2, 3],
    [0, 0.5, 1, 2, 2.5, 3],
    [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]
  ];

  for (let bar = 0; bar < bars; bar++) {
    for (const b of patterns[songIndex]) {
      if (random() < 0.12) continue;

      const lane = Math.floor(random() * 4);

      const time =
        offset +
        (2 + bar) * 4 * beatLength +
        b * beatLength;

      const chord = CHORDS[songIndex][bar % 4];

      out.push({
        time,
        lane,
        freq: chord[lane],
        hit: false,
        missed: false
      });

      if (
        songIndex === 2 &&
        b === 0 &&
        random() > 0.5
      ) {
        const l = (lane + 2) % 4;

        out.push({
          time,
          lane: l,
          freq: chord[l],
          hit: false,
          missed: false
        });
      }
    }
  }

  out.sort((a, b) => a.time - b.time);

  duration = musicBuffer
    ? songLen
    : 34 * 4 * beatLength;

  return out;
}


/* ==========================================
   GEOMETRIE
   ========================================== */

const widthAt = y =>
  140 + clamp((y - TOP) / (BOTTOM - TOP), 0, 1) * 250;

const edge = (i, y) =>
  W / 2 - widthAt(y) / 2 + widthAt(y) * i / 4;

const laneX = (i, y) => edge(i + 0.5, y);

/* ==========================================
   PARTICULES
   ========================================== */

function burst(lane, color) {
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 70 + Math.random() * 180;

    particles.push({
      x: laneX(lane, HIT),
      y: HIT,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.45,
      color,
      size: 2 + Math.random() * 4
    });
  }
}

function updateParticles(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 180 * dt;
    p.life -= dt;
  }

  particles = particles.filter(p => p.life > 0);
}

function drawParticles() {
  ctx.save();

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / 0.45);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* ==========================================
   OUTILS DE DESSIN
   ========================================== */

function poly(points, s) {
  ctx.beginPath();

  points.forEach(([x, y], i) => {
    if (i) {
      ctx.lineTo(x * s, y * s);
    } else {
      ctx.moveTo(x * s, y * s);
    }
  });

  ctx.closePath();
}

function regular(n, r, rotation = 0) {
  ctx.beginPath();

  for (let i = 0; i < n; i++) {
    const a = rotation + i * 2 * Math.PI / n;

    if (i) {
      ctx.lineTo(
        Math.cos(a) * r,
        Math.sin(a) * r
      );
    } else {
      ctx.moveTo(
        Math.cos(a) * r,
        Math.sin(a) * r
      );
    }
  }

  ctx.closePath();
}

function neonFill(color, fill = "#08131e", glow = 16) {
  ctx.fillStyle = fill;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/* ==========================================
   NOTES PREMIUM - 6 SKINS
   ========================================== */

function drawNoteShape(x, y, size, color, skin) {
  const t = performance.now() / 1000;
  const s = size * 0.95;

  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = "round";

  /* CLASSIQUE ROCK : MEDIATOR NEON */

  if (skin.id === "classic") {
    ctx.beginPath();

    ctx.moveTo(0, s * 1.15);

    ctx.bezierCurveTo(
      -s * 0.42, s * 0.88,
      -s * 1.1, -s * 0.45,
      -s * 0.8, -s * 0.8
    );

    ctx.bezierCurveTo(
      -s * 0.4, -s * 1.15,
      s * 0.4, -s * 1.15,
      s * 0.8, -s * 0.8
    );

    ctx.bezierCurveTo(
      s * 1.1, -s * 0.45,
      s * 0.42, s * 0.88,
      0, s * 1.15
    );

    ctx.closePath();

    ctx.save();
    ctx.translate(0, 4);
    ctx.fillStyle = "#02050b";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.restore();

    neonFill(color, "#101b2c", 20);

    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(-s * 0.42, -s * 0.64);
    ctx.quadraticCurveTo(
      0, -s * 0.95,
      s * 0.42, -s * 0.64
    );
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 9;

    ctx.beginPath();
    ctx.arc(0, -s * 0.08, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  /* CYBER GENJI : HEXAGONE HOLOGRAPHIQUE */

  else if (skin.id === "neon") {
    ctx.rotate(Math.sin(t * 2) * 0.07);

    regular(6, s * 1.15, Math.PI / 6);
    neonFill(color, "#071e18", 18);

    regular(6, s * 0.68, Math.PI / 6);
    ctx.strokeStyle = "#c8ffe4";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;

    ctx.beginPath();
    ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  /* SHURIKEN MASTER : LAMES ROTATIVES */

  else if (skin.id === "shuriken") {
    ctx.rotate(t * 3);

    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 2);

      poly([
        [-0.18, -0.05],
        [-0.34, -0.75],
        [0, -1.35],
        [0.43, -0.32],
        [0.13, 0.12]
      ], s);

      neonFill(color, "#102936", 13);
      ctx.restore();
    }

    ctx.fillStyle = "#07131c";

    ctx.beginPath();
    ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#e2fbff";
    ctx.stroke();
  }

  /* DRAGON BLADE : CRISTAL DE JADE */

  else if (skin.id === "dragon") {
    poly([
      [-0.42, -1.85],
      [0.32, -1.6],
      [0.4, 0.5],
      [-0.4, 0.5]
    ], s);

    ctx.globalAlpha = 0.2;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = 1;

    poly([
      [0, -1.35],
      [0.65, -0.25],
      [0.4, 0.95],
      [0, 1.2],
      [-0.4, 0.95],
      [-0.65, -0.25]
    ], s);

    neonFill(color, "#073b30", 18);

    ctx.beginPath();
    ctx.moveTo(0, -s * 1.12);
    ctx.lineTo(0, s * 0.9);

    ctx.strokeStyle = "#d0fff0";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /* LEGENDE DOREE : SOLAR CORE */

  else if (skin.id === "gold") {
    const spin = t * 0.85;
    const pulse = 1 + Math.sin(t * 4) * 0.04;

    ctx.scale(pulse, pulse);

    const halo = ctx.createRadialGradient(
      0, 0, s * 0.2,
      0, 0, s * 1.65
    );

    halo.addColorStop(0, "rgba(255,220,80,0.35)");
    halo.addColorStop(1, "rgba(255,170,0,0)");

    ctx.fillStyle = halo;

    ctx.beginPath();
    ctx.arc(0, 0, s * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Six fragments en orbite
    for (let i = 0; i < 6; i++) {
      ctx.save();

      ctx.rotate(spin + i * Math.PI / 3);
      ctx.translate(0, -s * 1.08);

      poly([
        [0, -0.33],
        [0.22, 0],
        [0, 0.33],
        [-0.22, 0]
      ], s);

      ctx.fillStyle =
        i % 2 ? "#ffb900" : "#fff0a0";

      ctx.shadowColor = "#ffcf36";
      ctx.shadowBlur = 10;
      ctx.fill();

      ctx.restore();
    }

    // Réacteur hexagonal
    ctx.save();
    ctx.rotate(-spin * 0.5);

    regular(6, s * 0.87, Math.PI / 6);
    neonFill("#ffda4b", "#211603", 18);

    ctx.restore();

    // Noyau énergétique
    const core = ctx.createRadialGradient(
      -s * 0.15, -s * 0.2, 1,
      0, 0, s * 0.62
    );

    core.addColorStop(0, "#ffffff");
    core.addColorStop(0.25, "#fff1a0");
    core.addColorStop(0.7, "#ffce25");
    core.addColorStop(1, "#a96b00");

    ctx.fillStyle = core;
    ctx.shadowColor = "#ffd700";
    ctx.shadowBlur = 19;

    ctx.beginPath();
    ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    poly([
      [0, -0.32],
      [0.26, 0],
      [0, 0.32],
      [-0.26, 0]
    ], s);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  /* CHRISTMAS HERO : FLOCONS */

  else if (skin.id === "christmas") {
    ctx.rotate(t * 0.3);

    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 17;
    ctx.lineWidth = 2.5;

    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 3);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -s * 1.2);

      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(-s * 0.3, -s * 0.95);

      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(s * 0.3, -s * 0.95);

      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* ==========================================
   DECOR
   ========================================== */

function drawBackground() {
  const skin = skinNow();

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, skin.bg[0]);
  g.addColorStop(1, skin.bg[1]);

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();

  for (let i = 0; i < 35; i++) {
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = skin.accent;

    ctx.beginPath();
    ctx.arc(
      (i * 137.7) % W,
      (i * 79.3) % H,
      1.4,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  if (skin.id === "christmas") {
    const t = performance.now() / 1000;
    ctx.fillStyle = "#ffffff";

    for (let i = 0; i < 45; i++) {
      ctx.globalAlpha = 0.35;

      ctx.beginPath();
      ctx.arc(
        (i * 97.3 + Math.sin(t + i) * 12 + W) % W,
        (i * 53.7 + t * (12 + i % 6)) % H,
        1 + i % 3,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  ctx.restore();
}

/* ==========================================
   PADS FUTURISTES
   ========================================== */

function padPath(w, h, c) {
  ctx.beginPath();

  ctx.moveTo(-w / 2 + c, -h / 2);
  ctx.lineTo(w / 2 - c, -h / 2);
  ctx.lineTo(w / 2, -h / 2 + c);
  ctx.lineTo(w / 2, h / 2 - c);
  ctx.lineTo(w / 2 - c, h / 2);
  ctx.lineTo(-w / 2 + c, h / 2);
  ctx.lineTo(-w / 2, h / 2 - c);
  ctx.lineTo(-w / 2, -h / 2 + c);

  ctx.closePath();
}

function drawTrack() {
  const skin = skinNow();
  const t = performance.now() / 1000;

  ctx.save();

  // Surface de la piste
  ctx.beginPath();
  ctx.moveTo(edge(0, TOP), TOP);
  ctx.lineTo(edge(4, TOP), TOP);
  ctx.lineTo(edge(4, BOTTOM), BOTTOM);
  ctx.lineTo(edge(0, BOTTOM), BOTTOM);
  ctx.closePath();

  const g = ctx.createLinearGradient(
    0, TOP, 0, BOTTOM
  );

  g.addColorStop(0, "#050a14");
  g.addColorStop(0.65, "#09111f");
  g.addColorStop(1, "#02050b");

  ctx.fillStyle = g;
  ctx.fill();

  // Colonnes et faisceaux lumineux
  for (let lane = 0; lane < 4; lane++) {
    const active = flashes[lane] > 0;
    const color = skin.colors[lane];

    ctx.beginPath();

    ctx.moveTo(edge(lane, TOP), TOP);
    ctx.lineTo(edge(lane + 1, TOP), TOP);
    ctx.lineTo(edge(lane + 1, BOTTOM), BOTTOM);
    ctx.lineTo(edge(lane, BOTTOM), BOTTOM);

    ctx.closePath();

    ctx.fillStyle = color;
    ctx.globalAlpha = active ? 0.19 : 0.04;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (active) {
      const x = laneX(lane, HIT);

      const beam = ctx.createLinearGradient(
        0, HIT - 160,
        0, HIT
      );

      beam.addColorStop(0, "rgba(0,0,0,0)");
      beam.addColorStop(1, color);

      ctx.globalAlpha = 0.3;
      ctx.fillStyle = beam;

      ctx.fillRect(x - 8, HIT - 160, 16, 160);
      ctx.globalAlpha = 1;
    }
  }

  // Séparations
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();

    ctx.moveTo(edge(i, TOP), TOP);
    ctx.lineTo(edge(i, BOTTOM), BOTTOM);

    ctx.strokeStyle = skin.accent;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  // Repères de rythme
  for (let i = 0; i < 7; i++) {
    const y = TOP + i * 78;

    ctx.beginPath();
    ctx.moveTo(edge(0, y), y);
    ctx.lineTo(edge(4, y), y);

    ctx.strokeStyle = skin.accent;
    ctx.globalAlpha = 0.07;
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  // Ligne de frappe
  ctx.beginPath();
  ctx.moveTo(edge(0, HIT), HIT);
  ctx.lineTo(edge(4, HIT), HIT);

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.shadowColor = skin.accent;
  ctx.shadowBlur = 17;
  ctx.stroke();

  ctx.restore();

  // Quatre frettes futuristes
  for (let lane = 0; lane < 4; lane++) {
    const x = laneX(lane, HIT + 35);
    const y = HIT + 35;
    const color = skin.colors[lane];
    const active = flashes[lane] > 0;

    ctx.save();
    ctx.translate(x, y);

    // Châssis
    padPath(65, 46, 9);
    ctx.fillStyle = "#050b16";
    ctx.fill();

    // Contour néon
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 3.5 : 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = active ? 28 : 8;
    ctx.stroke();

    ctx.shadowBlur = 0;

    // Surface intérieure
    padPath(55, 36, 6);
    ctx.fillStyle = active ? color : "#0c1929";
    ctx.fill();

    // Détails technologiques
    ctx.strokeStyle = active ? "#ffffff" : color;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1;

    ctx.beginPath();

    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.moveTo(sx * 13, sy * 12);
        ctx.lineTo(sx * 22, sy * 12);
      }
    }

    ctx.stroke();
    ctx.globalAlpha = 1;

    // Lettre
    ctx.fillStyle = active ? "#06101a" : "#ffffff";
    ctx.font = "bold 21px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(LABELS[lane], 0, -2);

    // Barre lumineuse
    ctx.fillStyle = active ? "#ffffff" : color;
    ctx.shadowColor = color;
    ctx.shadowBlur = active ? 18 : 5;

    ctx.fillRect(-18, 15, 36, 3);

    // Impulsion
    if (active) {
      ctx.save();

      const pulse = 1 + Math.sin(t * 30) * 0.06;
      ctx.scale(pulse, pulse);

      padPath(75, 56, 11);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.6;
      ctx.shadowBlur = 22;
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();
  }
}

/* ==========================================
   NOTES ET SCORE
   ========================================== */

function drawNotes() {
  const skin = skinNow();
  const approach = SONGS[songIndex].approach;

  for (const n of notes) {
    if (n.hit || n.missed) continue;

    const remaining = n.time - songTime;

    if (remaining > approach || remaining < -0.15) {
      continue;
    }

    const p = 1 - remaining / approach;
    const y = TOP + p * (HIT - TOP);
    const x = laneX(n.lane, y);
    const size = 10 + Math.max(0, p) * 17;

    drawNoteShape(
      x,
      y,
      size,
      skin.colors[n.lane],
      skin
    );
  }
}

function drawHUD() {
  const skin = skinNow();

  ctx.save();

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 27px Arial";
  ctx.shadowColor = skin.accent;
  ctx.shadowBlur = 8;

  ctx.fillText(fmt(score), 18, 40);

  ctx.shadowBlur = 0;
  ctx.font = "14px Arial";
  ctx.fillStyle = "#d7d7ec";

  ctx.fillText(SONGS[songIndex].name, 18, 65);

  ctx.textAlign = "right";

  if (combo > 1) {
    ctx.font = "bold 23px Arial";
    ctx.fillStyle = skin.accent;
    ctx.fillText(combo + " COMBO", W - 18, 40);
  }

  if (feedbackTime > 0) {
    ctx.textAlign = "center";
    ctx.font = "bold 32px Arial";

    ctx.fillStyle =
      feedback === "PERFECT!" ? "#ffd700" :
      feedback === "GOOD!" ? "#39e75f" :
      feedback === "MISS" ? "#ff4d6d" :
      "#ffffff";

    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 18;

    ctx.fillText(feedback, W / 2, 290);
  }

  ctx.restore();
}

/* ==========================================
   ISIS - COURSE ET DANSE
   ========================================== */

const isisImages = {};

if (typeof window.isisSVG === "function") {
  for (const name of ["run1", "run2"]) {
    const im = new Image();

    im.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(window.isisSVG(name));

    isisImages[name] = im;
  }
}

const cat = {
  y: -40,
  side: "left",
  timer: 0,
  mode: "run",
  modeTimer: 5,
  speed: 95
};

function drawIsis(dt) {
  if (!store.get("isis", 0)) return;

  const size = 30;

  cat.timer += dt;
  cat.modeTimer -= dt;

  // Alterne entre course et danse
  if (cat.modeTimer <= 0) {
    cat.mode = cat.mode === "run" ? "dance" : "run";

    cat.modeTimer = cat.mode === "dance"
      ? 2 + Math.random() * 2
      : 5 + Math.random() * 6;
  }

  // Course verticale uniquement
  if (cat.mode === "run") {
    if (cat.side === "left") {
      cat.y += cat.speed * dt;

      if (cat.y > H + size) {
        cat.side = "right";
        cat.y = H + size;
      }
    } else {
      cat.y -= cat.speed * dt;

      if (cat.y < -size) {
        cat.side = "left";
        cat.y = -size;
      }
    }
  }

  const x = cat.side === "left" ? 16 : W - 16;
  const dance = cat.mode === "dance";

  const bounce = dance
    ? -Math.abs(Math.sin(cat.timer * 9)) * 10
    : Math.sin(cat.timer * 16) * 1.5;

  const rotation = dance
    ? Math.sin(cat.timer * 8) * 0.28
    : cat.side === "left"
      ? Math.PI / 2
      : -Math.PI / 2;

  ctx.save();

  ctx.translate(x, cat.y + bounce);
  ctx.rotate(rotation);

  if (dance) {
    ctx.scale(
      1 + Math.sin(cat.timer * 9) * 0.08,
      1 - Math.sin(cat.timer * 9) * 0.08
    );
  }

  const frame =
    Math.floor(cat.timer * (dance ? 10 : 8)) % 2
      ? "run1"
      : "run2";

  const im = isisImages[frame];

  if (im && im.complete && im.naturalWidth > 0) {
    ctx.drawImage(
      im,
      -size / 2,
      -size / 2,
      size,
      size
    );
  } else {
    ctx.font = "27px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🐈", 0, 0);
  }

  // Notes musicales pendant la danse
  if (dance) {
    ctx.save();
    ctx.rotate(-rotation);

    ctx.font = "16px Arial";
    ctx.textAlign = "center";

    const f = Math.sin(cat.timer * 4) * 5;

    ctx.fillStyle = "#ffd700";
    ctx.fillText("♪", -18, -30 + f);

    ctx.fillStyle = "#00eaff";
    ctx.fillText("♫", 18, -38 - f);

    ctx.restore();
  }

  ctx.restore();
}

/* ==========================================
   MENUS
   ========================================== */

function showScreen(name) {
  document.querySelectorAll(".screen").forEach(e => {
    e.classList.add("hidden");
  });

  const overlay = $("#overlay");

  if (!name) {
    overlay.classList.add("hidden");
    return;
  }

  overlay.classList.remove("hidden");

  const screen = $("#screen-" + name);

  if (screen) {
    screen.classList.remove("hidden");
  }
}

function header() {
  $("#totalXp").textContent =
    "⭐ " + fmt(total) + " pts";
}

function updateMenu() {
  header();

  const next = SKINS.slice(0, 5).find(
    s => total < s.threshold
  );

  if (!next) {
    $("#menuBar").style.width = "100%";
    $("#menuNext").textContent =
      "🏆 Tous les skins permanents sont débloqués !";
  } else {
    const prev = SKINS.slice(0, 5)
      .filter(s => s.threshold <= total)
      .pop();

    const start = prev?.threshold || 0;

    $("#menuBar").style.width =
      Math.min(
        100,
        100 * (total - start) /
        Math.max(1, next.threshold - start)
      ) + "%";

    $("#menuNext").textContent =
      "Prochain skin : " + next.name +
      " (" + fmt(next.threshold) + " pts)";
  }

  if (xmasOpen() && !xmasOwned()) {
    $("#menuNext").textContent +=
      " 🎄 Défi Noël : " +
      fmt(XMAS.requiredScore || 10000) +
      " points en une partie !";
  }
}

function showMenu() {
  state = "menu";
  $("#pauseBtn").classList.add("hidden");

  updateMenu();
  showScreen("menu");
}

function showSongs() {
  state = "menu";

  const list = $("#songList");
  list.innerHTML = "";

  SONGS.forEach((s, i) => {
    const b = document.createElement("button");

    b.type = "button";
    b.className = "btn";

    b.textContent =
      "🎵 " + s.name +
      " | " + s.level +
      " | " + s.bpm + " BPM";

    b.addEventListener("click", () => {
      songIndex = i;
      store.set("song", i);
      startGame();
    });

    list.appendChild(b);
  });

  showScreen("songs");
}

function showSkins() {
  state = "menu";

  const grid = $("#skinGrid");
  grid.innerHTML = "";

  SKINS.forEach(s => {
    const owned = unlocked(s);
    const b = document.createElement("button");

    b.type = "button";
    b.className = "btn";
    b.style.borderColor = s.accent;

    let label;

    if (s.id === "christmas") {
      label = owned
        ? "🎄 Christmas Hero ✓ Débloqué"
        : xmasOpen()
          ? "🎄 Christmas Hero 🔒 " +
            fmt(XMAS.requiredScore || 10000) +
            " pts en UNE partie avant le 31/12"
          : "🎄 Christmas Hero 🔒 Événement terminé";
    } else {
      label = owned
        ? "🎨 " + s.name + " ✓ Débloqué"
        : "🔒 " + s.name +
          " | " + fmt(s.threshold) + " pts";
    }

    if (owned && selectedSkin === s.id) {
      label += " ⭐ Équipé";
    }

    b.textContent = label;
    b.disabled = !owned;

    b.addEventListener("click", () => {
      selectedSkin = s.id;
      store.set("skin", s.id);
      showSkins();
    });

    grid.appendChild(b);
  });

  showScreen("skins");
}

/* ==========================================
   DEMARRAGE ET PAUSE
   ========================================== */

async function startGame() {
  if (!initAudio()) {
    alert("Web Audio indisponible");
    return;
  }

  const ac = audio;
  const token = ++loadToken;

  state = "loading";
  $("#pauseBtn").classList.add("hidden");
  showScreen(null);

  musicBuffer = await loadMusic(songIndex, ac);

  // Annule si le joueur a quitté pendant le chargement
  if (token !== loadToken || audio !== ac) return;

  notes = chart();

  score = 0;
  combo = 0;
  maxCombo = 0;
  perfects = 0;
  goods = 0;
  misses = 0;

  songTime = 0;
  nextBeat = 0;
  feedbackTime = 0;
  feedback = "";

  particles = [];
  flashes.fill(0);
  christmasNew = false;

  startTime = audio.currentTime + 0.6;
  lastFrame = performance.now();

  if (musicBuffer) {
    musicGain = audio.createGain();
    musicGain.gain.value = 0.9;
    musicGain.connect(audio.destination);

    musicSource = audio.createBufferSource();
    musicSource.buffer = musicBuffer;
    musicSource.connect(musicGain);
    musicSource.start(startTime);

    // Coupe la musique avec un fondu si la partie est plus courte
    if (duration < musicBuffer.duration) {
      const end = startTime + duration;

      musicGain.gain.setValueAtTime(0.9, end - 1.5);
      musicGain.gain.linearRampToValueAtTime(0, end);
      musicSource.stop(end + 0.05);
    }
  }

  state = "playing";

  $("#pauseBtn").classList.remove("hidden");
  showScreen(null);
}

function pauseGame() {
  if (state !== "playing") return;

  state = "paused";
  audio?.suspend().catch(() => {});

  showScreen("pause");
}

function resumeGame() {
  if (state !== "paused") return;

  audio?.resume().catch(() => {});

  state = "playing";
  lastFrame = performance.now();

  showScreen(null);
}

function quitGame() {
  stopAudio();
  showMenu();
}

/* ==========================================
   FRAPPER UNE NOTE
   ========================================== */

function hitLane(lane) {
  if (state !== "playing" || lane < 0 || lane > 3) {
    return;
  }

  flashes[lane] = 0.16;

  let closest = null;
  let dist = Infinity;

  for (const n of notes) {
    if (n.hit || n.missed || n.lane !== lane) {
      continue;
    }

    const d = Math.abs(n.time - songTime);

    if (d < dist) {
      closest = n;
      dist = d;
    }
  }

  if (!closest || dist > GOOD) {
    combo = 0;
    feedback = "MISS";
    feedbackTime = 0.4;
    return;
  }

  closest.hit = true;

  const mult = Math.min(
    4,
    1 + Math.floor(combo / 10)
  );

  if (dist <= PERFECT) {
    perfects++;
    score += 100 * mult;
    feedback = "PERFECT!";
  } else {
    goods++;
    score += 60 * mult;
    feedback = "GOOD!";
  }

  combo++;
  maxCombo = Math.max(maxCombo, combo);
  feedbackTime = 0.45;

  burst(lane, skinNow().colors[lane]);
  tone(closest.freq, 0.2, musicBuffer ? 0.03 : 0.12);

  // Déblocage de Noël
  if (
    xmasOpen() &&
    !xmasOwned() &&
    score >= Number(XMAS.requiredScore || 10000)
  ) {
    store.set("christmasSkin", true);
    christmasNew = true;

    feedback = "🎄 NOËL !";
    feedbackTime = 1.5;
  }
}

/* ==========================================
   CONTROLES
   ========================================== */

document.addEventListener("keydown", e => {
  const key = e.key.toLowerCase();

  if (key === "escape") {
    if (state === "playing") {
      pauseGame();
    } else if (state === "paused") {
      resumeGame();
    }
    return;
  }

  if (!(key in KEYS)) return;

  e.preventDefault();

  if (!e.repeat) {
    hitLane(KEYS[key]);
  }
});

canvas.addEventListener("pointerdown", e => {
  if (state !== "playing") return;

  e.preventDefault();

  const r = canvas.getBoundingClientRect();

  const x = (e.clientX - r.left) / r.width * W;
  const y = (e.clientY - r.top) / r.height * H;

  const l = Math.floor(
    (x - edge(0, y)) / widthAt(y) * 4
  );

  hitLane(Math.floor(clamp(l, 0, 3)));
});

/* ==========================================
   RESULTATS
   ========================================== */

function finishGame() {
  if (state !== "playing") return;

  state = "result";
  stopAudio();

  const n = perfects + goods + misses;

  const acc = n
    ? (perfects + goods * 0.6) / n * 100
    : 0;

  const grade =
    acc >= 95 ? "S" :
    acc >= 85 ? "A" :
    acc >= 70 ? "B" :
    acc >= 50 ? "C" : "D";

  const old = total;
  total += score;

  store.set("total", total);

  if (score > (Number(store.get("best", 0)) || 0)) {
    store.set("best", score);
  }

  $("#resSong").textContent = SONGS[songIndex].name;
  $("#resGrade").textContent = grade;
  $("#resScore").textContent = fmt(score);
  $("#resAcc").textContent = acc.toFixed(1) + "%";
  $("#resCombo").textContent = maxCombo;

  $("#resDetail").textContent =
    perfects + " / " + goods + " / " + misses;

  const messages = SKINS.slice(0, 5)
    .filter(s =>
      old < s.threshold &&
      total >= s.threshold
    )
    .map(s => "🎉 " + s.name + " débloqué !");

  if (christmasNew) {
    messages.push("🎄 Christmas Hero débloqué !");
  }

  const box = $("#resUnlock");

  box.classList.toggle(
    "hidden",
    messages.length === 0
  );

  box.textContent = messages.join(" ");

  if (total >= Number(CFG.secretPoints || 300000)) {
    store.set("secret", true);
  }

  const secret = $("#resSecret");
  const hasSecret = store.get("secret", false);

  secret.classList.toggle("hidden", !hasSecret);

  secret.textContent = hasSecret
    ? "🐈 SECRET DÉBLOQUÉ ! " +
      (CFG.secretText || "Un mystère t'attend...")
    : "";

  $("#resNext").textContent =
    "Total cumulé : " + fmt(total) + " points";

  $("#pauseBtn").classList.add("hidden");

  header();
  showScreen("result");
}

/* ==========================================
   BOUCLE DU JEU
   ========================================== */

function update(dt) {
  if (
    state !== "playing" ||
    !audio ||
    audio.state !== "running"
  ) {
    return;
  }

  songTime = Math.max(
    0,
    audio.currentTime - startTime
  );

  while (
    nextBeat * beatLength <= songTime &&
    nextBeat * beatLength < duration
  ) {
    if (!musicBuffer) beatSound(nextBeat);
    nextBeat++;
  }

  for (const n of notes) {
    if (
      !n.hit &&
      !n.missed &&
      songTime > n.time + GOOD
    ) {
      n.missed = true;
      misses++;
      combo = 0;
    }
  }

  for (let i = 0; i < 4; i++) {
    flashes[i] = Math.max(0, flashes[i] - dt);
  }

  feedbackTime = Math.max(
    0,
    feedbackTime - dt
  );

  updateParticles(dt);

  if (songTime >= duration) {
    finishGame();
  }
}

function render(dt) {
  ctx.clearRect(0, 0, W, H);
  drawBackground();

  if (state === "playing" || state === "paused") {
    drawTrack();
    drawNotes();
    drawParticles();
    drawHUD();

    drawIsis(state === "playing" ? dt : 0);
  }

  if (state === "loading") {
    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Chargement…", W / 2, H / 2);
    ctx.restore();
  }
}

function loop(t) {
  if (!lastFrame) {
    lastFrame = t;
  }

  const dt = Math.min(
    0.05,
    Math.max(0, (t - lastFrame) / 1000)
  );

  lastFrame = t;

  update(dt);
  render(dt);

  requestAnimationFrame(loop);
}

/* ==========================================
   BOUTONS HTML
   ========================================== */

const bind = (id, fn) =>
  $(id).addEventListener("click", fn);

bind("#btnPlay", showSongs);
bind("#btnSkins", showSkins);

bind("#btnSongsBack", showMenu);
bind("#btnSkinsBack", showMenu);

bind("#pauseBtn", pauseGame);
bind("#btnResume", resumeGame);
bind("#btnQuit", quitGame);

bind("#btnAgain", startGame);

bind("#btnSongs2", showSongs);
bind("#btnSkins2", showSkins);
bind("#btnMenu", showMenu);

/* ==========================================
   INITIALISATION
   ========================================== */

showMenu();
requestAnimationFrame(loop);

})();
