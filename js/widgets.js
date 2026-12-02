// widgets.js — Study Desk (radio, pomodoro, fortune, guestbook) + interactive polaroid notes
import { $, $$, on, emit, store, toast, burst, blip, icon, esc, reduce, pick } from './core.js';

let inited = false;

const centerOfEl = (el) => {
  if (!el) return [innerWidth / 2, innerHeight / 2];
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
const burstAt = (el, n, glyphs, a, b) => {
  try { const [x, y] = centerOfEl(el); burst(x, y, n, glyphs, a, b); } catch (e) { /* ignore */ }
};
const safeBlip = (k) => { try { blip(k); } catch (e) { /* ignore */ } };
const GLYPHS = ['✦', '♡', '✧', '☾'];

/* ───────────── Lo-Fi Radio ───────────── */
const TRACKS = [
  { name: 'Midnight C++', bpm: 66, chords: [[48, 55, 58, 63], [44, 51, 55, 60], [41, 48, 51, 56], [43, 50, 53, 59]], scale: [0, 3, 5, 7, 10] },
  { name: 'Rainy Islamabad', bpm: 58, chords: [[50, 57, 60, 64], [46, 53, 57, 62], [43, 50, 53, 58], [45, 52, 55, 61]], scale: [0, 2, 5, 7, 9] },
  { name: 'Sweet Dreams', bpm: 74, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 57, 60, 65], [48, 55, 59, 64]], scale: [0, 2, 4, 7, 9] },
];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function initRadio() {
  const card = $('.radio-card');
  if (!card) return;
  const disc = $('.vinyl-disc', card);
  const eq = $('.radio-eq', card);
  const nameEl = $('.radio-track-name', card);
  const playBtn = $('.radio-play', card);
  const nextBtn = $('.radio-next', card);
  const rainBtn = $('.radio-rain', card);
  const vol = $('.radio-vol', card);

  let cur = 0, ci = 0, playing = false, rainOn = false;
  let ctx = null, master = null, bus = null, rainGain = null, rainSrc = null, timer = null, nextT = 0;
  let volume = Number(store.get('radioVol', 45));
  if (!(volume >= 0 && volume <= 100)) volume = 45;
  if (vol) vol.value = String(volume);

  const volGain = () => Math.pow(volume / 100, 1.6) * 0.9;

  function ui() {
    if (nameEl) nameEl.textContent = TRACKS[cur].name;
    if (disc) disc.classList.toggle('playing', playing);
    if (eq) eq.classList.toggle('playing', playing);
    card.classList.toggle('is-playing', playing);
    if (playBtn) {
      playBtn.textContent = playing ? '❚❚ pause' : '▶ play';
      playBtn.setAttribute('aria-pressed', String(playing));
    }
    if (rainBtn) {
      rainBtn.textContent = rainOn ? 'rain: on' : 'rain: off';
      rainBtn.setAttribute('aria-pressed', String(rainOn));
    }
  }

  function pinkBuffer(c) {
    const len = c.sampleRate * 2;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    return buf;
  }

  function note(t, m, dur, vel, type) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator();
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type || 'triangle'; o2.type = 'sine';
    const fr = mtof(m);
    o.frequency.value = fr; o2.frequency.value = fr; o2.detune.value = 7;
    f.type = 'lowpass'; f.frequency.value = 1300; f.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(bus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  function playBar(T, t, bar) {
    const ch = T.chords[ci % T.chords.length];
    ch.forEach((m, i) => note(t + i * 0.035, m, bar * 1.1, 0.07));
    note(t, ch[0] - 12, bar * 0.95, 0.14, 'sine');
    const beat = bar / 4;
    const root = ch[0] + 12;
    for (let i = 0; i < 4; i++) {
      if (Math.random() < 0.5) {
        const m = root + pick(T.scale) + (Math.random() < 0.3 ? 12 : 0);
        note(t + i * beat + (Math.random() < 0.4 ? beat / 2 : 0), m, 1.3, 0.045);
      }
    }
  }

  function tick() {
    if (!ctx || !playing) return;
    const T = TRACKS[cur], bar = (60 / T.bpm) * 4;
    while (nextT < ctx.currentTime + 1.2) {
      playBar(T, nextT, bar);
      nextT += bar; ci = (ci + 1) % T.chords.length;
    }
  }

  function setRain() {
    if (!rainGain || !ctx) return;
    rainGain.gain.setTargetAtTime(rainOn ? 0.5 : 0, ctx.currentTime, 0.25);
  }

  function startSession() {
    bus = ctx.createGain(); bus.gain.value = 1; bus.connect(master);
    rainGain = ctx.createGain(); rainGain.gain.value = 0; rainGain.connect(bus);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 280;
    rainSrc = ctx.createBufferSource(); rainSrc.buffer = pinkBuffer(ctx); rainSrc.loop = true;
    rainSrc.connect(hp); hp.connect(lp); lp.connect(rainGain);
    rainSrc.start();
    setRain();
    ci = 0; nextT = ctx.currentTime + 0.1;
    tick(); timer = setInterval(tick, 250);
  }

  function endSession() {
    clearInterval(timer); timer = null;
    const b = bus, rs = rainSrc;
    bus = null; rainSrc = null; rainGain = null;
    if (b && ctx) {
      b.gain.cancelScheduledValues(ctx.currentTime);
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      setTimeout(() => { try { if (rs) rs.stop(); b.disconnect(); } catch (e) { /* ignore */ } }, 600);
    }
  }

  async function play() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { toast('no audio support here :('); return; }
    try {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = volGain(); master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') await ctx.resume();
    } catch (e) { toast('could not start audio'); return; }
    if (playing) return;
    playing = true;
    startSession();
    ui();
  }

  function pause() {
    if (!playing) return;
    playing = false;
    endSession();
    ui();
  }

  function toggle() { playing ? pause() : play(); }

  function next() {
    cur = (cur + 1) % TRACKS.length;
    ci = 0;
    if (playing && ctx) {
      endSession();
      startSession();
    }
    ui();
    safeBlip('click');
  }

  on(playBtn, 'click', toggle);
  on(nextBtn, 'click', next);
  on(rainBtn, 'click', () => { rainOn = !rainOn; setRain(); ui(); safeBlip('click'); });
  on(vol, 'input', () => {
    volume = Number(vol.value) || 0;
    store.set('radioVol', volume);
    if (master && ctx) master.gain.setTargetAtTime(volGain(), ctx.currentTime, 0.03);
  });
  on('radio-toggle', toggle);
  ui();
}

/* ───────────── Pomodoro ───────────── */
function initPomo() {
  const card = $('.pomo-card');
  if (!card) return;
  const modeBtns = $$('.pomo-mode', card);
  const timeEl = $('.pomo-time', card);
  const statusEl = $('.pomo-status', card);
  const startBtn = $('.pomo-start', card);
  const resetBtn = $('.pomo-reset', card);
  const LEN = { focus: 25 * 60, break: 5 * 60 };
  const IDLE = { focus: 'ready to lock in ✦', break: 'pookie break time ♡' };
  const RUN = { focus: 'locked in. no doomscrolling ☾', break: 'sip water, stretch, be soft ♡' };

  let mode = 'focus', left = LEN.focus, running = false, endAt = 0, iv = null;

  const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');

  function render() {
    if (timeEl) timeEl.textContent = fmt(left);
    if (statusEl) statusEl.textContent = running ? RUN[mode] : (left === LEN[mode] ? IDLE[mode] : 'paused… breathe ♡');
    if (startBtn) {
      startBtn.textContent = running ? 'pause' : (left === LEN[mode] ? 'start' : 'resume');
      startBtn.setAttribute('aria-pressed', String(running));
    }
    modeBtns.forEach((b) => {
      const on_ = b.dataset.mode === mode;
      b.classList.toggle('active', on_);
      b.setAttribute('aria-pressed', String(on_));
    });
    card.classList.toggle('is-running', running);
    card.dataset.mode = mode;
    if (running) document.title = fmt(left) + ' · ' + (mode === 'focus' ? 'focus' : 'break');
  }

  const origTitle = document.title;
  function stop() { running = false; clearInterval(iv); iv = null; document.title = origTitle; }

  function finish() {
    stop();
    safeBlip('win');
    burstAt(timeEl || card, reduce ? 6 : 18, GLYPHS, 60, 160);
    if (mode === 'focus') toast('focus session done! take a pookie break ♡');
    else toast('break over. back to it, future grad ✦');
    setMode(mode === 'focus' ? 'break' : 'focus');
  }

  function tick() {
    left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    if (left <= 0) { left = 0; finish(); return; }
    render();
  }

  function start() {
    if (running) return;
    running = true;
    endAt = Date.now() + left * 1000;
    iv = setInterval(tick, 250);
    safeBlip('click');
    render();
  }

  function pausePomo() { if (!running) return; tick(); stop(); render(); }

  function setMode(m) {
    stop();
    mode = m === 'break' ? 'break' : 'focus';
    left = LEN[mode];
    render();
  }

  modeBtns.forEach((b) => on(b, 'click', () => { setMode(b.dataset.mode); safeBlip('click'); }));
  on(startBtn, 'click', () => (running ? pausePomo() : start()));
  on(resetBtn, 'click', () => { stop(); left = LEN[mode]; render(); safeBlip('click'); });
  render();
}

/* ───────────── Fortune ───────────── */
const FORTUNES = [
  'a segfault is just your code asking for a hug. add a null check.',
  'you will find the bug today. it will be a missing semicolon. you will not speak of it.',
  'the rain outside is perfect debugging weather. stay in.',
  'your future self is proud you did the assignment before 3am. (this time.)',
  'a cute kuromi sticker will appear when you need it most.',
  'stack overflow has the answer. it is from 2013. it still works.',
  'drink water. then push to main. in that order.',
  'someone in your group project will finally reply. believe in miracles.',
  'the compiler is not mad, just disappointed. fix the warnings anyway.',
  'you are one coffee and one clean refactor away from greatness.',
  'semester 01 is hard. you are harder. also softer. both are true.',
  'tonight: no new tabs. only one tab. ok maybe three.',
  'your code will compile on the first try. (it will not. but the vibes are right.)',
  'be the pointer that never dangles. be the girl that never doubts.',
  'a late-night idea is coming. write it down before the moon takes it back.',
];

function initFortune() {
  const card = $('.fortune-card');
  if (!card) return;
  const stage = $('.fortune-stage', card);
  const text = $('.fortune-text', card);
  const btn = $('.fortune-draw', card);
  if (!btn || !text) return;
  let last = -1, busy = false;

  on(btn, 'click', () => {
    if (busy) return;
    busy = true;
    let i;
    do { i = Math.floor(Math.random() * FORTUNES.length); } while (i === last && FORTUNES.length > 1);
    last = i;
    const el = stage || card;
    el.classList.remove('revealed');
    el.classList.add('flipping');
    safeBlip('pop');
    const reveal = () => {
      text.textContent = FORTUNES[i];
      el.classList.remove('flipping');
      el.classList.add('revealed');
      burstAt(el, reduce ? 6 : 16, GLYPHS, 50, 150);
      emit('fortune-drawn', { text: FORTUNES[i], index: i });
      busy = false;
    };
    if (reduce) reveal(); else setTimeout(reveal, 320);
  });
}

/* ───────────── Guestbook ───────────── */
const STAMPS = ['heart', 'bow', 'skull', 'star', 'moon', 'bat'];
const SEED = [
  { name: 'Kuromi', msg: 'good luck on the finals, loser. (i believe in you.)', stamp: 'skull', c: 0, tilt: -3 },
  { name: 'Semester 01 Self', msg: 'i was terrified and it turned out fine. keep going.', stamp: 'heart', c: 1, tilt: 2.5 },
  { name: 'Future CS Grad Aiman', msg: 'the degree is worth it. also, hydrate.', stamp: 'star', c: 2, tilt: -1.5 },
  { name: 'Islamabad Rain', msg: 'pitter patter. stay in and code, i got you.', stamp: 'moon', c: 3, tilt: 3 },
];

function initGuestbook() {
  const wall = $('.guestbook-wall');
  if (!wall) return;
  const form = $('.gb-form', wall);
  const board = $('.gb-board', wall);
  const nameIn = $('.gb-name', wall);
  const msgIn = $('.gb-msg', wall);
  const stampBtns = $$('.gb-stamps [data-stamp], .gb-stamps button', wall);
  if (!board) return;

  let saved = store.get('guestbook', []);
  if (!Array.isArray(saved)) saved = [];
  let stamp = 'heart';

  const noteHTML = (n, isNew) =>
    '<article class="gb-note c' + ((n.c | 0) % 6) + (isNew ? ' gb-new' : '') + '" style="--tilt:' + (Number(n.tilt) || 0) + 'deg">' +
    '<span class="gb-stamp">' + icon(STAMPS.includes(n.stamp) ? n.stamp : 'heart') + '</span>' +
    '<p class="gb-msg-text">' + esc(n.msg) + '</p>' +
    '<footer class="gb-from">— ' + esc(n.name) + '</footer></article>';

  function renderBoard(newTs) {
    const all = saved.slice().reverse().concat(SEED);
    board.innerHTML = all.map((n) => noteHTML(n, newTs && n.ts === newTs)).join('');
  }

  function setStamp(s) {
    stamp = s;
    stampBtns.forEach((b) => {
      const a = (b.dataset.stamp || '') === s;
      b.classList.toggle('active', a);
      b.setAttribute('aria-pressed', String(a));
    });
  }

  stampBtns.forEach((b) => {
    const s = b.dataset.stamp;
    if (!s) return;
    if (!b.innerHTML.trim()) b.innerHTML = icon(s);
    if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', s + ' stamp');
    b.setAttribute('type', 'button');
    on(b, 'click', () => { setStamp(s); safeBlip('click'); });
  });
  setStamp(stamp);

  on(form, 'submit', (e) => {
    e.preventDefault();
    const msg = ((msgIn && msgIn.value) || '').trim().slice(0, 140);
    const name = (((nameIn && nameIn.value) || '').trim() || 'anon pookie').slice(0, 24);
    if (!msg) { toast('write a little something first ♡'); if (msgIn) msgIn.focus(); return; }
    const n = { name, msg, stamp, c: Math.floor(Math.random() * 6), tilt: Math.round((Math.random() * 7 - 3.5) * 10) / 10, ts: Date.now() };
    saved.push(n);
    if (saved.length > 40) saved = saved.slice(-40);
    store.set('guestbook', saved);
    renderBoard(n.ts);
    if (msgIn) msgIn.value = '';
    safeBlip('pop');
    burstAt(board, reduce ? 6 : 14, GLYPHS, 50, 150);
    toast('signed! thanks for the love ♡');
    emit('guestbook-signed', n);
  });

  renderBoard();
}

/* ───────────── Polaroid notes ───────────── */
function initPolaroids() {
  const items = $$('#loves li.polaroid[data-note]');
  if (!items.length) return;
  const closeAll = (except) => items.forEach((li) => { if (li !== except) setOpen(li, false); });

  function setOpen(li, open) {
    const note = li._note;
    li.classList.toggle('noted', open);
    if (note) { note.classList.toggle('show', open); note.setAttribute('aria-hidden', String(!open)); }
    const btn = $('.polaroid-btn', li);
    if (btn) btn.setAttribute('aria-expanded', String(open));
  }

  items.forEach((li) => {
    const note = document.createElement('div');
    note.className = 'polaroid-note';
    note.setAttribute('role', 'note');
    note.setAttribute('aria-hidden', 'true');
    note.textContent = li.dataset.note;
    li.appendChild(note);
    li._note = note;
    const btn = $('.polaroid-btn', li);
    if (btn) btn.setAttribute('aria-expanded', 'false');
    on(li, 'click', () => {
      const open = !li.classList.contains('noted');
      closeAll(li);
      setOpen(li, open);
      if (open) { safeBlip('pop'); burstAt(li, reduce ? 4 : 10, GLYPHS, 40, 120); }
    });
  });
  on(document, 'keydown', (e) => { if (e.key === 'Escape') closeAll(null); });
}

/* ───────────── init ───────────── */
export function initWidgets() {
  if (inited) return;
  inited = true;
  const steps = [initRadio, initPomo, initFortune, initGuestbook, initPolaroids];
  steps.forEach((fn) => { try { fn(); } catch (e) { console.warn('[widgets]', fn.name, e); } });
}
