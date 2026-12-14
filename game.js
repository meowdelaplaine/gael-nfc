(() => {
'use strict';

/* =========================================================
   HERO GAME — jeu de rythme façon Guitar Hero
   Aucun fichier audio / image : tout est généré dans le code.
   ========================================================= */

/* ---------- RÉGLAGES ---------- */
const CFG = window.CONFIG || {};
const THRESHOLDS = CFG.skinThresholds || [0, 3000, 12000, 25000, 50000];
const BPM = 120;                 // tempo de la chanson
const SPB = 60 / BPM;            // durée d'un temps (s)
const STEP = SPB / 2;            // durée d'une croche (s)
const APPROACH = 1.7;            // temps de chute d'une note (s) -> plus grand = plus lent
const PERFECT_WIN = 0.07;        // fenêtre "Perfect" (s)
const GOOD_WIN = 0.15;           // fenêtre "Good" (s)
const TOTAL_BARS = 34;           // 2 intro + 30 jouées + 2 outro
const PLAY_FROM = 2, PLAY_TO = 32;

/* ---------- GÉOMÉTRIE DU CANVAS ---------- */
const W = 400, H = 720;
const TOP_Y = 90, HIT_Y = 600, BOT_Y = 700;
const TOP_W = 140, BOT_W = 340, CX = W / 2;
const P_BOT = (BOT_Y - TOP_Y) / (HIT_Y - TOP_Y);
const KEYS = { d: 0, f: 1, j: 2, k: 3 };
const KEY_LABELS = ['D', 'F', 'J', 'K'];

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
// Outils de test : game.html?unlock=all  /  game.html?reset=1
(function () {
  const q = location.search;
  if (/[?&]reset=1/.test(q)) { ['total', 'best', 'plays', 'skin'].forEach(k => { try { localStorage.removeItem('heroGame:' + k); } catch (e) {} }); }
  if (/[?&]unlock=all/.test(q)) store.set('total', Math.max(store.get('total', 0), SKINS[SKINS.length - 1].threshold));
})();
const getTotal = () => store.get('total', 0);
const isUnlocked = s => getTotal() >= s.threshold;
function currentSkin() {
  const s = SKINS.find(k => k.id === store.get('skin', 'classic')) || SKINS[0];
  return isUnlocked(s) ? s : SKINS[0];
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
   CHANSON + CHART (générée, toujours identique)
   ========================================================= */
const CHORDS = [
  [220.00, 261.63, 329.63, 440.00],   // Am
  [174.61, 220.00, 261.63, 349.23],   // F
  [261.63, 329.63, 392.00, 523.25],   // C
  [196.00, 246.94, 293.66, 392.00]    // G
];
const ROOTS = [110.00, 87.31, 130.81, 98.00];

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function buildChart() {
  const r = mulberry32(2026);
  const out = [];
  const pools = [
    [[0, 2, 4, 6], [0, 2, 4, 6], [0, 2, 3, 4, 6]],
    [[0, 2, 3, 4, 6], [0, 2, 4, 5, 6], [0, 2, 4, 6]],
    [[0, 1, 2, 4, 5, 6], [0, 2, 3, 4, 6, 7], [0, 2, 4, 5, 6, 7]],
    [[0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 4, 5, 6], [0, 2, 3, 4, 6, 7]]
  ];
  let prev = 1;
  const mk = (bar, s, lane) => ({ time: (bar * 8 + s) * STEP, lane, freq: CHORDS[bar % 4][lane], hit: false, missed: false });
  for (let bar = PLAY_FROM; bar < PLAY_TO; bar++) {
    const lvl = bar < 10 ? 0 : bar < 18 ? 1 : bar < 26 ? 2 : 3;
    const pool = pools[lvl];
    const pat = pool[Math.floor(r() * pool.length)];
    pat.forEach(s => {
      let lane, guard = 0;
      do { lane = Math.floor(r() * 4); guard++; } while (lane === prev && r() < 0.8 && guard < 10);
      prev = lane;
      out.push(mk(bar, s, lane));
      if (s === 0 && ((lvl === 2 && bar % 2 === 0) || lvl === 3)) {
        out.push(mk(bar, s, (lane + 1 + Math.floor(r() * 3)) % 4));
      }
    });
  }
  out.sort((a, b) => a.time - b.time || a.lane - b.lane);
  return out;
}
function scheduleStep(i) {
  const t = startTime + i * STEP;
  const bar = Math.floor(i / 8), s = i % 8, ch = bar % 4;
  if (s === 0 || s === 4 || (bar >= 18 && s === 5)) kick(t);
  if (s === 2 || s === 6) snare(t);
  hat(t, s % 2 === 0 ? 0.14 : 0.08);
  if (bar >= 1 && (s === 0 || s === 2 || s === 3 || s === 4 || s === 6)) {
    bass(ROOTS[ch] * (s === 3 ? 2 : 1), t, STEP * 0.9);
  }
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
  notes = buildChart(); firstActive = 0;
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
function quitGame() {
  stopAudio();
  state = 'menu';
  $('#pauseBtn').classList.add('hidden');
  refreshMenu(); showScreen('menu');
}

function setFeedback(text, color) { feedback = { text, color, t: performance.now() }; }
function spawnParticles(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 160;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.5 + Math.random() * 0.3, max: 0.8, color });
  }
}

function press(lane) {
  if (state !== 'playing') return;
  pressed[lane]++; laneFlash[lane] = 1;
  const now = songNow();
  let best = null, bestD = 9;
  for (let i = firstActive; i < notes.length; i++) {
    const n = notes[i];
    if (n.time - now > GOOD_WIN) break;
    if (n.hit || n.missed || n.lane !== lane) continue;
    const d = Math.abs(n.time - now);
    if (d <= GOOD_WIN && d < bestD) { best = n; bestD = d; }
  }
  if (!best) return;
  best.hit = true;
  const perfect = bestD <= PERFECT_WIN;
  const pts = (perfect ? 100 : 50) * mult();
  score += pts; combo++; maxCombo = Math.max(maxCombo, combo);
  if (perfect) perfects++; else goods++;
  pluck(best.freq, ac.currentTime, 0.3);
  spawnParticles(laneX(lane, 1), HIT_Y, currentSkin().lanes[lane]);
  setFeedback(perfect ? 'PERFECT' : 'GOOD', perfect ? '#ffffff' : '#9dff00');
}
function release(lane) { pressed[lane] = Math.max(0, pressed[lane] - 1); }

function update(dt) {
  const now = songNow();
  // scheduler audio (lookahead 0.3 s)
  while (schedIdx < TOTAL_BARS * 8 && startTime + schedIdx * STEP < ac.currentTime + 0.3) scheduleStep(schedIdx++);
  // notes ratées
  for (let i = firstActive; i < notes.length; i++) {
    const n = notes[i];
    if (n.time > now) break;
    if (!n.hit && !n.missed && now - n.time > GOOD_WIN) {
      n.missed = true; misses++; combo = 0;
      setFeedback('MISS', '#ff5566'); missSound();
    }
  }
  while (firstActive < notes.length && (notes[firstActive].hit || notes[firstActive].missed)) firstActive++;
  // effets
  for (let l = 0; l < 4; l++) laneFlash[l] = Math.max(0, laneFlash[l] - dt * 4);
  particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; });
  particles = particles.filter(p => p.life > 0);
  // fin
  const last = notes.length ? notes[notes.length - 1].time : 0;
  if (now > last + 1.6) finish();
}

function finish() {
  state = 'result';
  $('#pauseBtn').classList.add('hidden');
  const total = notes.length || 1;
  const acc = (perfects + goods * 0.6) / total * 100;
  const grade = acc >= 95 ? 'S' : acc >= 85 ? 'A' : acc >= 70 ? 'B' : acc >= 50 ? 'C' : 'D';

  const before = getTotal(), after = before + score;
  store.set('total', after);
  store.set('plays', store.get('plays', 0) + 1);
  if (score > store.get('best', 0)) store.set('best', score);
  const newly = SKINS.filter(s => s.threshold > before && s.threshold <= after);
  if (newly.length) store.set('skin', newly[newly.length - 1].id);

  $('#resGrade').textContent = grade;
  $('#resScore').textContent = fmt(score);
  $('#resAcc').textContent = acc.toFixed(0) + '%';
  $('#resCombo').textContent = maxCombo;
  $('#resDetail').textContent = perfects + ' / ' + goods + ' / ' + misses;
  const u = $('#resUnlock');
  if (newly.length) {
    u.textContent = '🔓 Skin débloqué : ' + newly.map(s => s.name).join(', ') + ' !';
    u.classList.remove('hidden');
  } else u.classList.add('hidden');
  $('#resNext').textContent = nextText();
  refreshMenu();
  showScreen('result');
}

/* =========================================================
   MENU / SKINS
   ========================================================= */
function nextText() {
  const total = getTotal();
  const nxt = SKINS.find(s => s.threshold > total);
  return nxt ? 'Prochain skin : ' + nxt.name + ' (' + fmt(total) + ' / ' + fmt(nxt.threshold) + ' pts)'
             : '🏆 Tous les skins sont débloqués !';
}
function refreshMenu() {
  const total = getTotal();
  $('#totalXp').textContent = '⭐ ' + fmt(total) + ' pts';
  $('#menuNext').textContent = nextText();
  const nxt = SKINS.find(s => s.threshold > total);
  let pct = 100;
  if (nxt) {
    const prevT = SKINS.filter(s => s.threshold <= total).pop().threshold;
    pct = (total - prevT) / (nxt.threshold - prevT) * 100;
  }
  $('#menuBar').style.width = Math.max(2, Math.min(100, pct)) + '%';
}
function renderSkins() {
  const grid = $('#skinGrid');
  grid.innerHTML = '';
  const sel = currentSkin().id;
  SKINS.forEach(s => {
    const un = isUnlocked(s);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'skin' + (un ? '' : ' locked') + (un && s.id === sel ? ' selected' : '');
    const cv = document.createElement('canvas');
    cv.width = 320; cv.height = 88;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 88);
    g.addColorStop(0, s.bg[0]); g.addColorStop(1, s.bg[1]);
    c.fillStyle = g; c.fillRect(0, 0, 320, 88);
    for (let i = 0; i < 4; i++) drawNote(c, s.shape, 50 + i * 73, 44, 22, s.lanes[i], 0.6, 1);
    const name = document.createElement('b'); name.textContent = s.name;
    const sm = document.createElement('small');
    sm.textContent = un ? (s.id === sel ? '✔ Équipé' : s.desc) : '🔒 ' + fmt(s.threshold) + ' pts';
    b.appendChild(cv); b.appendChild(name); b.appendChild(sm);
    if (un) b.addEventListener('click', () => { store.set('skin', s.id); renderSkins(); });
    grid.appendChild(b);
  });
}

/* =========================================================
   DESSIN
   ========================================================= */
const wAt = p => TOP_W + (BOT_W - TOP_W) * p;
const yAt = p => TOP_Y + (HIT_Y - TOP_Y) * p;
const laneX = (lane, p) => CX + ((lane + 0.5) / 4 - 0.5) * wAt(p);
const edgeX = (i, p) => CX + (i / 4 - 0.5) * wAt(p);

function drawNote(c, shape, x, y, r, color, t, alpha) {
  c.save();
  c.translate(x, y);
  c.globalAlpha = alpha;
  c.shadowColor = color; c.shadowBlur = r * 0.8;
  c.fillStyle = color; c.strokeStyle = '#ffffff';
  c.lineWidth = Math.max(1, r * 0.12);
  switch (shape) {
    case 'pick':
      c.beginPath();
      c.moveTo(-r, -r * 0.75);
      c.quadraticCurveTo(0, -r * 1.15, r, -r * 0.75);
      c.quadraticCurveTo(r * 0.95, r * 0.5, 0, r * 1.15);
      c.quadraticCurveTo(-r * 0.95, r * 0.5, -r, -r * 0.75);
      c.closePath(); c.fill(); c.stroke();
      break;
    case 'circle':
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.shadowBlur = 0; c.globalAlpha = alpha * 0.55; c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(0, 0, r * 0.4, 0, Math.PI * 2); c.fill();
      break;
    case 'shuriken':
      c.rotate(t * 3);
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 === 0 ? r * 1.25 : r * 0.4;
        if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath(); c.fill(); c.stroke();
      c.shadowBlur = 0; c.fillStyle = '#04120c';
      c.beginPath(); c.arc(0, 0, r * 0.2, 0, Math.PI * 2); c.fill();
      break;
    case 'hex':
      for (let k = 0; k < 2; k++) {
        const rr = k === 0 ? r * 1.1 : r * 0.55;
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3 - Math.PI / 2;
          if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        c.closePath();
        if (k === 0) { c.fill(); c.stroke(); } else { c.shadowBlur = 0; c.stroke(); }
      }
      break;
    case 'diamond':
      c.beginPath();
      c.moveTo(0, -r * 1.25); c.lineTo(r, 0); c.lineTo(0, r * 1.25); c.lineTo(-r, 0);
      c.closePath(); c.fill(); c.stroke();
      c.shadowBlur = 0; c.globalAlpha = alpha * 0.6; c.fillStyle = '#ffffff';
      c.beginPath(); c.moveTo(0, -r * 0.8); c.lineTo(r * 0.35, 0); c.lineTo(0, r * 0.1); c.lineTo(-r * 0.35, 0); c.closePath(); c.fill();
      break;
  }
  c.restore();
}

function render() {
  const sk = currentSkin();
  const playing = state === 'playing' || state === 'paused';
  if (state === 'playing') viewNow = songNow();
  else if (!playing) viewNow = performance.now() / 1000;
  const now = viewNow;

  // fond
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sk.bg[0]); g.addColorStop(1, sk.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const pulse = 0.12 + 0.05 * Math.sin(now * 2 * Math.PI / SPB);
  const rg = ctx.createRadialGradient(CX, TOP_Y, 10, CX, TOP_Y, 380);
  rg.addColorStop(0, sk.accent); rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = pulse; ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;

  // piste
  ctx.beginPath();
  ctx.moveTo(edgeX(0, 0), yAt(0)); ctx.lineTo(edgeX(4, 0), yAt(0));
  ctx.lineTo(edgeX(4, P_BOT), BOT_Y); ctx.lineTo(edgeX(0, P_BOT), BOT_Y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  ctx.strokeStyle = sk.accent; ctx.lineWidth = 2; ctx.globalAlpha = 0.7; ctx.stroke(); ctx.globalAlpha = 1;

  // séparateurs de colonnes
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(edgeX(i, 0), TOP_Y); ctx.lineTo(edgeX(i, P_BOT), BOT_Y); ctx.stroke();
  }
  // lignes de temps
  for (let k = Math.ceil(now / SPB); k * SPB - now < APPROACH; k++) {
    const p = 1 - (k * SPB - now) / APPROACH;
    if (p < 0) continue;
    const y = yAt(p);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.05 + 0.2 * p) + ')';
    ctx.lineWidth = k % 4 === 0 ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(edgeX(0, p), y); ctx.lineTo(edgeX(4, p), y); ctx.stroke();
  }
  // flash des colonnes
  for (let l = 0; l < 4; l++) {
    const a = Math.max(laneFlash[l] * 0.35, pressed[l] > 0 ? 0.18 : 0);
    if (a <= 0) continue;
    ctx.beginPath();
    ctx.moveTo(edgeX(l, 0.5), yAt(0.5)); ctx.lineTo(edgeX(l + 1, 0.5), yAt(0.5));
    ctx.lineTo(edgeX(l + 1, 1.08), yAt(1.08)); ctx.lineTo(edgeX(l, 1.08), yAt(1.08));
    ctx.closePath();
    ctx.globalAlpha = a; ctx.fillStyle = sk.lanes[l]; ctx.fill(); ctx.globalAlpha = 1;
  }

  // notes (les plus proches dessinées en dernier)
  if (state === 'playing' || state === 'paused') {
    const vis = [];
    for (let i = firstActive; i < notes.length; i++) {
      const n = notes[i];
      if (n.time - now > APPROACH) break;
      if (n.hit) continue;
      const p = 1 - (n.time - now) / APPROACH;
      if (p > 1.22) continue;
      vis.push({ n, p });
    }
    for (let i = vis.length - 1; i >= 0; i--) {
      const { n, p } = vis[i];
      const s = 0.45 + 0.55 * p;
      const al = Math.min(1, p * 5) * (n.missed ? 0.3 : 1);
      drawNote(ctx, sk.shape, laneX(n.lane, p), yAt(p), 22 * s, sk.lanes[n.lane], now, al);
    }
  }

  // cibles
  for (let l = 0; l < 4; l++) {
    const x = laneX(l, 1);
    ctx.save();
    ctx.lineWidth = 3; ctx.strokeStyle = sk.lanes[l];
    ctx.shadowColor = sk.lanes[l]; ctx.shadowBlur = pressed[l] > 0 ? 18 : 6;
    ctx.beginPath(); ctx.arc(x, HIT_Y, 25, 0, Math.PI * 2); ctx.stroke();
    if (pressed[l] > 0 || laneFlash[l] > 0.4) {
      ctx.globalAlpha = 0.5; ctx.fillStyle = sk.lanes[l]; ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(KEY_LABELS[l], x, HIT_Y + 48);
  }

  // particules
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;

  // HUD
  if (playing) {
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(fmt(score), 16, 34);
    ctx.textAlign = 'right'; ctx.fillStyle = sk.accent;
    ctx.fillText('×' + mult(), W - 16, 34);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(combo > 1 ? combo + ' COMBO' : '', CX, 32);
    const last = notes.length ? notes[notes.length - 1].time + 1.6 : 1;
    const prog = Math.max(0, Math.min(1, now / last));
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(16, 50, W - 32, 5);
    ctx.fillStyle = sk.accent; ctx.fillRect(16, 50, (W - 32) * prog, 5);

    if (now < 3.5 && state === 'playing') {
      ctx.globalAlpha = Math.max(0, Math.min(1, (3.5 - now) / 1));
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 28px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Prépare-toi…', CX, 300);
      ctx.globalAlpha = 1;
    }
    if (feedback) {
      const age = (performance.now() - feedback.t) / 1000;
      if (age < 0.6) {
        ctx.globalAlpha = 1 - age / 0.6;
        ctx.fillStyle = feedback.color;
        ctx.font = 'bold ' + (26 + 6 * (1 - age / 0.6)) + 'px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(feedback.text, CX, HIT_Y - 90 - age * 20);
        ctx.globalAlpha = 1;
      }
    }
  }
}

/* =========================================================
   BOUCLE + ENTRÉES
   ========================================================= */
let last = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
  if (state === 'playing' && ac) update(dt);
  render();
  requestAnimationFrame(loop);
}

// Clavier
addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k in KEYS) { press(KEYS[k]); return; }
  if (k === 'escape' || k === 'p') { state === 'playing' ? pauseGame() : resumeGame(); }
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (k in KEYS) release(KEYS[k]);
});

// Tactile / souris (multi-touch OK)
const active = new Map();
function laneFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * W;
  const left = CX - BOT_W / 2;
  return Math.max(0, Math.min(3, Math.floor((x - left) / (BOT_W / 4))));
}
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  const lane = laneFromEvent(e);
  active.set(e.pointerId, lane);
  press(lane);
});
const up = e => {
  if (active.has(e.pointerId)) { release(active.get(e.pointerId)); active.delete(e.pointerId); }
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('contextmenu', e => e.preventDefault());

// Pause auto si l'onglet est masqué
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

// Boutons
$('#btnPlay').addEventListener('click', startGame);
$('#btnAgain').addEventListener('click', startGame);
$('#btnSkins').addEventListener('click', () => { renderSkins(); showScreen('skins'); });
$('#btnSkins2').addEventListener('click', () => { renderSkins(); showScreen('skins'); });
$('#btnSkinsBack').addEventListener('click', () => { refreshMenu(); showScreen('menu'); });
$('#btnMenu').addEventListener('click', () => { refreshMenu(); showScreen('menu'); });
$('#pauseBtn').addEventListener('click', pauseGame);
$('#btnResume').addEventListener('click', resumeGame);
$('#btnQuit').addEventListener('click', quitGame);

refreshMenu();
showScreen('menu');
requestAnimationFrame(loop);

})();
