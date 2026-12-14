(() => {
"use strict";

/* =====================================================
   HERO GAME - PREMIUM ARCADE EDITION
   ===================================================== */

const CFG = window.CONFIG || {};
const $ = s => document.querySelector(s);

const W = 400;
const H = 720;
const TOP_Y = 105;
const HIT_Y = 590;
const BOTTOM_Y = 710;

const PERFECT_WINDOW = 0.07;
const GOOD_WINDOW = 0.15;

const KEYS = {
  d: 0,
  f: 1,
  j: 2,
  k: 3
};

const KEY_LABELS = ["D", "F", "J", "K"];

const clamp = (value, min, max) => {
  const n = Number(value);
  return Number.isFinite(n)
    ? Math.max(min, Math.min(max, n))
    : min;
};

const formatPoints = n =>
  Math.round(n).toLocaleString("fr-FR");

/* =====================================================
   STORAGE
   ===================================================== */

const storage = {
  get(key, fallback) {
    try {
      const value = localStorage.getItem("heroGame:" + key);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(
        "heroGame:" + key,
        JSON.stringify(value)
      );
    } catch {}
  },

  remove(key) {
    try {
      localStorage.removeItem("heroGame:" + key);
    } catch {}
  }
};

/* =====================================================
   SKINS
   ===================================================== */

const SKINS = [
  {
    id: "classic",
    name: "Classique Rock",
    shape: "pick",
    bg1: "#190b30",
    bg2: "#04040d",
    colors: ["#39e75f", "#ff4d6d", "#ffd447", "#3b91ff"],
    accent: "#b78cff"
  },
  {
    id: "neon",
    name: "Cyber Genji",
    shape: "hex",
    bg1: "#092e1b",
    bg2: "#010b08",
    colors: ["#b6ff00", "#00ffa3", "#00eaff", "#8aff45"],
    accent: "#9dff00"
  },
  {
    id: "shuriken",
    name: "Shuriken Master",
    shape: "shuriken",
    bg1: "#082b3d",
    bg2: "#020711",
    colors: ["#00eaff", "#00ffc8", "#a5f7ff", "#65ff9c"],
    accent: "#00eaff"
  },
  {
    id: "dragon",
    name: "Dragon Blade",
    shape: "blade",
    bg1: "#053a2b",
    bg2: "#010d0c",
    colors: ["#00ff99", "#37ff54", "#00eaff", "#c2ff00"],
    accent: "#00ffae"
  },
  {
    id: "gold",
    name: "Légende Dorée",
    shape: "gold",
    bg1: "#4b2d05",
    bg2: "#110900",
    colors: ["#ffd700", "#ffae00", "#fff0a3", "#ff7b00"],
    accent: "#ffd700"
  },
  {
    id: "christmas",
    name: "Christmas Hero",
    shape: "snowflake",
    bg1: "#123b4b",
    bg2: "#061321",
    colors: ["#ff4242", "#ffffff", "#43e888", "#83ddff"],
    accent: "#ffffff"
  }
];

const THRESHOLDS =
  CFG.skinThresholds || [0, 15000, 45000, 100000, 200000];

SKINS.forEach((skin, i) => {
  skin.threshold = i < 5
    ? Number(THRESHOLDS[i] ?? i * 50000)
    : null;
});

const CHRISTMAS = CFG.christmas || {
  enabled: true,
  requiredScore: 10000,
  deadline: "2026-12-31T23:59:59"
};

const christmasDeadline = new Date(
  CHRISTMAS.deadline || "2026-12-31T23:59:59"
).getTime();

function christmasAvailable() {
  return CHRISTMAS.enabled !== false &&
    Number.isFinite(christmasDeadline) &&
    Date.now() <= christmasDeadline;
}

function christmasUnlocked() {
  return storage.get("christmasSkin", false) === true;
}

let totalPoints = Number(storage.get("total", 0)) || 0;
let selectedSkin = storage.get("skin", "classic");

function skinUnlocked(skin) {
  if (skin.id === "christmas") {
    return christmasUnlocked();
  }
  return totalPoints >= skin.threshold;
}

function currentSkin() {
  const skin = SKINS.find(s => s.id === selectedSkin);
  return skin && skinUnlocked(skin) ? skin : SKINS[0];
}

/* =====================================================
   MORCEAUX
   ===================================================== */

const DEFAULT_SONGS = [
  { name: "Morceau 1", bpm: 100, level: "Facile", approach: 1.7 },
  { name: "Morceau 2", bpm: 120, level: "Normal", approach: 1.6 },
  { name: "Morceau 3", bpm: 140, level: "Difficile", approach: 1.5 }
];

const SONGS = DEFAULT_SONGS.map((song, i) => {
  const custom = CFG.songs?.[i] || {};

  return {
    ...song,
    ...custom,
    bpm: clamp(custom.bpm ?? song.bpm, 70, 180),
    approach: clamp(custom.approach ?? song.approach, 1, 3)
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

let selectedSong = Math.floor(
  clamp(storage.get("song", 0), 0, SONGS.length - 1)
);

/* =====================================================
   OPTIONS DE TEST
   ===================================================== */

const params = new URLSearchParams(location.search);

if (params.get("reset") === "1") {
  [
    "total", "best", "skin", "song",
    "secret", "isis", "christmasSkin"
  ].forEach(key => storage.remove(key));

  totalPoints = 0;
  selectedSkin = "classic";
  selectedSong = 0;
}

if (params.get("unlock") === "all") {
  totalPoints = Math.max(totalPoints, 200000);
  storage.set("total", totalPoints);
}

if (params.get("unlock") === "christmas") {
  storage.set("christmasSkin", true);
}

if (params.get("isis") === "1") {
  storage.set("isis", 1);
}

if (params.get("isis") === "0") {
  storage.set("isis", 0);
}

/* =====================================================
   CANVAS
   ===================================================== */

const canvas = $("#c");
const ctx = canvas.getContext("2d");
const stage = $("#stage");

canvas.width = W * 2;
canvas.height = H * 2;
ctx.scale(2, 2);

function fit() {
  const wrap = $("#wrap");

  const scale = Math.min(
    wrap.clientWidth / W,
    wrap.clientHeight / H
  );

  stage.style.width = Math.floor(W * scale) + "px";
  stage.style.height = Math.floor(H * scale) + "px";
  stage.style.setProperty("--s", scale.toFixed(3));
}

window.addEventListener("resize", fit);
fit();

/* =====================================================
   AUDIO
   ===================================================== */

let audio = null;
let startTime = 0;

function stopAudio() {
  if (audio) {
    const old = audio;
    audio = null;
    old.close().catch(() => {});
  }
}

function initAudio() {
  const AudioClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioClass) return false;

  stopAudio();
  audio = new AudioClass();
  audio.resume().catch(() => {});
  return true;
}

function playTone(frequency, duration = 0.2, volume = 0.12) {
  if (!audio || audio.state !== "running") return;

  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();

  osc.type = "sawtooth";
  osc.frequency.value = frequency;

  gain.gain.setValueAtTime(Math.max(0.001, volume), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(audio.destination);

  osc.start(now);
  osc.stop(now + duration);
}

function playKick() {
  if (!audio || audio.state !== "running") return;

  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();

  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);

  gain.gain.setValueAtTime(0.35, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

  osc.connect(gain);
  gain.connect(audio.destination);

  osc.start(now);
  osc.stop(now + 0.2);
}

function playBeat(beat) {
  if (beat % 2 === 0) {
    playKick();
  } else {
    playTone(180, 0.07, 0.07);
  }

  const chord = CHORDS[selectedSong][
    Math.floor(beat / 4) % 4
  ];

  playTone(chord[0] / 2, 0.15, 0.035);
}

/* =====================================================
   ÉTAT DU JEU
   ===================================================== */

let state = "menu";
let notes = [];

let score = 0;
let combo = 0;
let maxCombo = 0;

let perfects = 0;
let goods = 0;
let misses = 0;

let songTime = 0;
let songDuration = 0;
let beatDuration = 0.5;
let nextBeat = 0;

let lastFrame = 0;
let feedback = "";
let feedbackTimer = 0;
let particles = [];

const laneFlash = [0, 0, 0, 0];

/* =====================================================
   GÉNÉRATION DES NOTES
   ===================================================== */

function randomGenerator(seed) {
  return function() {
    seed |= 0;
    seed = seed + 0x6D2B79F5 | 0;

    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;

    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function generateNotes() {
  const song = SONGS[selectedSong];
  beatDuration = 60 / song.bpm;

  const random = randomGenerator(2026 + selectedSong * 137);
  const generated = [];
  const difficulty = selectedSong + 1;

  const totalBars = 30;
  const introBars = 2;

  for (let bar = 0; bar < totalBars; bar++) {
    let beats;

    if (difficulty === 1) {
      beats = [0, 1, 2, 3];
    } else if (difficulty === 2) {
      beats = [0, 0.5, 1, 2, 2.5, 3];
    } else {
      beats = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
    }

    for (const beat of beats) {
      if (random() < 0.12) continue;

      const lane = Math.floor(random() * 4);
      const time =
        (introBars + bar) * 4 * beatDuration +
        beat * beatDuration;

      const chord = CHORDS[selectedSong][bar % 4];

      generated.push({
        time,
        lane,
        freq: chord[lane],
        hit: false,
        missed: false
      });

      if (
        difficulty === 3 &&
        beat === 0 &&
        random() > 0.5
      ) {
        const secondLane = (lane + 2) % 4;

        generated.push({
          time,
          lane: secondLane,
          freq: chord[secondLane],
          hit: false,
          missed: false
        });
      }
    }
  }

  generated.sort((a, b) => a.time - b.time);

  songDuration =
    (totalBars + introBars + 2) * 4 * beatDuration;

  return generated;
}

/* =====================================================
   GÉOMÉTRIE DE LA PISTE
   ===================================================== */

function trackWidth(y) {
  const progress = clamp(
    (y - TOP_Y) / (BOTTOM_Y - TOP_Y),
    0,
    1
  );

  return 140 + progress * 250;
}

function laneX(lane, y) {
  const width = trackWidth(y);
  const left = W / 2 - width / 2;

  return left + width * (lane + 0.5) / 4;
}

function boundaryX(boundary, y) {
  const width = trackWidth(y);
  const left = W / 2 - width / 2;

  return left + width * boundary / 4;
}

/* =====================================================
   PARTICULES
   ===================================================== */

function createParticles(lane, color) {
  const x = laneX(lane, HIT_Y);

  for (let i = 0; i < 16; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 70 + Math.random() * 180;

    particles.push({
      x,
      y: HIT_Y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45,
      maxLife: 0.45,
      size: 2 + Math.random() * 5,
      color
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
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* =====================================================
   FORMES DES NOTES
   ===================================================== */

function polygon(x, y, radius, sides, rotation = 0) {
  ctx.beginPath();

  for (let i = 0; i < sides; i++) {
    const angle = rotation + i * Math.PI * 2 / sides;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;

    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }

  ctx.closePath();
}

function starPath(x, y, outer, inner, points = 5) {
  ctx.beginPath();

  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + i * Math.PI / points;

    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;

    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }

  ctx.closePath();
}

function pickPath(s) {
  ctx.beginPath();

  ctx.moveTo(0, s * 1.15);

  ctx.bezierCurveTo(
    -s * 0.35, s * 1.02,
    -s * 1.08, -s * 0.18,
    -s * 0.88, -s * 0.68
  );

  ctx.bezierCurveTo(
    -s * 0.65, -s * 1.23,
    s * 0.65, -s * 1.23,
    s * 0.88, -s * 0.68
  );

  ctx.bezierCurveTo(
    s * 1.08, -s * 0.18,
    s * 0.35, s * 1.02,
    0, s * 1.15
  );

  ctx.closePath();
}

/* =====================================================
   DESSIN DES NOTES PREMIUM
   ===================================================== */

function drawNoteShape(x, y, size, color, skin) {

  ctx.save();
  ctx.translate(x, y);

  const t = performance.now() / 1000;
  const s = size * 1.05;

  /* CLASSIQUE : MÉDIATOR 3D */

  if (skin.shape === "pick") {

    function pathPick() {
      ctx.beginPath();

      ctx.moveTo(0, s * 1.08);

      ctx.bezierCurveTo(
        -s * 0.42, s * 0.9,
        -s * 1.12, -s * 0.35,
        -s * 0.78, -s * 0.78
      );

      ctx.bezierCurveTo(
        -s * 0.42, -s * 1.12,
        s * 0.42, -s * 1.12,
        s * 0.78, -s * 0.78
      );

      ctx.bezierCurveTo(
        s * 1.12, -s * 0.35,
        s * 0.42, s * 0.9,
        0, s * 1.08
      );

      ctx.closePath();
    }

    // Ombre portée
    ctx.save();
    ctx.translate(0, 5);

    pathPick();

    ctx.fillStyle = "#000000";
    ctx.globalAlpha = 0.7;
    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 14;
    ctx.fill();

    ctx.restore();

    // Épaisseur du médiator
    ctx.save();
    ctx.translate(0, 3);

    pathPick();

    ctx.fillStyle = "#111827";
    ctx.fill();

    ctx.restore();

    // Halo coloré
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;

    pathPick();

    const gradient = ctx.createLinearGradient(
      -s, -s, s, s
    );

    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.15, color);
    gradient.addColorStop(0.55, color);
    gradient.addColorStop(1, "#172033");

    ctx.fillStyle = gradient;
    ctx.fill();

    // Bord chromé
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Reflet brillant
    ctx.beginPath();

    ctx.ellipse(
      -s * 0.25,
      -s * 0.52,
      s * 0.4,
      s * 0.15,
      -0.3,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fill();

    // Petit cercle central
    ctx.beginPath();
    ctx.arc(0, -s * 0.05, s * 0.25, 0, Math.PI * 2);

    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /* CYBER GENJI : HEXAGONE FUTURISTE */

  else if (skin.shape === "hex") {
    ctx.rotate(t * 0.45);

    polygon(0, 0, s * 1.15, 6, Math.PI / 6);

    const gradient = ctx.createRadialGradient(
      -s * 0.3, -s * 0.3, 1,
      0, 0, s * 1.4
    );

    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.3, color);
    gradient.addColorStop(1, "#06351d");

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#d7ffae";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    polygon(0, 0, s * 0.65, 6, Math.PI / 6);
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }

  /* SHURIKEN : 4 LAMES MÉTALLIQUES */

  else if (skin.shape === "shuriken") {
    ctx.rotate(t * 3.5);

    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 2);

      ctx.beginPath();
      ctx.moveTo(-s * 0.35, -s * 0.25);
      ctx.lineTo(0, -s * 1.35);
      ctx.lineTo(s * 0.4, -s * 0.35);
      ctx.lineTo(s * 0.15, 0);
      ctx.closePath();

      const gradient = ctx.createLinearGradient(
        -s, -s, s, s
      );

      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(0.4, color);
      gradient.addColorStop(1, "#183747");

      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#d8faff";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    }

    ctx.fillStyle = "#09212e";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /* DRAGON BLADE : LAME DE JADE */

  else if (skin.shape === "blade") {
    ctx.rotate(Math.sin(t * 2) * 0.08);

    // Traînée d'énergie
    const trail = ctx.createLinearGradient(
      0, -s * 2.5, 0, s
    );

    trail.addColorStop(0, "rgba(0,255,170,0)");
    trail.addColorStop(1, color);

    ctx.beginPath();
    ctx.moveTo(-s * 0.5, -s * 2);
    ctx.lineTo(s * 0.5, -s * 2);
    ctx.lineTo(s * 0.4, s * 0.6);
    ctx.lineTo(-s * 0.4, s * 0.6);
    ctx.closePath();

    ctx.globalAlpha = 0.35;
    ctx.fillStyle = trail;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Lame
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.35);
    ctx.lineTo(s * 0.65, -s * 0.2);
    ctx.lineTo(s * 0.35, s * 0.95);
    ctx.lineTo(0, s * 1.2);
    ctx.lineTo(-s * 0.35, s * 0.95);
    ctx.lineTo(-s * 0.65, -s * 0.2);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(
      -s, 0, s, 0
    );

    gradient.addColorStop(0, "#075b45");
    gradient.addColorStop(0.45, color);
    gradient.addColorStop(0.65, "#ffffff");
    gradient.addColorStop(1, "#08705d");

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#baffeb";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -s * 1.1);
    ctx.lineTo(0, s * 0.85);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.stroke();
  }

/* =====================================
   GOLD - SOLAR CORE
   ===================================== */

else if (skin.shape === "gold") {

  const spin = t * 0.8;
  const pulse = 1 + Math.sin(t * 4) * 0.05;

  ctx.scale(pulse, pulse);

  /* HALO EXTERNE */

  const halo = ctx.createRadialGradient(
    0, 0, s * 0.2,
    0, 0, s * 1.7
  );

  halo.addColorStop(0, "rgba(255,220,80,0.45)");
  halo.addColorStop(0.5, "rgba(255,170,0,0.18)");
  halo.addColorStop(1, "rgba(255,170,0,0)");

  ctx.fillStyle = halo;

  ctx.beginPath();
  ctx.arc(0, 0, s * 1.7, 0, Math.PI * 2);
  ctx.fill();

  /* FRAGMENTS ORBITAUX */

  for (let i = 0; i < 6; i++) {

    const angle =
      spin + i * Math.PI / 3;

    ctx.save();
    ctx.rotate(angle);

    ctx.translate(0, -s * 1.08);

    ctx.beginPath();

    ctx.moveTo(0, -s * 0.32);
    ctx.lineTo(s * 0.2, 0);
    ctx.lineTo(0, s * 0.32);
    ctx.lineTo(-s * 0.2, 0);

    ctx.closePath();

    ctx.fillStyle = i % 2 === 0
      ? "#ffe98a"
      : "#ffb900";

    ctx.shadowColor = "#ffd700";
    ctx.shadowBlur = 12;

    ctx.fill();

    ctx.restore();
  }

  /* ANNEAU CENTRAL */

  ctx.save();
  ctx.rotate(-spin * 0.5);

  polygon(
    0,
    0,
    s * 0.9,
    6,
    Math.PI / 6
  );

  ctx.fillStyle = "#1b1405";
  ctx.shadowColor = "#ffd700";
  ctx.shadowBlur = 20;

  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffdc55";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.restore();

  /* NOYAU ÉNERGÉTIQUE */

  const core = ctx.createRadialGradient(
    -s * 0.15,
    -s * 0.2,
    1,
    0,
    0,
    s * 0.65
  );

  core.addColorStop(0, "#ffffff");
  core.addColorStop(0.2, "#fff4ad");
  core.addColorStop(0.55, "#ffd700");
  core.addColorStop(1, "#b36b00");

  ctx.fillStyle = core;

  ctx.shadowColor = "#ffd700";
  ctx.shadowBlur = 25;

  ctx.beginPath();
  ctx.arc(
    0,
    0,
    s * 0.55,
    0,
    Math.PI * 2
  );

  ctx.fill();

  /* SYMBOLE CENTRAL */

  ctx.shadowBlur = 0;

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;

  ctx.beginPath();

  ctx.moveTo(0, -s * 0.3);
  ctx.lineTo(s * 0.25, 0);
  ctx.lineTo(0, s * 0.3);
  ctx.lineTo(-s * 0.25, 0);

  ctx.closePath();
  ctx.stroke();
}

      ctx.closePath();
    }

    // Ombre
    ctx.save();

    ctx.translate(0, 6);
    starShape(s * 1.15);

    ctx.fillStyle = "#4a2500";
    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 16;
    ctx.fill();

    ctx.restore();

    // Épaisseur métallique
    ctx.save();

    ctx.translate(0, 3);
    starShape(s * 1.15);

    ctx.fillStyle = "#a96300";
    ctx.fill();

    ctx.restore();

    // Surface dorée
    starShape(s * 1.15);

    const gold = ctx.createLinearGradient(
      -s, -s, s, s
    );

    gold.addColorStop(0, "#fffbe0");
    gold.addColorStop(0.2, "#ffe875");
    gold.addColorStop(0.45, "#ffc400");
    gold.addColorStop(0.75, "#d58a00");
    gold.addColorStop(1, "#fff1a0");

    ctx.fillStyle = gold;
    ctx.shadowColor = "#ffd700";
    ctx.shadowBlur = 24;
    ctx.fill();

    // Contour
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#fff7d0";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Centre bombé
    const center = ctx.createRadialGradient(
      -s * 0.12, -s * 0.15, 1,
      0, 0, s * 0.4
    );

    center.addColorStop(0, "#ffffff");
    center.addColorStop(0.3, "#fff3a0");
    center.addColorStop(1, "#c98200");

    ctx.fillStyle = center;

    ctx.beginPath();
    ctx.arc(0, 0, s * 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Éclats lumineux
    for (let i = 0; i < 4; i++) {
      const a = t * 1.5 + i * Math.PI / 2;

      const px = Math.cos(a) * s * 1.5;
      const py = Math.sin(a) * s * 1.5;

      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#ffd700";
      ctx.shadowBlur = 12;

      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  /* NOËL : FLOCON CRISTALLIN */

  else if (skin.shape === "snowflake") {
    ctx.rotate(t * 0.35);

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 22;

    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;

      ctx.save();
      ctx.rotate(a);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -s * 1.25);

      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(-s * 0.3, -s * 0.95);

      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(s * 0.3, -s * 0.95);

      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* =====================================================
   FOND ET DÉCOR
   ===================================================== */

function drawBackground() {
  const skin = currentSkin();

  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, skin.bg1);
  gradient.addColorStop(1, skin.bg2);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  ctx.save();

  for (let i = 0; i < 35; i++) {
    const x = (i * 137.7) % W;
    const y = (i * 79.3) % H;

    ctx.globalAlpha = 0.12;
    ctx.fillStyle = skin.accent;

    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  if (skin.id === "christmas") {
    drawChristmasBackground();
  }
}

function drawChristmasBackground() {
  ctx.save();

  const time = performance.now() / 1000;
  ctx.fillStyle = "rgba(255,255,255,0.65)";

  for (let i = 0; i < 45; i++) {
    const x =
      (i * 97.3 + Math.sin(time + i) * 12 + W) % W;

    const y =
      (i * 53.7 + time * (12 + i % 6)) % H;

    ctx.beginPath();
    ctx.arc(x, y, 1.5 + i % 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* =====================================================
   CYBERSTAGE - FUTURISTIC FRETBOARD
   ===================================================== */

function drawTrack() {

  const skin = currentSkin();
  const time = performance.now() / 1000;

  ctx.save();

  /* =====================================
     SURFACE DE LA PISTE
     ===================================== */

  ctx.beginPath();

  ctx.moveTo(boundaryX(0, TOP_Y), TOP_Y);
  ctx.lineTo(boundaryX(4, TOP_Y), TOP_Y);
  ctx.lineTo(boundaryX(4, BOTTOM_Y), BOTTOM_Y);
  ctx.lineTo(boundaryX(0, BOTTOM_Y), BOTTOM_Y);

  ctx.closePath();

  const trackGradient = ctx.createLinearGradient(
    0, TOP_Y, 0, BOTTOM_Y
  );

  trackGradient.addColorStop(0, "#050a14");
  trackGradient.addColorStop(0.65, "#09111f");
  trackGradient.addColorStop(1, "#02050b");

  ctx.fillStyle = trackGradient;
  ctx.fill();

  /* =====================================
     COLONNES
     ===================================== */

  for (let lane = 0; lane < 4; lane++) {

    const active = laneFlash[lane] > 0;
    const color = skin.colors[lane];

    ctx.beginPath();

    ctx.moveTo(boundaryX(lane, TOP_Y), TOP_Y);
    ctx.lineTo(boundaryX(lane + 1, TOP_Y), TOP_Y);

    ctx.lineTo(
      boundaryX(lane + 1, BOTTOM_Y),
      BOTTOM_Y
    );

    ctx.lineTo(
      boundaryX(lane, BOTTOM_Y),
      BOTTOM_Y
    );

    ctx.closePath();

    ctx.fillStyle = color;
    ctx.globalAlpha = active ? 0.2 : 0.035;
    ctx.fill();

    ctx.globalAlpha = 1;

    // Énergie verticale lorsqu'on appuie
    if (active) {

      const x = laneX(lane, HIT_Y);

      const beam = ctx.createLinearGradient(
        0, HIT_Y - 160,
        0, HIT_Y
      );

      beam.addColorStop(0, "transparent");
      beam.addColorStop(1, color);

      ctx.fillStyle = beam;
      ctx.globalAlpha = 0.35;

      ctx.fillRect(
        x - 8,
        HIT_Y - 160,
        16,
        160
      );

      ctx.globalAlpha = 1;
    }
  }

  /* =====================================
     LIGNES DE SÉPARATION
     ===================================== */

  for (let i = 0; i <= 4; i++) {

    ctx.beginPath();

    ctx.moveTo(boundaryX(i, TOP_Y), TOP_Y);
    ctx.lineTo(boundaryX(i, BOTTOM_Y), BOTTOM_Y);

    ctx.strokeStyle = skin.accent;
    ctx.globalAlpha = 0.23;
    ctx.lineWidth = 1.5;

    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  /* =====================================
     REPÈRES DE RYTHME
     ===================================== */

  for (let i = 0; i < 7; i++) {

    const y = TOP_Y + i * 78;

    ctx.beginPath();

    ctx.moveTo(boundaryX(0, y), y);
    ctx.lineTo(boundaryX(4, y), y);

    ctx.strokeStyle = skin.accent;
    ctx.globalAlpha = 0.07;
    ctx.lineWidth = 1;

    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  /* =====================================
     LIGNE DE FRAPPE
     ===================================== */

  const lineGradient = ctx.createLinearGradient(
    boundaryX(0, HIT_Y),
    HIT_Y,
    boundaryX(4, HIT_Y),
    HIT_Y
  );

  lineGradient.addColorStop(0, "transparent");
  lineGradient.addColorStop(0.2, skin.accent);
  lineGradient.addColorStop(0.5, "#ffffff");
  lineGradient.addColorStop(0.8, skin.accent);
  lineGradient.addColorStop(1, "transparent");

  ctx.beginPath();

  ctx.moveTo(boundaryX(0, HIT_Y), HIT_Y);
  ctx.lineTo(boundaryX(4, HIT_Y), HIT_Y);

  ctx.strokeStyle = lineGradient;
  ctx.lineWidth = 3;

  ctx.shadowColor = skin.accent;
  ctx.shadowBlur = 18;

  ctx.stroke();

  ctx.restore();

  /* =====================================
     TOUCHES FUTURISTES
     ===================================== */

  for (let lane = 0; lane < 4; lane++) {

    const x = laneX(lane, HIT_Y + 35);
    const y = HIT_Y + 35;

    const color = skin.colors[lane];
    const active = laneFlash[lane] > 0;

    const width = 65;
    const height = 46;

    ctx.save();

    ctx.translate(x, y);

    /* OMBRE */

    ctx.fillStyle = "rgba(0,0,0,0.65)";

    ctx.fillRect(
      -width / 2 + 2,
      -height / 2 + 7,
      width,
      height
    );

    /* CHÂSSIS ANGULAIRE */

    function padPath(w, h, cut) {

      ctx.beginPath();

      ctx.moveTo(-w / 2 + cut, -h / 2);
      ctx.lineTo(w / 2 - cut, -h / 2);
      ctx.lineTo(w / 2, -h / 2 + cut);

      ctx.lineTo(w / 2, h / 2 - cut);
      ctx.lineTo(w / 2 - cut, h / 2);

      ctx.lineTo(-w / 2 + cut, h / 2);
      ctx.lineTo(-w / 2, h / 2 - cut);

      ctx.lineTo(-w / 2, -h / 2 + cut);

      ctx.closePath();
    }

    padPath(width, height, 9);

    ctx.fillStyle = "#050b16";
    ctx.fill();

    /* CONTOUR NÉON */

    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 3.5 : 2;

    ctx.shadowColor = color;
    ctx.shadowBlur = active ? 28 : 8;

    ctx.stroke();

    ctx.shadowBlur = 0;

    /* SURFACE INTERNE */

    padPath(width - 10, height - 10, 6);

    ctx.fillStyle = active
      ? color
      : "#0c1929";

    ctx.fill();

    /* LIGNES TECHNOLOGIQUES */

    ctx.strokeStyle = active
      ? "#ffffff"
      : color;

    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1;

    ctx.beginPath();

    ctx.moveTo(-22, -12);
    ctx.lineTo(-13, -12);

    ctx.moveTo(13, -12);
    ctx.lineTo(22, -12);

    ctx.moveTo(-22, 12);
    ctx.lineTo(-13, 12);

    ctx.moveTo(13, 12);
    ctx.lineTo(22, 12);

    ctx.stroke();

    ctx.globalAlpha = 1;

    /* LETTRE */

    ctx.font = "bold 21px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = active
      ? "#06101a"
      : "#ffffff";

    ctx.fillText(
      KEY_LABELS[lane],
      0,
      -2
    );

    /* BARRE LUMINEUSE */

    ctx.fillStyle = active
      ? "#ffffff"
      : color;

    ctx.shadowColor = color;
    ctx.shadowBlur = active ? 18 : 5;

    ctx.fillRect(
      -18,
      height / 2 - 8,
      36,
      3
    );

    /* IMPULSION */

    if (active) {

      const pulse = 1 +
        Math.sin(time * 30) * 0.06;

      ctx.save();

      ctx.scale(pulse, pulse);

      padPath(width + 10, height + 10, 11);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;

      ctx.globalAlpha = 0.65;
      ctx.shadowBlur = 22;

      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();
  }
}

function drawNotes() {
  const skin = currentSkin();
  const approach = SONGS[selectedSong].approach;

  for (const note of notes) {
    if (note.hit || note.missed) continue;

    const remaining = note.time - songTime;

    if (remaining > approach || remaining < -0.15) {
      continue;
    }

    const progress = 1 - remaining / approach;
    const y = TOP_Y + progress * (HIT_Y - TOP_Y);
    const x = laneX(note.lane, y);
    const size = 10 + Math.max(0, progress) * 17;

    drawNoteShape(
      x,
      y,
      size,
      skin.colors[note.lane],
      skin
    );
  }
}

function drawHUD() {
  const skin = currentSkin();

  ctx.save();

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 27px Arial";
  ctx.shadowColor = skin.accent;
  ctx.shadowBlur = 8;

  ctx.fillText(formatPoints(score), 18, 40);

  ctx.shadowBlur = 0;
  ctx.font = "14px Arial";
  ctx.fillStyle = "#d7d7ec";

  ctx.fillText(SONGS[selectedSong].name, 18, 65);

  ctx.textAlign = "right";

  if (combo > 1) {
    ctx.font = "bold 23px Arial";
    ctx.fillStyle = skin.accent;
    ctx.fillText(combo + " COMBO", W - 18, 40);
  }

  if (feedbackTimer > 0) {
    ctx.textAlign = "center";
    ctx.font = "bold 35px Arial";

    ctx.fillStyle =
      feedback === "PERFECT!" ? "#ffd700" :
      feedback === "GOOD!" ? "#39e75f" :
      feedback === "MISS" ? "#ff4d6d" :
      "#ffffff";

    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 20;
    ctx.fillText(feedback, W / 2, 290);
  }

  ctx.restore();
}

/* =====================================================
   ISIS - COURSE VERTICALE ET DANSE
   ===================================================== */

const isisImages = {};

if (typeof window.isisSVG === "function") {
  ["run1", "run2"].forEach(name => {
    const image = new Image();

    image.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(window.isisSVG(name));

    isisImages[name] = image;
  });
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
  if (!storage.get("isis", 0)) return;

  const size = 30;

  cat.timer += dt;
  cat.modeTimer -= dt;

  // Alternance course / danse
  if (cat.modeTimer <= 0) {
    if (cat.mode === "run") {
      cat.mode = "dance";
      cat.modeTimer = 2 + Math.random() * 2;
    } else {
      cat.mode = "run";
      cat.modeTimer = 5 + Math.random() * 6;
    }
  }

  // Déplacement vertical uniquement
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

  // Position horizontale fixe
  const x = cat.side === "left" ? 16 : W - 16;

  let bounce = 0;
  let rotation = 0;
  let scaleX = 1;
  let scaleY = 1;

  if (cat.mode === "run") {
    bounce = Math.sin(cat.timer * 16) * 1.5;

    rotation = cat.side === "left"
      ? Math.PI / 2
      : -Math.PI / 2;
  } else {
    bounce = -Math.abs(Math.sin(cat.timer * 9)) * 10;
    rotation = Math.sin(cat.timer * 8) * 0.28;
    scaleX = 1 + Math.sin(cat.timer * 9) * 0.08;
    scaleY = 1 - Math.sin(cat.timer * 9) * 0.08;
  }

  ctx.save();

  ctx.translate(x, cat.y + bounce);
  ctx.rotate(rotation);
  ctx.scale(scaleX, scaleY);

  const frame = Math.floor(
    cat.timer * (cat.mode === "dance" ? 10 : 8)
  ) % 2 ? "run1" : "run2";

  const image = isisImages[frame];

  if (
    image &&
    image.complete &&
    image.naturalWidth > 0
  ) {
    ctx.drawImage(
      image,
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

  // Notes de musique pendant la danse
  if (cat.mode === "dance") {
    ctx.save();

    ctx.rotate(-rotation);
    ctx.font = "16px Arial";
    ctx.textAlign = "center";

    const float = Math.sin(cat.timer * 4) * 5;

    ctx.fillStyle = "#ffd700";
    ctx.fillText("♪", -18, -30 + float);

    ctx.fillStyle = "#00eaff";
    ctx.fillText("♫", 18, -38 - float);

    ctx.restore();
  }

  ctx.restore();
}

/* =====================================================
   ÉCRANS
   ===================================================== */

function showScreen(name) {
  document.querySelectorAll(".screen").forEach(el => {
    el.classList.add("hidden");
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

function updateHeader() {
  $("#totalXp").textContent =
    "⭐ " + formatPoints(totalPoints) + " pts";
}

function updateMenu() {
  updateHeader();

  const next = SKINS.slice(0, 5).find(
    skin => totalPoints < skin.threshold
  );

  if (!next) {
    $("#menuBar").style.width = "100%";
    $("#menuNext").textContent =
      "🏆 Tous les skins permanents sont débloqués !";
  } else {
    const previous = SKINS.slice(0, 5)
      .filter(s => s.threshold <= totalPoints)
      .pop();

    const start = previous?.threshold || 0;

    const progress =
      (totalPoints - start) /
      Math.max(1, next.threshold - start);

    $("#menuBar").style.width =
      Math.min(100, progress * 100) + "%";

    $("#menuNext").textContent =
      "Prochain skin : " + next.name +
      " (" + formatPoints(next.threshold) + " pts)";
  }

  if (christmasAvailable() && !christmasUnlocked()) {
    $("#menuNext").textContent +=
      " 🎄 Défi Noël : " +
      formatPoints(CHRISTMAS.requiredScore || 10000) +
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

  SONGS.forEach((song, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "btn";

    button.textContent =
      "🎵 " + song.name +
      " | " + song.level +
      " | " + song.bpm + " BPM";

    button.addEventListener("click", () => {
      selectedSong = index;
      storage.set("song", index);
      startGame();
    });

    list.appendChild(button);
  });

  showScreen("songs");
}

function showSkins() {
  state = "menu";

  const grid = $("#skinGrid");
  grid.innerHTML = "";

  SKINS.forEach(skin => {
    const unlocked = skinUnlocked(skin);
    const button = document.createElement("button");

    button.type = "button";
    button.className = "btn";
    button.style.borderColor = skin.accent;

    let label;

    if (skin.id === "christmas") {
      if (unlocked) {
        label = "🎄 Christmas Hero ✓ Débloqué";
      } else if (christmasAvailable()) {
        label =
          "🎄 Christmas Hero 🔒 " +
          formatPoints(CHRISTMAS.requiredScore || 10000) +
          " pts en UNE partie avant le 31/12";
      } else {
        label = "🎄 Christmas Hero 🔒 Événement terminé";
      }
    } else {
      label = unlocked
        ? "🎨 " + skin.name + " ✓ Débloqué"
        : "🔒 " + skin.name +
          " | " + formatPoints(skin.threshold) + " pts";
    }

    if (unlocked && selectedSkin === skin.id) {
      label += " ⭐ Équipé";
    }

    button.textContent = label;
    button.disabled = !unlocked;

    button.addEventListener("click", () => {
      selectedSkin = skin.id;
      storage.set("skin", skin.id);
      showSkins();
    });

    grid.appendChild(button);
  });

  showScreen("skins");
}

/* =====================================================
   DÉMARRAGE
   ===================================================== */

function startGame() {
  if (!initAudio()) {
    alert("Web Audio n'est pas disponible.");
    return;
  }

  notes = generateNotes();

  score = 0;
  combo = 0;
  maxCombo = 0;
  perfects = 0;
  goods = 0;
  misses = 0;

  songTime = 0;
  nextBeat = 0;
  feedback = "";
  feedbackTimer = 0;

  particles = [];
  laneFlash.fill(0);

  startTime = audio.currentTime + 0.6;
  state = "playing";

  $("#pauseBtn").classList.remove("hidden");
  showScreen(null);
}

function pauseGame() {
  if (state !== "playing") return;

  state = "paused";

  if (audio) {
    audio.suspend().catch(() => {});
  }

  showScreen("pause");
}

function resumeGame() {
  if (state !== "paused") return;

  if (audio) {
    audio.resume().catch(() => {});
  }

  state = "playing";
  lastFrame = performance.now();
  showScreen(null);
}

function quitGame() {
  stopAudio();
  showMenu();
}

/* =====================================================
   FRAPPER UNE NOTE
   ===================================================== */

function hitLane(lane) {
  if (state !== "playing") return;
  if (lane < 0 || lane > 3) return;

  laneFlash[lane] = 0.16;

  let closest = null;
  let bestDistance = Infinity;

  for (const note of notes) {
    if (note.hit || note.missed) continue;
    if (note.lane !== lane) continue;

    const distance = Math.abs(note.time - songTime);

    if (distance < bestDistance) {
      closest = note;
      bestDistance = distance;
    }
  }

  if (!closest || bestDistance > GOOD_WINDOW) {
    combo = 0;
    feedback = "MISS";
    feedbackTimer = 0.4;
    return;
  }

  closest.hit = true;

  const multiplier = Math.min(
    4,
    1 + Math.floor(combo / 10)
  );

  if (bestDistance <= PERFECT_WINDOW) {
    perfects++;
    score += 100 * multiplier;
    feedback = "PERFECT!";
  } else {
    goods++;
    score += 60 * multiplier;
    feedback = "GOOD!";
  }

  combo++;
  maxCombo = Math.max(maxCombo, combo);
  feedbackTimer = 0.45;

  const skin = currentSkin();

  createParticles(lane, skin.colors[lane]);
  playTone(closest.freq, 0.3, 0.12);

  // Déblocage du skin Noël
  if (
    christmasAvailable() &&
    !christmasUnlocked() &&
    score >= Number(CHRISTMAS.requiredScore || 10000)
  ) {
    storage.set("christmasSkin", true);
    feedback = "🎄 NOËL !";
    feedbackTimer = 1.5;
  }
}

/* =====================================================
   CONTRÔLES
   ===================================================== */

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (key === "escape") {
    if (state === "playing") {
      pauseGame();
    } else if (state === "paused") {
      resumeGame();
    }
    return;
  }

  if (!(key in KEYS)) return;

  event.preventDefault();

  if (event.repeat) return;

  hitLane(KEYS[key]);
});

canvas.style.touchAction = "none";

canvas.addEventListener("pointerdown", event => {
  if (state !== "playing") return;

  event.preventDefault();

  const rect = canvas.getBoundingClientRect();

  const x =
    (event.clientX - rect.left) / rect.width * W;

  const y =
    (event.clientY - rect.top) / rect.height * H;

  const width = trackWidth(y);
  const left = W / 2 - width / 2;

  const lane = Math.floor(
    (x - left) / width * 4
  );

  hitLane(Math.floor(clamp(lane, 0, 3)));
});

/* =====================================================
   FIN DE PARTIE
   ===================================================== */

function finishGame() {
  if (state !== "playing") return;

  state = "result";
  stopAudio();

  const totalNotes = perfects + goods + misses;

  const accuracy = totalNotes
    ? ((perfects + goods * 0.6) / totalNotes) * 100
    : 0;

  const grade =
    accuracy >= 95 ? "S" :
    accuracy >= 85 ? "A" :
    accuracy >= 70 ? "B" :
    accuracy >= 50 ? "C" : "D";

  const previousTotal = totalPoints;

  totalPoints += score;
  storage.set("total", totalPoints);

  const best = Number(storage.get("best", 0)) || 0;

  if (score > best) {
    storage.set("best", score);
  }

  $("#resSong").textContent = SONGS[selectedSong].name;
  $("#resGrade").textContent = grade;
  $("#resScore").textContent = formatPoints(score);
  $("#resAcc").textContent = accuracy.toFixed(1) + "%";
  $("#resCombo").textContent = maxCombo;

  $("#resDetail").textContent =
    perfects + " / " + goods + " / " + misses;

  const unlocked = SKINS.slice(0, 5).filter(
    skin =>
      previousTotal < skin.threshold &&
      totalPoints >= skin.threshold
  );

  const unlockBox = $("#resUnlock");

  const messages = unlocked.map(
    skin => "🎉 " + skin.name + " débloqué !"
  );

  if (christmasUnlocked()) {
    messages.push(
      "🎄 Christmas Hero est dans ta collection !"
    );
  }

  if (messages.length) {
    unlockBox.classList.remove("hidden");
    unlockBox.textContent = messages.join(" ");
  } else {
    unlockBox.classList.add("hidden");
  }

  const secretBox = $("#resSecret");
  const secretPoints = CFG.secretPoints || 300000;

  if (totalPoints >= secretPoints) {
    storage.set("secret", true);
  }

  if (storage.get("secret", false)) {
    secretBox.classList.remove("hidden");
    secretBox.textContent =
      "🐈 SECRET DÉBLOQUÉ ! " +
      (CFG.secretText || "Un mystère t'attend...");
  } else {
    secretBox.classList.add("hidden");
  }

  $("#resNext").textContent =
    "Total cumulé : " +
    formatPoints(totalPoints) + " points";

  $("#pauseBtn").classList.add("hidden");

  updateHeader();
  showScreen("result");
}

/* =====================================================
   MISE À JOUR
   ===================================================== */

function update(dt) {
  if (state !== "playing") return;

  if (!audio || audio.state !== "running") {
    return;
  }

  songTime = Math.max(
    0,
    audio.currentTime - startTime
  );

  while (
    nextBeat * beatDuration <= songTime &&
    nextBeat * beatDuration < songDuration
  ) {
    playBeat(nextBeat);
    nextBeat++;
  }

  for (const note of notes) {
    if (note.hit || note.missed) continue;

    if (songTime > note.time + GOOD_WINDOW) {
      note.missed = true;
      misses++;
      combo = 0;
    }
  }

  for (let i = 0; i < 4; i++) {
    laneFlash[i] = Math.max(
      0,
      laneFlash[i] - dt
    );
  }

  feedbackTimer = Math.max(
    0,
    feedbackTimer - dt
  );

  updateParticles(dt);

  if (songTime >= songDuration) {
    finishGame();
  }
}

/* =====================================================
   RENDU
   ===================================================== */

function render(dt) {
  ctx.clearRect(0, 0, W, H);

  drawBackground();

  if (state === "playing" || state === "paused") {
    drawTrack();
    drawNotes();
    drawParticles();
    drawHUD();

    if (state === "playing") {
      drawIsis(dt);
    } else {
      drawIsis(0);
    }
  }
}

function gameLoop(timestamp) {
  if (!lastFrame) {
    lastFrame = timestamp;
  }

  const dt = Math.min(
    0.05,
    Math.max(0, (timestamp - lastFrame) / 1000)
  );

  lastFrame = timestamp;

  update(dt);
  render(dt);

  requestAnimationFrame(gameLoop);
}

/* =====================================================
   BOUTONS
   ===================================================== */

$("#btnPlay").addEventListener("click", showSongs);
$("#btnSkins").addEventListener("click", showSkins);

$("#btnSongsBack").addEventListener("click", showMenu);
$("#btnSkinsBack").addEventListener("click", showMenu);

$("#pauseBtn").addEventListener("click", pauseGame);
$("#btnResume").addEventListener("click", resumeGame);
$("#btnQuit").addEventListener("click", quitGame);

$("#btnAgain").addEventListener("click", startGame);

$("#btnSongs2").addEventListener("click", showSongs);
$("#btnSkins2").addEventListener("click", showSkins);
$("#btnMenu").addEventListener("click", showMenu);

/* =====================================================
   INITIALISATION
   ===================================================== */

updateMenu();
showMenu();

requestAnimationFrame(gameLoop);
/* =====================================================
   NEON RIOT - VISUAL UPGRADE
   ===================================================== */

function drawNoteShape(x, y, size, color, skin) {
  const t = performance.now() / 1000;
  const s = size * 0.92;

  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = "round";

  function path(points) {
    ctx.beginPath();
    points.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px * s, py * s);
      else ctx.lineTo(px * s, py * s);
    });
    ctx.closePath();
  }

  function finish(fill = "#08131e") {
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, s * 0.085);
    ctx.stroke();
  }

  // CLASSIQUE : médiator néon
  if (skin.id === "classic") {
    ctx.beginPath();
    ctx.moveTo(0, s * 1.12);
    ctx.bezierCurveTo(
      -s * 0.45, s * 0.9,
      -s * 1.12, -s * 0.5,
      -s * 0.8, -s * 0.83
    );
    ctx.bezierCurveTo(
      -s * 0.4, -s * 1.15,
      s * 0.4, -s * 1.15,
      s * 0.8, -s * 0.83
    );
    ctx.bezierCurveTo(
      s * 1.12, -s * 0.5,
      s * 0.45, s * 0.9,
      0, s * 1.12
    );
    ctx.closePath();

    finish("#0c1523");

    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, -s * 0.65);
    ctx.quadraticCurveTo(0, -s * 0.88, s * 0.4, -s * 0.65);
    ctx.stroke();
  }

  // CYBER GENJI : hexagone énergétique
  else if (skin.id === "neon") {
    ctx.rotate(Math.sin(t * 2) * 0.08);

    path([
      [0, -1.12], [0.97, -0.56],
      [0.97, 0.56], [0, 1.12],
      [-0.97, 0.56], [-0.97, -0.56]
    ]);
    finish("#071e18");

    path([
      [0, -0.66], [0.57, -0.33],
      [0.57, 0.33], [0, 0.66],
      [-0.57, 0.33], [-0.57, -0.33]
    ]);
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  // SHURIKEN : lames acérées
  else if (skin.id === "shuriken") {
    ctx.rotate(t * 3);

    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 2);

      path([
        [-0.15, -0.12],
        [-0.34, -0.8],
        [0, -1.35],
        [0.43, -0.32],
        [0.14, 0.1]
      ]);

      finish("#102936");
      ctx.restore();
    }

    ctx.fillStyle = "#07131c";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.23, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#d7faff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // DRAGON : cristal énergétique
  else if (skin.id === "dragon") {
    path([
      [0, -1.4],
      [0.65, -0.25],
      [0.42, 0.95],
      [0, 1.2],
      [-0.42, 0.95],
      [-0.65, -0.25]
    ]);
    finish("#06372d");

    ctx.beginPath();
    ctx.moveTo(0, -s * 1.2);
    ctx.lineTo(0, s);
    ctx.moveTo(0, -s * 0.2);
    ctx.lineTo(s * 0.45, s * 0.1);

    ctx.strokeStyle = "#baffeb";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // GOLD : éclat de comète, plus d'étoile classique
  else if (skin.id === "gold") {
    ctx.rotate(Math.sin(t * 2) * 0.06);

    // Traînée
    ctx.save();
    ctx.globalAlpha = 0.35;
    path([
      [-0.4, -1.9],
      [0.25, -1.5],
      [0.6, 0.4],
      [-0.45, 0.4]
    ]);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();

    // Éclat principal
    path([
      [0, -1.3],
      [0.72, -0.3],
      [0.35, 0.35],
      [0, 1.2],
      [-0.75, 0.2],
      [-0.35, -0.35]
    ]);
    finish("#382400");

    ctx.beginPath();
    ctx.moveTo(0, -s * 1.05);
    ctx.lineTo(0, s * 0.85);
    ctx.strokeStyle = "#fff2a0";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // NOËL : cristal de neige
  else if (skin.id === "christmas") {
    ctx.rotate(t * 0.25);

    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2.5;

    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 3);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -s * 1.15);
      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(-s * 0.3, -s * 0.95);
      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(s * 0.3, -s * 0.95);
      ctx.stroke();

      ctx.restore();
    }

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* =====================================================
   NOUVEAUX PADS DE FRAPPE
   ===================================================== */

function drawTrack() {
  const skin = currentSkin();

  ctx.save();

  // Piste
  ctx.beginPath();
  ctx.moveTo(boundaryX(0, TOP_Y), TOP_Y);
  ctx.lineTo(boundaryX(4, TOP_Y), TOP_Y);
  ctx.lineTo(boundaryX(4, BOTTOM_Y), BOTTOM_Y);
  ctx.lineTo(boundaryX(0, BOTTOM_Y), BOTTOM_Y);
  ctx.closePath();

  ctx.fillStyle = "rgba(0,0,0,0.65)";
  ctx.fill();

  // Colonnes et séparations
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(boundaryX(i, TOP_Y), TOP_Y);
    ctx.lineTo(boundaryX(i, BOTTOM_Y), BOTTOM_Y);
    ctx.strokeStyle = skin.accent;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  // Ligne de frappe lumineuse
  ctx.beginPath();
  ctx.moveTo(boundaryX(0, HIT_Y), HIT_Y);
  ctx.lineTo(boundaryX(4, HIT_Y), HIT_Y);

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.shadowColor = skin.accent;
  ctx.shadowBlur = 16;
  ctx.stroke();

  ctx.restore();

  // Pads futuristes
  for (let lane = 0; lane < 4; lane++) {
    const x = laneX(lane, HIT_Y + 35);
    const y = HIT_Y + 35;
    const color = skin.colors[lane];
    const active = laneFlash[lane] > 0;

    ctx.save();
    ctx.translate(x, y);

    const radius = 25;

    function hex(r) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + i * Math.PI / 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;

        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    // Base
    hex(radius + 4);
    ctx.fillStyle = "#02060d";
    ctx.fill();

    // Contour lumineux
    hex(radius);
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 4 : 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = active ? 28 : 8;
    ctx.stroke();

    // Surface intérieure
    hex(radius - 5);
    ctx.fillStyle = active ? color : "#0a1724";
    ctx.fill();

    // Barre de lumière
    ctx.fillStyle = active ? "#ffffff" : color;
    ctx.globalAlpha = active ? 1 : 0.6;
    ctx.fillRect(-13, 13, 26, 3);

    // Lettre
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = active ? "#071019" : "#ffffff";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(KEY_LABELS[lane], 0, -2);

    ctx.restore();
  }
}
})();
