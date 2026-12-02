/* main.js — boot order + loader ♡ */
import { $, $$, pick, reduce, on, emit, remeasure } from './core.js';
import { initNav, initProgress, initReveal, initSky, initRibbons, initDepth, initHero } from './scroll.js';
import { initTyping, initCountUps, initTilt, initMagnetic, initTrail, initTaps, initParty, initBats, kuromiParty } from './fun.js';
import { initKuromi } from './kuromi.js';
import { initThreeD } from './three-d.js';
import { initThreeHero } from './three-hero.js';
import { initScrollFx } from './scroll-fx.js';
import { initPet } from './pet.js';
import { initGame } from './game.js';
import { initPlayground } from './playground.js';
import { initStickers } from './stickers.js';
import { initSettings } from './settings.js';
import { initAchievements } from './achievements.js';
import { initTerminal } from './terminal.js';
import { initMeta } from './meta.js';
import { initPortrait } from './portrait.js';
import { initWidgets } from './widgets.js';

const root = document.documentElement;
root.classList.add('booted');
window.__aimanBooted = true;

/* ---------- loader: real progress from images + fonts (+ three.js later) ---------- */
const LINES = ['sharpening skulls…', 'tying bows…', 'compiling cuteness.cpp…', 'feeding the bats…',
    'polishing sparkles ✦', 'waking up kuromi…', 'counting hearts ♡', 'untangling ribbons…'];
const loader = $('.loader');
const jobs = new Map();
export function loadJob(name, promise) {
    jobs.set(name, false);
    renderLoad();
    return Promise.resolve(promise).catch(() => {}).finally(() => { jobs.set(name, true); renderLoad(); });
}
function renderLoad() {
    if (!loader) return;
    const done = [...jobs.values()].filter(Boolean).length;
    loader.style.setProperty('--load', Math.max(0.05, done / Math.max(1, jobs.size)).toFixed(2));
}
if (loader) {
    $('.loader-line').textContent = pick(LINES);
    const lineTimer = setInterval(() => { $('.loader-line').textContent = pick(LINES); }, 700);
    $$('img').forEach((im, i) => {
        if (im.complete) return;
        loadJob('img' + i, new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); }));
    });
    loadJob('fonts', document.fonts ? document.fonts.ready : null);
    loadJob('page', new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
    const t0 = performance.now();
    const hide = () => {
        clearInterval(lineTimer);
        loader.classList.add('done');
        setTimeout(() => { loader.remove(); emit('loaded'); }, reduce ? 0 : 650);
    };
    const waitAll = () => Promise.all([...jobs.keys()].map(k => new Promise(r => {
        const check = () => jobs.get(k) ? r() : setTimeout(check, 60);
        check();
    })));
    Promise.race([waitAll(), new Promise(r => setTimeout(r, 2200))])
        .then(() => setTimeout(hide, reduce ? 0 : Math.max(0, 500 - (performance.now() - t0))));
} else queueMicrotask(() => emit('loaded'));

/* ---------- boot: critical first, then small chunks that yield to the main thread ---------- */
const yieldToMain = () => new Promise(r => (window.scheduler?.yield ? scheduler.yield().then(r) : setTimeout(r, 0)));
const idle = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 1200 }) : setTimeout(r, 60)));
initSettings();      /* theme before first paint-ish */
initNav();
initHero();
initTyping();
initReveal(', .lanyard, .book-stage, .chalk-stage, .globe-stage, .envelope-stage, .desk-card, .guestbook-wall');

const chunks = [
    () => { initSky(); initRibbons(); initPortrait(); },
    () => { initDepth(); initCountUps(); initTilt('.journey-box'); initMagnetic(); },
    () => { initTrail(); initTaps(); initParty(); initBats(); initKuromi(); },
    () => initThreeD(),
    () => initScrollFx(),
    () => { initPet(); initGame(); },
    () => { initPlayground(); initWidgets(); const book = initStickers(); on('stickers-open', () => book.open()); },
    () => { initAchievements(); initTerminal(); },
    () => initMeta()
];
(async () => {
    await yieldToMain();
    for (const c of chunks) { try { c(); } catch (e) { console.error(e); } await yieldToMain(); }
    remeasure();
})();

/* lazy 3D hero: after the loader, while the hero is visible, and (on touch devices) after the first interaction */
const coarse = matchMedia('(pointer: coarse)').matches;
on('loaded', async () => {
    if (coarse) await new Promise(r => ['pointerdown', 'scroll', 'keydown'].forEach(ev => addEventListener(ev, r, { once: true, passive: true })));
    await idle();
    const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        initThreeHero();
    });
    io.observe($('.hero'));
});

on('kuromi-caught', n => { if (n === 5) kuromiParty('catch'); });
