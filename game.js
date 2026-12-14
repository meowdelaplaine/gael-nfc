(() => {
'use strict';

/* =========================================================
   HERO GAME — jeu de rythme façon Guitar Hero
   Aucun fichier audio / image : tout est généré dans le code.
   3 morceaux : leur nom et leur BPM se règlent dans config.js
   ========================================================= */

/* ---------- RÉGLAGES ---------- */
const CFG = window.CONFIG || {};
const THRESHOLDS = CFG.skinThresholds || [0, 3000, 12000, 25000, 50000];
const PERFECT_WIN = 0.07;        // fenêtre "Perfect" (s)
const GOOD_WIN = 0.15;           // fenêtre "Good" (s)
const TOTAL_BARS = 34;           // 2 intro + 30 jouées + 2 outro
const PLAY_FROM = 2, PLAY_TO = 32;
const clampN = (v, a, b, d) => { v = Number(v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };

/* ---------- GÉOMÉTRIE DU CANVAS ---------- */
const W = 400, H = 720;
const TOP_Y = 90, HIT_Y = 600, BOT_Y = 700;
const TOP_W = 140, BOT_W = 340, CX = W / 2;
const P_BOT = (BOT_Y - TOP_Y) / (HIT_Y - TOP_Y);
const KEYS = { d: 0, f: 1, j: 2, k: 3 };
const KEY_LABELS = ['D', 'F', 'J', 'K'];

/* ---------- LES 3 MORCEAUX ---------- */
// Chaque morceau a son "style" : accords (4 notes = 4 colonnes), basse, batterie et densité de notes.
// kick / snare / bass = un motif de 8 croches par mesure (bass : 1 = note, 2 = note à l'octave).
// shift : décale la difficulté de départ (0 = commence doucement, 1 = commence plus dense).
const STYLES = [
  { // Morceau 1 : Am – F – C – G, rock tranquille
    chords: [[220.00, 261.63, 329.63, 440.00], [174.61, 220.00, 261.63, 349.23], [261.63, 329.63, 392.00, 523.25], [196.00, 246.94, 293.66, 392.00]],
    roots: [110.00, 87.31, 130.81, 98.00],
    kick: [1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 1, 0, 0, 0, 1, 0], bass: [1, 0, 1, 2, 1, 0, 1, 0],
    extraKick: 5, shift: 0, heavy: false, seed: 2026
  },
  { // Morceau 2 : Em – C – G – D, grosse caisse sur tous les temps
    chords: [[164.81, 196.00, 246.94, 329.63], [261.63, 329.63, 392.00, 523.25], [196.00, 246.94, 293.66, 392.00], [293.66, 369.99, 440.00, 587.33]],
    roots: [82.41, 130.81, 98.00, 146.83],
    kick: [1, 0, 1, 0, 1, 0, 1, 0], snare: [0, 0, 1, 0, 0, 0, 1, 0], bass: [1, 0, 1, 0, 1, 0, 2, 1],
    extraKick: -1, shift: 1, heavy: false, seed: 77
  },
  { // Morceau 3 : Dm – Bb – F – C, syncopé et dense
    chords: [[293.66, 349.23, 440.00, 587.33], [233.08, 293.66, 349.23, 466.16], [174.61, 220.00, 261.63, 349.23], [261.63, 329.63, 392.00, 523.25]],
    roots: [146.83, 116.54, 87.31, 130.81],
    kick: [1, 0, 0, 1, 0, 0, 1, 0], snare: [0, 0, 1, 0, 0, 0, 1, 0], bass: [1, 1, 0, 2, 1, 0, 1, 0],
    extraKick: 7, shift: 1, heavy: true, seed: 314
  }
];
const DEF_NAMES = ['Morceau 1', 'Morceau 2', 'Morceau 3'];
const DEF_BPM = [100, 120, 140];
const DEF_LEVEL = ['Facile', 'Normal', 'Difficile'];
const SONGS = STYLES.map((style, i) => {
  const c = (CFG.songs && CFG.songs[i]) || {};
  return {
    id: i, style,
    name: (c.name !== undefined && String(c.name).trim()) ? String(c.name).trim() : DEF_NAMES[i],
    bpm: clampN(c.bpm, 70, 180, DEF_BPM[i]),
    level: c.level !== undefined ? String(c.level) : DEF_LEVEL[i],
    approach: clampN(c.approach, 1.0, 3.0, 1.7)     // temps de chute d'une note (s) -> plus grand = plus lent
  };
});
let songIdx = 0;
let SPB = 0.5, STEP = 0.25, APPROACH = 1.7;           // durée d'un temps / d'une croche / chute (mis à jour par applySong)
function applySong(i) {
  songIdx = i;
  const s = SONGS[i];
  SPB = 60 / s.bpm; STEP = SPB / 2; APPROACH = s.approach;
}

/* ---------- SKINS ---------- */
const SKINS = [
  { id: 'classic',  name: 'Classique',      desc: 'Le look rock de base',       shape: 'pick',
    bg: ['#17082a', '#05030a'], lanes: ['#33dd55', '#ff4455', '#ffd23a', '#3a8dff'], accent: '#c9b6ff' },
  { id: 'neon',     name: 'Vert Néon',      desc: 'Ambiance cyber-ninja',       shape: 'circle',
    bg: ['#08301a', '#020805'], lanes: ['#b6ff00', '#5dff7a', '#00ffc8', '#7cf0ff'], accent: '#9dff00' },
  { id: 'shuriken', name: 'Shuriken',       desc: 'Des étoiles qui tournent',   shape: 'shuriken',
    bg: ['#0a2530', '#03070a'], lanes: ['#00ffd0', '#00e0ff', '#7cff6b', '#d4ff00'], accent: '#00e0ff' },
  { id: 'dragon',   name: 'Dragon Blade',   desc: 'Le souffle du dragon',       shape: 'hex',
    bg: ['#003327', '#00080c'], lanes: ['#00ff9c', '#19e6ff', '#7dff3a', '#00ffd5'], accent: '#19e6ff' },
  { id: 'gold',     name: 'Légende Dorée',  desc: 'Pour les vrais maîtres',     shape: 'diamond',
    bg: ['#3a2400', '#0a0600'], lanes: ['#ffd54a', '#ffb300', '#ffe27a', '#ff9100'], accent: '#ffd54a' }
];
SKINS.forEach((s, i) => { s.threshold = THRESHOLDS[i] !== undefined ? THRESHOLDS[i] : i * 10000; });

/* ---------- SAUVEGARDE (localStorage) ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('heroGame:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('heroGame:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
};
// Outils de test : game.html?unlock=all  /  ?unlock=secret  /  ?isis=1  /  ?isis=0  /  ?reset=1
(function () {
  const q = location.search;
  if (/[?&]reset=1/.test(q)) { ['total', 'best', 'bests', 'plays', 'skin', 'song', 'secret'].forEach(k => { try { localStorage.removeItem('heroGame:' + k); } catch (e) {} }); }
  if (/[?&]unlock=all/.test(q)) store.set('total', Math.max(store.get('total', 0), SKINS[SKINS.length - 1].threshold));
  if (/[?&]unlock=secret/.test(q)) store.set('total', Math.max(store.get('total', 0), (CFG.secretPoints || 80000) - 1));
  if (/[?&]isis=1/.test(q)) store.set('isis', 1);
  if (/[?&]isis=0/.test(q)) { try { localStorage.removeItem('heroGame:isis'); } catch (e) {} }
})();
const getTotal = () => store.get('total', 0);
const isUnlocked = s => getTotal() >= s.threshold;
function currentSkin() {
  const s = SKINS.find(k => k.id === store.get('skin', 'classic')) || SKINS[0];
  return isUnlocked(s) ? s : SKINS[0];
}
{ // dernier morceau joué (si la valeur sauvegardée est invalide → morceau 1)
  const sv = Math.floor(Number(store.get('song', 0)));
  applySong(sv >= 0 && sv < SONGS.length ? sv : 0);
}

/* ---------- ISIS : chat secret qui court sur les pistes ---------- */
const ISIS = { img: {}, ready: false, x: -80, dir: 1, p: 0.8, wait: 2, t: 0, last: 0 };
function isisLoad() {
  if (ISIS.ready || typeof isisSVG !== 'function') return;
  ['run1', 'run2'].forEach(k => {
    const im = new Image();
    im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(isisSVG(k));
    ISIS.img[k] = im;
  });
  ISIS.ready = true;
}
function drawIsis() {
  if (!store.get('isis', 0)) return;
  isisLoad(); if (!ISIS.ready) return;
  const t = performance.now(), dt = Math.min(0.05, (t - (ISIS.last || t)) / 1000); ISIS.last = t;
  const c = ISIS;
  if (c.wait > 0) { c.wait -= dt; return; }
  c.t += dt;
  c.x += c.dir * (90 + 50 * c.p) * dt;
  if ((c.dir > 0 && c.x > W + 70) || (c.dir < 0 && c.x < -70)) {
    c.dir = -c.dir; c.wait = 1.5 + Math.random() * 4; c.p = 0.55 + Math.random() * 0.5;
  }
  const im = c.img[Math.floor(c.t * 7) % 2 ? 'run1' : 'run2'];
  if (!im || !im.complete) return;
  const s = 0.5 + 0.5 * c.p, w = 72 * s;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.translate(c.x, yAt(c.p));
  if (c.dir < 0) ctx.scale(-1, 1);
  ctx.drawImage(im, -w / 2, -w * 0.93, w, w);
  ctx.restore();
}

/* ---------- DOM ---------- */
const $ = s => document.querySelector(s);
const canvas = $('#c');
canvas.width = W * 2; canvas.height = H * 2;
const ctx = canvas.getContext('2d');
ctx.scale(2, 2);
const stage = $('#stage');

function fit() {
  const wrap = $('#wrap');
  const aw = wrap.clientWidth, ah = wrap.clientHeight;
  const sc = Math.min(aw / W, ah / H);
  stage.style.width = Math.floor(W * sc) + 'px';
  stage.style.height = Math.floor(H * sc) + 'px';
  stage.style.setProperty('--s', sc.toFixed(3));
}
addEventListener('resize', fit);
fit();

function showScreen(name) {
  document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));
  const ov = $('#overlay');
  if (!name) { ov.classList.add('hidden'); return; }
  ov.classList.remove('hidden');
  $('#screen-' + name).classList.remove('hidden');
}
const fmt = n => Math.round(n).toLocaleString('fr-FR');

/* =========================================================
   AUDIO (WebAudio — tout est synthétisé)
   ========================================================= */
let ac = null, master = null, gtrBus = null, noiseBuf = null;

function initAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  ac = new AC();
  master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
  const shaper = ac.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 3); }
  shaper.curve = curve;
  gtrBus = ac.createGain(); gtrBus.gain.value = 0.9;
  gtrBus.connect(shaper); shaper.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  if (ac.state === 'suspended') ac.resume();
}
function stopAudio() {
  if (ac) { try { ac.close(); } catch (e) {} }
  ac = null; master = null; gtrBus = null; noiseBuf = null;
}
function env(g, t, a, d, vol) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function noiseSrc(t, dur) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.start(t); s.stop(t + dur); return s;
}
function kick(t) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  env(g, t, 0.002, 0.28, 0.9);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.4);
}
function snare(t) {
  const n = noiseSrc(t, 0.2), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'highpass'; f.frequency.value = 1200;
  env(g, t, 0.002, 0.14, 0.35);
  n.connect(f); f.connect(g); g.connect(master);
  const o = ac.createOscillator(), og = ac.createGain();
  o.type = 'triangle'; o.frequency.value = 190; env(og, t, 0.002, 0.08, 0.25);
  o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.15);
}
function hat(t, vol) {
  const n = noiseSrc(t, 0.08), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'highpass'; f.frequency.value = 7000;
  env(g, t, 0.002, 0.04, vol);
  n.connect(f); f.connect(g); g.connect(master);
}
function bass(freq, t, dur) {
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o.type = 'sawtooth'; o.frequency.value = freq;
  f.type = 'lowpass'; f.frequency.value = 450;
  env(g, t, 0.01, dur, 0.3);
  o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.1);
}
function pluck(freq, t, vol) {
  const f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(3500, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.4);
  [-7, 7].forEach(det => {
    const o = ac.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det;
    o.connect(f); o.start(t); o.stop(t + 0.55);
  });
  env(g, t, 0.005, 0.45, vol);
  f.connect(g); g.connect(gtrBus);
}
function missSound() {
  const t = ac.currentTime;
  const n = noiseSrc(t, 0.15), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'lowpass'; f.frequency.value = 350;
  env(g, t, 0.003, 0.1, 0.25);
  n.connect(f); f.connect(g); g.connect(master);
}

/* =========================================================
   CHART DU MORCEAU (générée, toujours identique pour un morceau)
   ========================================================= */
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function buildChart(st) {
  const r = mulberry32(st.seed);
  const out = [];
  const pools = [
    [[0, 2, 4, 6], [0, 2, 4, 6], [0, 2, 3, 4, 6]],
    [[0, 2, 3, 4, 6], [0, 2, 4, 5, 6], [0, 2, 4, 6]],
    [[0, 1, 2, 4, 5, 6], [0, 2, 3, 4, 6, 7], [0, 2, 4, 5, 6, 7]],
    [[0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 4, 5, 6], [0, 2, 3, 4, 6, 7]]
  ];
  let prev = 1;
  const mk = (bar, s, lane) => ({ time: (bar * 8 + s) * STEP, lane, freq: st.chords[bar % 4][lane], hit: false, missed: false });
  for (let bar = PLAY_FROM; bar < PLAY_TO; bar++) {
    const base = bar < 10 ? 0 : bar < 18 ? 1 : bar < 26 ? 2 : 3;
    const lvl = Math.min(3, base + st.shift);
    const pool = pools[lvl];
    const pat = pool[Math.floor(r() * pool.length)];
    pat.forEach(s => {
      let lane, guard = 0;
      do { lane = Math.floor(r() * 4); guard++; } while (lane === prev && r() < 0.8 && guard < 10);
      prev = lane;
      out.push(mk(bar, s, lane));
      if (s === 0 && ((lvl === 2 && bar % 2 === 0) || lvl === 3 || (st.heavy && lvl >= 2))) {
        out.push(mk(bar, s, (lane + 1 + Math.floor(r() * 3)) % 4));
      }
    });
  }
  out.sort((a, b) => a.time - b.time || a.lane - b.lane);
  return out;
}
function scheduleStep(i) {
  const st = SONGS[songIdx].style;
  const t = startTime + i * STEP;
  const bar = Math.floor(i / 8), s = i % 8, ch = bar % 4;
  if (st.kick[s] || (bar >= 18 && s === st.extraKick)) kick(t);
  if (st.snare[s]) snare(t);
  hat(t, s % 2 === 0 ? 0.14 : 0.08);
  if (bar >= 1 && st.bass[s]) bass(st.roots[ch] * (st.bass[s] === 2 ? 2 : 1), t, STEP * 0.9);
}

/* =========================================================
   ÉTAT DU JEU
   ========================================================= */
let state = 'menu';            // menu | playing | paused | result
let notes = [], firstActive = 0;
let startTime = 0, schedIdx = 0;
let score = 0, combo = 0, maxCombo = 0, perfects = 0, goods = 0, misses = 0;
let feedback = null, particles = [];
let viewNow = 0;
const laneFlash = [0, 0, 0, 0];
const pressed = [0, 0, 0, 0];

const songNow = () => (ac ? ac.currentTime - startTime : 0);
const mult = () => Math.min(4, 1 + Math.floor(combo / 10));

function startGame() {
  stopAudio(); initAudio();
  notes = buildChart(SONGS[songIdx].style); firstActive = 0;
  score = combo = maxCombo = perfects = goods = misses = 0;
  particles = []; feedback = null;
  pressed.fill(0); laneFlash.fill(0);
  startTime = ac.currentTime + 0.6; schedIdx = 0;
  state = 'playing';
  $('#pauseBtn').classList.remove('hidden');
  showScreen(null);
}
function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused';
  if (ac) ac.suspend();
  showScreen('pause');
}
function resumeGame() {
  if (state !== 'paused') return;
  if (ac) ac.resume();
  state = 'playing';
  showScreen(null);
}
function quitGame
