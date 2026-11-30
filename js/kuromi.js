/* kuromi.js — the roaming little devil */
import { $, rich, rand, pick, clamp, reduce, fine, PINK, LAV, particle, burst, toast, on, emit, tick, ptr, blip } from './core.js';

export const K = { el: null, img: null, bubble: null, pos: { x: 0, y: 0 }, jumping: false, caught: 0, curve: null };

const size = () => K.el.offsetWidth || 88;
const place = () => { K.el.style.transform = `translate(${K.pos.x}px, ${K.pos.y}px)`; };
function setEdge() {
    const w = size();
    K.el.classList.toggle('edge-left', K.pos.x < 90);
    K.el.classList.toggle('edge-right', K.pos.x > innerWidth - w - 90);
}
export function home() {
    K.pos = { x: innerWidth - size() - 24, y: innerHeight - size() * 1.1 - 24 };
    place(); setEdge();
}
export function pickSpot() {
    const w = size(), h = w * 1.1;
    const minX = 12, maxX = innerWidth - w - 12;
    const minY = Math.max(140, innerHeight * 0.3), maxY = innerHeight - h - 16;
    let x, tries = 0;
    do { x = rand(minX, maxX); } while (Math.abs(x - K.pos.x) < Math.min(200, innerWidth * 0.3) && ++tries < 12);
    return { x, y: rand(minY, Math.max(minY, maxY)) };
}

let bubbleTimer;
const LINES = ['Keep scrolling! ♡', 'Boo! ✦', 'Hehe~', 'Wheee!', 'Catch me!', 'Nice portfolio, right?', 'Hire Aiman! ✧', 'Pookie alert :bow:'];
export function say(text, ms = 1800) {
    K.bubble.innerHTML = rich(text || pick(LINES));
    K.bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => K.bubble.classList.remove('show'), ms);
}

function landingPuff() {
    const w = size(), cx = K.pos.x + w / 2, cy = K.pos.y + w * 1.05;
    for (let i = 0; i < 6; i++) {
        const ang = Math.PI + (i / 5) * Math.PI;
        particle(cx, cy, i % 2 ? '✦' : '✧', Math.cos(ang) * rand(30, 55), Math.sin(ang) * rand(10, 30), 700, rand(9, 14), i % 2 ? PINK : LAV);
    }
}

/* Bézier hop driven by the shared ticker */
let hops = 0;
export function jump(to, opts = {}) {
    if (K.jumping) return Promise.resolve();
    if (reduce) {
        K.pos = to; place(); setEdge();
        K.el.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 300 });
        return Promise.resolve();
    }
    K.jumping = true;
    K.bubble.classList.remove('show');
    const from = { ...K.pos };
    const dir = to.x >= from.x ? 1 : -1;
    const apex = Math.min(from.y, to.y) - (opts.height ?? rand(90, 200));
    const ctrl = { x: (from.x + to.x) / 2, y: 2 * apex - (from.y + to.y) / 2 };
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const dur = opts.dur ?? Math.min(1000, 550 + dist * 0.5);
    const spin = (++hops % 4 === 0) ? 360 * dir : 0;
    K.curve = { from, to, ctrl };
    emit('kuromi-jump', K.curve);

    K.img.animate([
        { transform: 'scale(1.2,.78) rotate(0deg)' },
        { transform: 'scale(.88,1.15) rotate(0deg)', offset: 0.18 },
        { transform: `scale(1,1) rotate(${spin}deg)`, offset: 0.82 },
        { transform: `scale(1.25,.75) rotate(${spin}deg)`, offset: 0.9 },
        { transform: `scale(1,1) rotate(${spin}deg)` }
    ], { duration: dur, easing: 'ease-out' });

    return new Promise(res => {
        let t0 = 0;
        const stop = tick(now => {
            t0 ||= now;
            const t = Math.min(1, (now - t0) / dur);
            const x = from.x + (to.x - from.x) * t;
            const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * ctrl.y + t * t * to.y;
            K.el.style.transform = `translate(${x}px, ${y}px) rotate(${Math.sin(t * Math.PI) * 16 * dir}deg)`;
            if (t < 1) return;
            stop();
            K.pos = to; place(); setEdge();
            K.jumping = false;
            K.curve = null;
            landingPuff();
            res();
        });
    });
}

export function catchHer() {
    const w = size();
    burst(K.pos.x + w / 2, K.pos.y + w / 2, 12, ['♡', ':heart:', '♡', ':skull:'], 50, 90);
    blip('catch');
    K.caught++;
    emit('kuromi-caught', K.caught);
    if (K.caught === 5) toast(':trophy: Certified Kuromi catcher! :heart:');
    else toast(`You caught Kuromi! :heart: × ${K.caught}`);
}

export function initKuromi() {
    K.el = $('.roam-kuromi');
    K.img = K.el.querySelector('img');
    K.bubble = K.el.querySelector('.bubble');
    home();

    let acc = 0, lastY = scrollY;
    on('scroll', () => {
        const y = scrollY;
        K.el.classList.toggle('show', y > 140);
        acc += Math.abs(y - lastY);
        lastY = y;
        if (!reduce && y > 140 && acc > 260 && !K.jumping && !K.busy) { acc = 0; jump(pickSpot()); }
    });

    /* she dodges the cursor… sometimes */
    let near = false, lastDodge = 0;
    if (fine && !reduce) addEventListener('pointermove', e => {
        if (!K.el.classList.contains('show') || K.busy) return;
        const w = size();
        const isNear = Math.hypot(e.clientX - (K.pos.x + w / 2), e.clientY - (K.pos.y + w / 2)) < w * 0.95;
        if (isNear && !near && !K.jumping && performance.now() - lastDodge > 1500 && Math.random() < 0.55) {
            lastDodge = performance.now();
            emit('kuromi-dodge');
            jump(pickSpot()).then(() => say(pick(['Too slow~ :skull:', 'Nope! ♡', 'Hehe, missed!', 'Catch me if you can ✦'])));
        }
        near = isNear;
    }, { passive: true });

    K.el.addEventListener('click', () => {
        if (K.onClick && K.onClick() === false) return;
        catchHer();
        if (reduce) { say('Hehe~ ♡'); return; }
        jump(pickSpot()).then(() => say('Hehe~ ♡'));
    });

    addEventListener('resize', () => {
        const w = size();
        K.pos.x = clamp(K.pos.x, 12, innerWidth - w - 12);
        K.pos.y = clamp(K.pos.y, 120, innerHeight - w * 1.1 - 12);
        place(); setEdge();
    });
}
