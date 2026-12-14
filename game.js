(() => {

"use strict";

/* =====================================================
   HERO GAME
   Jeu de rythme
   ===================================================== */


/* =====================================
   CONFIGURATION
   ===================================== */

const CFG = window.CONFIG || {};

const $ = selector =>
  document.querySelector(selector);

const W = 400;
const H = 720;

const TOP_Y = 90;
const HIT_Y = 600;

const PERFECT_WINDOW = 0.07;
const GOOD_WINDOW = 0.15;

const KEYS = {
  d: 0,
  f: 1,
  j: 2,
  k: 3
};

const KEY_LABELS = [
  "D", "F", "J", "K"
];

const COLORS = [
  "#39e75f",
  "#ff4d6d",
  "#ffd447",
  "#3b91ff"
];

function clamp(value, min, max) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return min;
  }

  return Math.max(min, Math.min(max, number));
}


/* =====================================
   SAUVEGARDE
   ===================================== */

const storage = {

  get(key, fallback) {

    try {

      const value = localStorage.getItem(
        "heroGame:" + key
      );

      return value === null
        ? fallback
        : JSON.parse(value);

    } catch (error) {

      return fallback;

    }

  },

  set(key, value) {

    try {

      localStorage.setItem(
        "heroGame:" + key,
        JSON.stringify(value)
      );

    } catch (error) {}

  }

};


/* =====================================
   OPTIONS DE TEST
   ===================================== */

const params = new URLSearchParams(
  window.location.search
);

if (params.get("reset") === "1") {

  [
    "total",
    "best",
    "skin",
    "song",
    "secret",
    "isis"
  ].forEach(key => {

    try {

      localStorage.removeItem(
        "heroGame:" + key
      );

    } catch (error) {}

  });

}

if (params.get("unlock") === "all") {

  storage.set(
    "total",
    Math.max(storage.get("total", 0), 50000)
  );

}

if (params.get("unlock") === "secret") {

  storage.set(
    "total",
    Math.max(
      storage.get("total", 0),
      CFG.secretPoints || 80000
    )
  );

}

if (params.get("isis") === "1") {

  storage.set("isis", 1);

}

if (params.get("isis") === "0") {

  storage.set("isis", 0);

}


/* =====================================
   SKINS
   ===================================== */

const SKINS = [

  {
    id: "classic",
    name: "Classique",
    color: "#b78cff",
    shape: "circle"
  },

  {
    id: "neon",
    name: "Vert Néon",
    color: "#a4ff00",
    shape: "circle"
  },

  {
    id: "shuriken",
    name: "Shuriken",
    color: "#00eaff",
    shape: "star"
  },

  {
    id: "dragon",
    name: "Dragon Blade",
    color: "#00ffae",
    shape: "diamond"
  },

  {
    id: "gold",
    name: "Légende Dorée",
    color: "#ffd700",
    shape: "star"
  }

];

const THRESHOLDS =
  CFG.skinThresholds ||
  [0, 3000, 12000, 25000, 50000];

SKINS.forEach((skin, index) => {

  skin.threshold =
    THRESHOLDS[index] ?? index * 10000;

});

let totalPoints =
  Number(storage.get("total", 0)) || 0;

let selectedSkin =
  storage.get("skin", "classic");

function currentSkin() {

  const skin =
    SKINS.find(s => s.id === selectedSkin) ||
    SKINS[0];

  if (totalPoints < skin.threshold) {
    return SKINS[0];
  }

  return skin;

}


/* =====================================
   MORCEAUX
   ===================================== */

const DEFAULT_SONGS = [

  {
    name: "Morceau 1",
    bpm: 100,
    level: "Facile",
    approach: 1.7
  },

  {
    name: "Morceau 2",
    bpm: 120,
    level: "Normal",
    approach: 1.6
  },

  {
    name: "Morceau 3",
    bpm: 140,
    level: "Difficile",
    approach: 1.5
  }

];

const SONGS = DEFAULT_SONGS.map(
  (song, index) => {

    const custom =
      CFG.songs?.[index] || {};

    return {

      ...song,
      ...custom,

      bpm: clamp(
        custom.bpm ?? song.bpm,
        70,
        180
      ),

      approach: clamp(
        custom.approach ?? song.approach,
        1,
        3
      )

    };

  }
);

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

let selectedSong = clamp(
  storage.get("song", 0),
  0,
  SONGS.length - 1
);


/* =====================================
   CANVAS
   ===================================== */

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

  stage.style.width =
    Math.floor(W * scale) + "px";

  stage.style.height =
    Math.floor(H * scale) + "px";

  stage.style.setProperty(
    "--s",
    scale.toFixed(3)
  );

}

window.addEventListener("resize", fit);

fit();


/* =====================================
   AUDIO
   ===================================== */

let audio = null;

function initAudio() {

  const AudioClass =
    window.AudioContext ||
    window.webkitAudioContext;

  if (!AudioClass) {
    return false;
  }

  stopAudio();

  audio = new AudioClass();

  audio.resume().catch(() => {});

  return true;

}

function stopAudio() {

  if (audio) {

    audio.close().catch(() => {});

    audio = null;

  }

}

function playTone(
  frequency,
  duration = 0.2,
  volume = 0.15
) {

  if (!audio) return;

  if (audio.state !== "running") return;

  const now = audio.currentTime;

  const oscillator =
    audio.createOscillator();

  const gain =
    audio.createGain();

  oscillator.type = "sawtooth";

  oscillator.frequency.value = frequency;

  gain.gain.setValueAtTime(
    Math.max(0.001, volume),
    now
  );

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    now + duration
  );

  oscillator.connect(gain);

  gain.connect(audio.destination);

  oscillator.start(now);

  oscillator.stop(now + duration);

}

function playKick() {

  if (!audio) return;

  if (audio.state !== "running") return;

  const now = audio.currentTime;

  const oscillator =
    audio.createOscillator();

  const gain =
    audio.createGain();

  oscillator.frequency.setValueAtTime(
    150,
    now
  );

  oscillator.frequency.exponentialRampToValueAtTime(
    45,
    now + 0.12
  );

  gain.gain.setValueAtTime(
    0.35,
    now
  );

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    now + 0.2
  );

  oscillator.connect(gain);

  gain.connect(audio.destination);

  oscillator.start(now);

  oscillator.stop(now + 0.2);

}

function playSnare() {

  playTone(180, 0.08, 0.08);

  playTone(110, 0.04, 0.05);

}

function playBeat(beat) {

  if (beat % 2 === 0) {

    playKick();

  } else {

    playSnare();

  }

  const chord =
    CHORDS[selectedSong][
      Math.floor(beat / 4) % 4
    ];

  playTone(
    chord[0] / 2,
    0.16,
    0.045
  );

}


/* =====================================
   ÉTAT DU JEU
   ===================================== */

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

const laneFlash = [0, 0, 0, 0];


/* =====================================
   GÉNÉRATION DES NOTES
   ===================================== */

function randomGenerator(seed) {

  return function() {

    seed |= 0;

    seed =
      seed + 0x6D2B79F5 | 0;

    let t = Math.imul(
      seed ^ seed >>> 15,
      1 | seed
    );

    t =
      t + Math.imul(
        t ^ t >>> 7,
        61 | t
      ) ^ t;

    return (
      (t ^ t >>> 14) >>> 0
    ) / 4294967296;

  };

}

function generateNotes() {

  const song = SONGS[selectedSong];

  beatDuration = 60 / song.bpm;

  const random = randomGenerator(
    2026 + selectedSong * 137
  );

  const generated = [];

  const difficulty = selectedSong + 1;

  const totalBars = 30;
  const introBars = 2;

  for (
    let bar = 0;
    bar < totalBars;
    bar++
  ) {

    let beats;

    if (difficulty === 1) {

      beats = [0, 1, 2, 3];

    } else if (difficulty === 2) {

      beats = [
        0, 0.5, 1, 2, 2.5, 3
      ];

    } else {

      beats = [
        0, 0.5, 1, 1.5,
        2, 2.5, 3, 3.5
      ];

    }

    for (const beat of beats) {

      if (random() < 0.12) {
        continue;
      }

      const lane =
        Math.floor(random() * 4);

      const time =
        (introBars + bar) *
        4 * beatDuration +
        beat * beatDuration;

      const chord =
        CHORDS[selectedSong][bar % 4];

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

        const secondLane =
          (lane + 2) % 4;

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

  generated.sort(
    (a, b) => a.time - b.time
  );

  songDuration =
    (totalBars + introBars + 2) *
    4 * beatDuration;

  return generated;

}


/* =====================================
   ÉCRANS
   ===================================== */

function showScreen(name) {

  document.querySelectorAll(
    ".screen"
  ).forEach(element => {

    element.classList.add("hidden");

  });

  const overlay = $("#overlay");

  if (!name) {

    overlay.classList.add("hidden");

    return;

  }

  overlay.classList.remove("hidden");

  const screen = $(
    "#screen-" + name
  );

  if (screen) {

    screen.classList.remove("hidden");

  }

}

function formatPoints(value) {

  return Math.round(value)
    .toLocaleString("fr-FR");

}

function updateHeader() {

  $("#totalXp").textContent =
    "⭐ " +
    formatPoints(totalPoints) +
    " pts";

}

function updateMenu() {

  updateHeader();

  const next = SKINS.find(
    skin =>
      totalPoints < skin.threshold
  );

  if (!next) {

    $("#menuBar").style.width =
      "100%";

    $("#menuNext").textContent =
      "🏆 Tous les skins sont débloqués !";

    return;

  }

  const previous = [...SKINS]
    .reverse()
    .find(
      skin =>
        skin.threshold <= totalPoints
    );

  const start =
    previous?.threshold || 0;

  const progress =
    (totalPoints - start) /
    Math.max(
      1,
      next.threshold - start
    );

  $("#menuBar").style.width =
    Math.min(
      100,
      progress * 100
    ) + "%";

  $("#menuNext").textContent =
    "Prochain skin : " +
    next.name +
    " (" +
    formatPoints(next.threshold) +
    " pts)";

}

function showMenu() {

  state = "menu";

  $("#pauseBtn").classList.add(
    "hidden"
  );

  updateMenu();

  showScreen("menu");

}

function showSongs() {

  state = "menu";

  const list = $("#songList");

  list.innerHTML = "";

  SONGS.forEach((song, index) => {

    const button =
      document.createElement("button");

    button.type = "button";

    button.className = "btn";

    button.textContent =
      "🎵 " +
      song.name +
      " | " +
      song.level +
      " | " +
      song.bpm +
      " BPM";

    button.addEventListener(
      "click",
      () => {

        selectedSong = index;

        storage.set(
          "song",
          index
        );

        startGame();

      }
    );

    list.appendChild(button);

  });

  showScreen("songs");

}

function showSkins() {

  state = "menu";

  const grid = $("#skinGrid");

  grid.innerHTML = "";

  SKINS.forEach(skin => {

    const unlocked =
      totalPoints >= skin.threshold;

    const button =
      document.createElement("button");

    button.type = "button";

    button.className = "btn";

    button.style.borderColor =
      skin.color;

    if (unlocked) {

      button.textContent =
        "🎨 " +
        skin.name +
        (
          selectedSkin === skin.id
            ? " ✓ Équipé"
            : " ✓ Débloqué"
        );

    } else {

      button.textContent =
        "🔒 " +
        skin.name +
        " | " +
        formatPoints(skin.threshold) +
        " pts";

    }

    button.disabled = !unlocked;

    button.addEventListener(
      "click",
      () => {

        selectedSkin = skin.id;

        storage.set(
          "skin",
          skin.id
        );

        showSkins();

      }
    );

    grid.appendChild(button);

  });

  showScreen("skins");

}


/* =====================================
   DÉMARRER UNE PARTIE
   ===================================== */

function startGame() {

  if (!initAudio()) {

    alert(
      "Web Audio n'est pas disponible."
    );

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

  laneFlash.fill(0);

  lastFrame = performance.now();

  state = "playing";

  $("#pauseBtn").classList.remove(
    "hidden"
  );

  showScreen(null);

}


/* =====================================
   PAUSE
   ===================================== */

function pauseGame() {

  if (state !== "playing") {
    return;
  }

  state = "paused";

  if (audio) {

    audio.suspend().catch(() => {});

  }

  showScreen("pause");

}

function resumeGame() {

  if (state !== "paused") {
    return;
  }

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


/* =====================================
   JOUER UNE NOTE
   ===================================== */

function hitLane(lane) {

  if (state !== "playing") {
    return;
  }

  if (lane < 0 || lane > 3) {
    return;
  }

  laneFlash[lane] = 0.16;

  let closest = null;

  let bestDistance = Infinity;

  for (const note of notes) {

    if (note.hit || note.missed) {
      continue;
    }

    if (note.lane !== lane) {
      continue;
    }

    const distance = Math.abs(
      note.time - songTime
    );

    if (distance < bestDistance) {

      closest = note;

      bestDistance = distance;

    }

  }

  if (
    !closest ||
    bestDistance > GOOD_WINDOW
  ) {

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

  if (
    bestDistance <= PERFECT_WINDOW
  ) {

    perfects++;

    score += 100 * multiplier;

    feedback = "PERFECT!";

  } else {

    goods++;

    score += 60 * multiplier;

    feedback = "GOOD!";

  }

  combo++;

  maxCombo = Math.max(
    maxCombo,
    combo
  );

  feedbackTimer = 0.45;

  playTone(
    closest.freq,
    0.3,
    0.12
  );

}


/* =====================================
   CLAVIER
   ===================================== */

document.addEventListener(
  "keydown",
  event => {

    const key =
      event.key.toLowerCase();

    if (key === "escape") {

      if (state === "playing") {

        pauseGame();

      } else if (
        state === "paused"
      ) {

        resumeGame();

      }

      return;

    }

    if (!(key in KEYS)) {
      return;
    }

    event.preventDefault();

    if (event.repeat) {
      return;
    }

    hitLane(KEYS[key]);

  }
);


/* =====================================
   MOBILE
   ===================================== */

canvas.addEventListener(
  "pointerdown",
  event => {

    if (state !== "playing") {
      return;
    }

    event.preventDefault();

    const rect =
      canvas.getBoundingClientRect();

    const x =
      (
        event.clientX -
        rect.left
      ) / rect.width * W;

    const lane = clamp(
      Math.floor(x / 100),
      0,
      3
    );

    hitLane(lane);

  }
);

canvas.style.touchAction = "none";


/* =====================================
   FIN DE PARTIE
   ===================================== */

function finishGame() {

  if (state !== "playing") {
    return;
  }

  state = "result";

  stopAudio();

  const totalNotes =
    perfects + goods + misses;

  const accuracy = totalNotes
    ? (
        (perfects + goods * 0.6) /
        totalNotes
      ) * 100
    : 0;

  let grade = "D";

  if (accuracy >= 95) {

    grade = "S";

  } else if (accuracy >= 85) {

    grade = "A";

  } else if (accuracy >= 70) {

    grade = "B";

  } else if (accuracy >= 50) {

    grade = "C";

  }

  const previousTotal =
    totalPoints;

  totalPoints += score;

  storage.set(
    "total",
    totalPoints
  );

  const best =
    Number(storage.get("best", 0)) || 0;

  if (score > best) {

    storage.set(
      "best",
      score
    );

  }

  $("#resSong").textContent =
    SONGS[selectedSong].name;

  $("#resGrade").textContent =
    grade;

  $("#resScore").textContent =
    formatPoints(score);

  $("#resAcc").textContent =
    accuracy.toFixed(1) + "%";

  $("#resCombo").textContent =
    maxCombo;

  $("#resDetail").textContent =
    perfects +
    " / " +
    goods +
    " / " +
    misses;


  /* SKINS DÉBLOQUÉS */

  const unlockBox =
    $("#resUnlock");

  const unlocked = SKINS.filter(
    skin =>

      previousTotal < skin.threshold &&

      totalPoints >= skin.threshold

  );

  if (unlocked.length > 0) {

    unlockBox.classList.remove(
      "hidden"
    );

    unlockBox.textContent =
      "🎉 Nouveau skin débloqué : " +
      unlocked
        .map(skin => skin.name)
        .join(", ");

  } else {

    unlockBox.classList.add(
      "hidden"
    );

  }


  /* SECRET */

  const secretBox =
    $("#resSecret");

  const secretPoints =
    CFG.secretPoints || 80000;

  if (
    previousTotal < secretPoints &&
    totalPoints >= secretPoints
  ) {

    storage.set(
      "secret",
      true
    );

  }

  if (
    storage.get("secret", false)
  ) {

    secretBox.classList.remove(
      "hidden"
    );

    secretBox.textContent =
      "🐈 SECRET DÉBLOQUÉ ! " +
      (
        CFG.secretText ||
        "Un mystère t'attend..."
      );

  } else {

    secretBox.classList.add(
      "hidden"
    );

  }

  $("#resNext").textContent =
    "Total cumulé : " +
    formatPoints(totalPoints) +
    " points";

  $("#pauseBtn").classList.add(
    "hidden"
  );

  updateHeader();

  showScreen("result");

}


/* =====================================
   DESSIN DU FOND
   ===================================== */

function drawBackground() {

  const skin = currentSkin();

  const gradient =
    ctx.createLinearGradient(
      0,
      0,
      0,
      H
    );

  gradient.addColorStop(
    0,
    "#080513"
  );

  gradient.addColorStop(
    1,
    "#1b1035"
  );

  ctx.fillStyle = gradient;

  ctx.fillRect(
    0,
    0,
    W,
    H
  );

  ctx.save();

  ctx.strokeStyle =
    skin.color;

  ctx.globalAlpha = 0.25;

  ctx.lineWidth = 2;

  for (
    let i = 0;
    i <= 4;
    i++
  ) {

    const x = i * W / 4;

    ctx.beginPath();

    ctx.moveTo(
      W / 2 +
      (x - W / 2) * 0.35,
      TOP_Y
    );

    ctx.lineTo(
      x,
      H
    );

    ctx.stroke();

  }

  ctx.restore();

}


/* =====================================
   DESSIN DES COLONNES
   ===================================== */

function drawLanes() {

  for (
    let lane = 0;
    lane < 4;
    lane++
  ) {

    const x =
      lane * 100;

    if (
      laneFlash[lane] > 0
    ) {

      ctx.fillStyle =
        COLORS[lane] + "55";

      ctx.fillRect(
        x,
        HIT_Y - 25,
        100,
        80
      );

    }

    ctx.fillStyle =
      COLORS[lane];

    ctx.globalAlpha = 0.25;

    ctx.fillRect(
      x + 4,
      HIT_Y,
      92,
      12
    );

    ctx.globalAlpha = 1;

    ctx.font =
      "bold 24px Arial";

    ctx.textAlign =
      "center";

    ctx.fillText(
      KEY_LABELS[lane],
      x + 50,
      HIT_Y + 62
    );

  }

  ctx.strokeStyle =
    "#ffffff";

  ctx.lineWidth = 4;

  ctx.beginPath();

  ctx.moveTo(
    0,
    HIT_Y
  );

  ctx.lineTo(
    W,
    HIT_Y
  );

  ctx.stroke();

}


/* =====================================
   DESSIN DES NOTES
   ===================================== */

function drawNotes() {

  const approach =
    SONGS[selectedSong].approach;

  for (const note of notes) {

    if (
      note.hit ||
      note.missed
    ) {
      continue;
    }

    const remaining =
      note.time - songTime;

    if (
      remaining > approach ||
      remaining < -0.2
    ) {
      continue;
    }

    const progress =
      1 - remaining / approach;

    const y =
      TOP_Y +
      progress *
      (HIT_Y - TOP_Y);

    const x =
      note.lane * 100 + 50;

    const size =
      12 +
      Math.max(0, progress) * 18;

    ctx.save();

    ctx.shadowBlur = 18;

    ctx.shadowColor =
      COLORS[note.lane];

    ctx.fillStyle =
      COLORS[note.lane];

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      size,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle =
      "#ffffff";

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      size * 0.35,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.restore();

  }

}


/* =====================================
   AFFICHAGE SCORE ET COMBO
   ===================================== */

function drawHUD() {

  ctx.textAlign = "left";

  ctx.fillStyle =
    "#ffffff";

  ctx.font =
    "bold 24px Arial";

  ctx.fillText(
    formatPoints(score),
    20,
    42
  );

  ctx.font =
    "14px Arial";

  ctx.fillText(
    SONGS[selectedSong].name,
    20,
    68
  );

  ctx.textAlign = "right";

  ctx.font =
    "bold 23px Arial";

  if (combo > 1) {

    ctx.fillText(
      combo + " COMBO",
      W - 20,
      42
    );

  }

  if (
    feedbackTimer > 0
  ) {

    ctx.textAlign =
      "center";

    ctx.font =
      "bold 34px Arial";

    if (
      feedback === "PERFECT!"
    ) {

      ctx.fillStyle =
        "#ffd700";

    } else if (
      feedback === "GOOD!"
    ) {

      ctx.fillStyle =
        "#39e75f";

    } else {

      ctx.fillStyle =
        "#ff4d6d";

    }

    ctx.fillText(
      feedback,
      W / 2,
      290
    );

  }

}


/* =====================================
   EASTER EGG ISIS
   ===================================== */

let isisX = -80;
let isisDirection = 1;
let isisTimer = 0;

function drawIsis(dt) {

  if (
    !storage.get("isis", 0)
  ) {
    return;
  }

  isisTimer += dt;

  isisX +=
    isisDirection *
    dt *
    110;

  if (isisX > W + 50) {

    isisDirection = -1;

  }

  if (isisX < -50) {

    isisDirection = 1;

  }

  const y =
    500 +
    Math.sin(
      isisTimer * 5
    ) * 8;

  ctx.save();

  ctx.translate(
    isisX,
    y
  );

  if (
    isisDirection < 0
  ) {

    ctx.scale(-1, 1);

  }

  ctx.font =
    "44px Arial";

  ctx.textAlign =
    "center";

  ctx.fillText(
    "🐈",
    0,
    0
  );

  ctx.restore();

}


/* =====================================
   MISE À JOUR DU JEU
   ===================================== */

function update(dt) {

  if (
    state !== "playing"
  ) {
    return;
  }

  if (
    audio &&
    audio.state === "suspended"
  ) {
    return;
  }

  songTime += dt;

  while (
    nextBeat * beatDuration <= songTime &&
    nextBeat * beatDuration < songDuration
  ) {

    playBeat(nextBeat);

    nextBeat++;

  }

  for (const note of notes) {

    if (
      note.hit ||
      note.missed
    ) {
      continue;
    }

    if (
      songTime >
      note.time + GOOD_WINDOW
    ) {

      note.missed = true;

      misses++;

      combo = 0;

    }

  }

  for (
    let i = 0;
    i < 4;
    i++
  ) {

    laneFlash[i] = Math.max(
      0,
      laneFlash[i] - dt
    );

  }

  feedbackTimer = Math.max(
    0,
    feedbackTimer - dt
  );

  if (
    songTime >= songDuration
  ) {

    finishGame();

  }

}


/* =====================================
   AFFICHAGE
   ===================================== */

function render(dt) {

  ctx.clearRect(
    0,
    0,
    W,
    H
  );

  drawBackground();

  if (
    state === "playing" ||
    state === "paused"
  ) {

    drawLanes();

    drawNotes();

    drawHUD();

    drawIsis(dt);

  }

}


/* =====================================
   BOUCLE PRINCIPALE
   ===================================== */

function gameLoop(timestamp) {

  if (!lastFrame) {

    lastFrame = timestamp;

  }

  const dt = Math.min(
    0.05,
    Math.max(
      0,
      (timestamp - lastFrame) / 1000
    )
  );

  lastFrame = timestamp;

  update(dt);

  render(dt);

  requestAnimationFrame(
    gameLoop
  );

}


/* =====================================
   BOUTONS
   ===================================== */

$("#btnPlay").addEventListener(
  "click",
  showSongs
);

$("#btnSkins").addEventListener(
  "click",
  showSkins
);

$("#btnSongsBack").addEventListener(
  "click",
  showMenu
);

$("#btnSkinsBack").addEventListener(
  "click",
  showMenu
);

$("#pauseBtn").addEventListener(
  "click",
  pauseGame
);

$("#btnResume").addEventListener(
  "click",
  resumeGame
);

$("#btnQuit").addEventListener(
  "click",
  quitGame
);

$("#btnAgain").addEventListener(
  "click",
  startGame
);

$("#btnSongs2").addEventListener(
  "click",
  () => {
    stopAudio();
    showSongs();
  }
);

$("#btnSkins2").addEventListener(
  "click",
  () => {
    stopAudio();
    showSkins();
  }
);

$("#btnMenu").addEventListener(
  "click",
  () => {
    stopAudio();
    showMenu();
  }
);


/* =====================================
   INITIALISATION
   ===================================== */

updateMenu();

showMenu();

requestAnimationFrame(
  gameLoop
);

})();
