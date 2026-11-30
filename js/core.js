/* core.js — helpers, the one ticker, layout cache, particle pool, toast, store, bus, sound ♡ */

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const PINK = '#ff9acb', LAV = '#d7a7ff', PLUM = '#a75ce0';

/* ---------- custom icons: :name: tokens in strings render as <i class="ico ico-name"> (see css/icons.css) ---------- */
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const icon = n => `<i class="ico ico-${n}" aria-hidden="true"></i>`;
export const rich = s => esc(s).replace(/:([a-z]+):/g, (m, n) => (ICON_NAMES.has(n) ? icon(n) : m));
const ICON_NAMES = new Set(('bow skull heart lheart sheart bat moon laptop book books plead game pen mute sound strawberry lock teacher trophy party cake onigiri star sun cloud idcard xray owl shh mouse camera ruler boom letter mail dance paw medal run grad birthday globe timer alarm keyboard').split(' '));

const q = new URLSearchParams(location.search);
/* ?reduce forces reduced-motion mode, ?nogl forces the CSS hero (handy for testing) */
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('reduce');
export const noGL = q.has('nogl');
export const fine = matchMedia('(pointer: fine)').matches;
/* cached: reading innerWidth inside the ticker can force a synchronous layout */
let isMobile = innerWidth < 750;
addEventListener('resize', () => { isMobile = innerWidth < 750; });
export const mobile = () => isMobile;
if (reduce) document.documentElement.classList.add('calm');

/* ---------- tiny event bus ---------- */
const handlers = {};
export const on = (name, fn) => (handlers[name] ??= []).push(fn);
export const emit = (name, data) => (handlers[name] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } });

/* ---------- safe localStorage ---------- */
export const store = {
    get(k, d) {
        try { const v = localStorage.getItem('aiman:' + k); return v == null ? d : JSON.parse(v); }
        catch { return d; }
    },
    set(k, v) { try { localStorage.setItem('aiman:' + k, JSON.stringify(v)); } catch { /* private mode, fine */ } }
};

/* ---------- shared pointer + scroll state ---------- */
export const ptr = { x: innerWidth / 2, y: innerHeight / 2, nx: 0.5, ny: 0.5, sx: 0.5, sy: 0.5, last: performance.now(), down: false };
export const scr = { y: scrollY, vel: 0, vh: innerHeight, vw: innerWidth, max: 1, p: 0 };

addEventListener('pointermove', e => {
    ptr.x = e.clientX; ptr.y = e.clientY;
    ptr.nx = e.clientX / innerWidth; ptr.ny = e.clientY / innerHeight;
    ptr.last = performance.now();
}, { passive: true });

/* ---------- layout cache: doc-space rects, refreshed on resize/load, never per frame ---------- */
const tracked = new Map();
function measureEl(el) {
    const r = el.getBoundingClientRect();
    return { top: r.top + scrollY, left: r.left + scrollX, w: r.width, h: r.height };
}
export function track(el) {
    if (!el) return { top: 0, left: 0, w: 0, h: 0 };
    if (!tracked.has(el)) tracked.set(el, measureEl(el));
    return tracked.get(el);
}
/* viewport-relative top of a tracked element, from cache */
export const vTop = el => track(el).top - scr.y;
let measureQueued = false;
export function remeasure() {
    if (measureQueued) return;
    measureQueued = true;
    requestAnimationFrame(() => {
        measureQueued = false;
        scr.vh = innerHeight; scr.vw = innerWidth;
        scr.max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
        for (const [el, o] of tracked) Object.assign(o, measureEl(el));
        emit('layout');
    });
}
addEventListener('resize', remeasure);
addEventListener('load', remeasure);
document.fonts?.ready.then(remeasure);
if ('ResizeObserver' in window) {
    let first = true;
    new ResizeObserver(() => { if (first) { first = false; return; } remeasure(); }).observe(document.body);
}

/* ---------- THE ticker: every per-frame effect registers here ---------- */
const tasks = new Set();
let raf = 0, lastT = 0, latestY = scrollY;
export const tickStats = { fps: 60, tasks: 0 };
function loop(t) {
    raf = 0;
    const dt = Math.min(64, lastT ? t - lastT : 16);
    lastT = t;
    tickStats.fps += (1000 / Math.max(dt, 1) - tickStats.fps) * 0.05;
    const y = latestY; /* cached from scroll events, never read per frame (it can force layout) */
    scr.vel += ((y - scr.y) - scr.vel) * 0.15;
    scr.y = y;
    scr.p = clamp(y / scr.max, 0, 1);
    ptr.sx += (ptr.nx - ptr.sx) * 0.08;
    ptr.sy += (ptr.ny - ptr.sy) * 0.08;
    for (const fn of tasks) {
        try { fn(t, dt); } catch (e) { console.error(e); tasks.delete(fn); }
    }
    tickStats.tasks = tasks.size;
    start();
}
function start() { if (!raf && !document.hidden && tasks.size) raf = requestAnimationFrame(loop); }
export function tick(fn) { tasks.add(fn); start(); return () => tasks.delete(fn); }
/* one-shot animation on the shared ticker; resolves when done */
export const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export function tween(dur, fn, ease = easeOut) {
    return new Promise(res => {
        let t0 = 0;
        const stop = tick(now => {
            t0 ||= now;
            const t = Math.min(1, (now - t0) / dur);
            fn(ease(t), t);
            if (t >= 1) { stop(); res(); }
        });
    });
}
document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; lastT = 0; }
    else start();
    emit('visibility', !document.hidden);
});
addEventListener('scroll', () => { latestY = scrollY; emit('scroll'); }, { passive: true });

/* ---------- particle pool (capped, recycled) ---------- */
const POOL_MAX = 80;
const pool = [];
let layer;
function getParticle() {
    for (const p of pool) if (!p.busy) return p;
    if (pool.length >= POOL_MAX) return null;
    layer ??= document.querySelector('.particles') || document.body;
    const el = document.createElement('span');
    el.className = 'particle';
    layer.appendChild(el);
    const p = { el, busy: false, anim: null };
    pool.push(p);
    return p;
}
export const poolStats = () => ({ live: pool.filter(p => p.busy).length, nodes: pool.length, max: POOL_MAX });

export function particle(x, y, ch, dx, dy, dur = 900, size = 14, color = PINK) {
    const p = getParticle();
    if (!p) return;
    p.busy = true;
    p.anim?.cancel();
    const el = p.el;
    el.innerHTML = rich(ch);
    el.style.cssText = `left:${x}px;top:${y}px;font-size:${size}px;color:${color}`;
    const move = reduce ? [0, 0] : [dx, dy];
    p.anim = el.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${move[0]}px), calc(-50% + ${move[1]}px)) scale(${reduce ? 1 : 0.3})`, opacity: 0 }
    ], { duration: reduce ? 600 : dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    p.anim.onfinish = () => { p.busy = false; };
}

export function burst(x, y, n = 10, glyphs = ['♡', '✦', ':heart:', '♡', '✧'], min = 40, max = 90) {
    if (reduce) n = Math.min(n, 3);
    for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + rand(-0.2, 0.2);
        const r = rand(min, max);
        particle(x, y, pick(glyphs), Math.cos(ang) * r, Math.sin(ang) * r, rand(800, 1200), rand(11, 20), i % 2 ? PINK : LAV);
    }
}
export const centerOf = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* ---------- toast (queued so nothing gets swallowed) ---------- */
const toastQ = [];
let toastBusy = false;
export function toast(msg, ms = 2300) {
    if (toastQ.length > 4) toastQ.shift();
    toastQ.push([msg, ms]);
    if (!toastBusy) nextToast();
}
function nextToast() {
    const el = $('.toast');
    const item = toastQ.shift();
    if (!el || !item) { toastBusy = false; return; }
    toastBusy = true;
    el.innerHTML = rich(item[0]);
    el.classList.add('show');
    setTimeout(() => {
        el.classList.remove('show');
        setTimeout(nextToast, toastQ.length ? 380 : 0);
    }, toastQ.length ? Math.min(item[1], 1500) : item[1]);
}

/* ---------- sound: tiny synthesized blips, OFF by default ---------- */
let actx = null;
export const sound = {
    get on() { return store.get('sound', false); },
    set on(v) { store.set('sound', !!v); emit('sound', !!v); }
};
const PRESETS = {
    pop: [[880, 1320], 0.09, 'triangle'],
    catch: [[660, 1180], 0.14, 'square'],
    page: [[320, 180], 0.12, 'sine'],
    click: [[1200, 900], 0.04, 'sine'],
    sad: [[440, 220], 0.25, 'sawtooth'],
    win: [[523, 1046], 0.3, 'triangle']
};
export function blip(kind = 'pop') {
    if (!sound.on) return;
    try {
        actx ??= new (window.AudioContext || window.webkitAudioContext)();
        const [[f0, f1], len, type] = PRESETS[kind] || PRESETS.pop;
        const t = actx.currentTime;
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t);
        o.frequency.exponentialRampToValueAtTime(f1, t + len);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(actx.destination);
        o.start(t); o.stop(t + len + 0.02);
    } catch { /* no audio, no problem */ }
}

/* ---------- smooth scroll helper (hand-written, eased) ---------- */
export function scrollToY(target, dur = 900) {
    target = clamp(target, 0, scr.max);
    if (reduce) { scrollTo(0, target); return; }
    const from = scrollY, d = target - from;
    const root = document.documentElement;
    root.style.scrollBehavior = 'auto';
    dur = clamp(Math.abs(d) * 0.35, 400, dur * 1.6);
    return tween(dur, k => scrollTo(0, from + d * k), easeInOut).then(() => { root.style.scrollBehavior = ''; });
}
export function scrollToEl(el, offset = 64) {
    if (!el) return;
    scrollToY(el.getBoundingClientRect().top + scrollY - offset);
}

/* time in Islamabad */
export function pkTime() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const h = +parts.find(p => p.type === 'hour').value % 24, m = +parts.find(p => p.type === 'minute').value;
    return { h, m };
}
