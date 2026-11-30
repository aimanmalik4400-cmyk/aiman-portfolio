/* scroll-fx.js — §3: letter scatter, portal wipe, warp streaks, polaroid band, kuromi path,
   odometer, velocity juice, running progress kuromi, the night ending */
import { $, $$, icon, rand, pick, clamp, reduce, mobile, ptr, scr, tick, track, on, emit, toast, blip } from './core.js';
import { floaties } from './scroll.js';

const root = document.documentElement;

/* ---------- hero letters scatter in 3D, reassemble on the way back ---------- */
function initLetters() {
    const h1 = $('.hero h1');
    if (!h1 || reduce) return;
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    const chars = [];
    const split = node => {
        [...node.childNodes].forEach(n => {
            if (n.nodeType === 3) {
                const frag = document.createDocumentFragment();
                for (const c of n.textContent) {
                    if (!c.trim() && c !== ' ') continue;
                    const s = document.createElement('span');
                    s.className = 'ch'; s.textContent = c; s.setAttribute('aria-hidden', 'true');
                    frag.appendChild(s);
                    chars.push({ el: s, dx: rand(-260, 260), dy: rand(-200, 120), dz: rand(-400, 300), r: rand(-180, 180) });
                }
                n.replaceWith(frag);
            } else split(n);
        });
    };
    split(h1);
    h1.style.perspective = '600px';
    let last = -1;
    tick(() => {
        const p = clamp(scr.y / (scr.vh * 0.7), 0, 1);
        if (Math.abs(p - last) < 0.002) return;
        last = p;
        const e = p * p;
        for (const c of chars) {
            c.el.style.transform = e ? `translate3d(${(c.dx * e).toFixed(1)}px,${(c.dy * e).toFixed(1)}px,${(c.dz * e).toFixed(1)}px) rotate(${(c.r * e).toFixed(1)}deg)` : '';
            c.el.style.opacity = (1 - e * 0.9).toFixed(2);
        }
    });
}

/* ---------- portal wipe into About ---------- */
function initPortal() {
    const about = $('.about');
    if (reduce || !about) return;
    tick(() => {
        const top = track(about).top - scr.y;
        if (top > scr.vh * 1.2 || top < -scr.vh) return;
        about.style.setProperty('--portal', clamp((scr.vh - top) / (scr.vh * 0.75), 0.04, 1).toFixed(3));
    });
}

/* ---------- warp-speed starfield streaks when scrolling fast ---------- */
function initWarp() {
    const c = $('.warp');
    if (!c || reduce) return;
    const ctx = c.getContext('2d');
    const stars = Array.from({ length: mobile() ? 40 : 90 }, () => ({ x: rand(-1, 1), y: rand(-1, 1), z: rand(0.1, 1) }));
    let on = false, w = 0, h = 0;
    const size = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
    size(); addEventListener('resize', size);
    tick(() => {
        const v = Math.abs(scr.vel);
        const want = v > 38;
        if (want !== on) { on = want; c.classList.toggle('on', on); if (on) emit('warp'); }
        if (!on && !c.classList.contains('on')) return;
        ctx.clearRect(0, 0, w, h);
        const speed = clamp(v / 900, 0.01, 0.12), dir = Math.sign(scr.vel) || 1;
        ctx.lineCap = 'round';
        for (const s of stars) {
            s.z -= speed;
            if (s.z <= 0.05) { s.z = 1; s.x = rand(-1, 1); s.y = rand(-1, 1); }
            const k = 0.5 / s.z, x = w / 2 + s.x * w * k * 0.5, y = h / 2 + s.y * h * k * 0.5 * dir;
            const len = speed * 900 * (1 - s.z);
            ctx.strokeStyle = s.z < 0.4 ? '#ff9acbcc' : '#d7a7ff88';
            ctx.lineWidth = (1 - s.z) * 2.5;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s.x * len, y - s.y * len * dir); ctx.stroke();
        }
    });
}

/* ---------- horizontal polaroid band ---------- */
function initBand() {
    const pin = $('.loves-pin'), band = $('.polaroids');
    if (!pin || reduce) return;
    const cards = $$('.polaroid', band);
    let prev = 0, swing = 0, sv = 0;
    tick(() => {
        if (mobile()) { band.style.removeProperty('--band'); return; }
        const r = track(pin), top = r.top - scr.y;
        if (top > scr.vh || top + r.h < 0) return;
        const p = clamp(-top / (r.h - scr.vh), 0, 1);
        const travel = band.scrollWidth - innerWidth;
        const x = -p * Math.max(0, travel);
        band.style.setProperty('--band', x.toFixed(1) + 'px');
        /* swing like they're hanging on a string: spring toward -velocity */
        const v = x - prev; prev = x;
        sv += (clamp(v * 0.6, -14, 14) - swing) * 0.12; sv *= 0.82; swing += sv;
        cards.forEach((c, i) => c.style.setProperty('--swing', (swing * (i % 2 ? 1 : 0.8)).toFixed(2)));
    });
}

/* ---------- dotted kuromi path down the margin, she walks it + leaves footprints ---------- */
function initPath() {
    const svg = $('.kpath'), path = $('.kpath path');
    if (!svg || reduce || innerWidth < 1100) return; /* the margin path is hidden on narrow screens anyway */
    const walker = document.createElement('img');
    walker.src = 'kuromi-sm.webp'; walker.alt = ''; walker.className = 'path-walker'; walker.setAttribute('aria-hidden', 'true');
    document.body.appendChild(walker);
    let len = 0;
    const build = () => {
        const H = document.documentElement.scrollHeight;
        svg.setAttribute('height', H); svg.style.height = H + 'px';
        svg.setAttribute('viewBox', `0 0 70 ${H}`);
        let d = `M35 ${scr.vh * 0.6}`;
        for (let y = scr.vh * 0.6; y < H - 300; y += 260) d += ` Q ${y % 520 ? 64 : 6} ${y + 130} 35 ${y + 260}`;
        path.setAttribute('d', d);
        len = path.getTotalLength();
    };
    build(); on('layout', build);
    let lastPrint = 0, flip = 1, lastL = 0;
    tick(() => {
        if (!len) return;
        const l = scr.p * len;
        const pt = path.getPointAtLength(l);
        if (l !== lastL) flip = l > lastL ? 1 : -1;
        walker.style.transform = `translate(${pt.x - 17}px, ${pt.y - 36}px) scaleX(${flip}) rotate(${Math.sin(l / 14) * 8}deg)`;
        if (Math.abs(l - lastPrint) > 46) {
            lastPrint = l;
            const f = document.createElement('span');
            f.className = 'footprint'; f.innerHTML = icon('paw'); f.setAttribute('aria-hidden', 'true');
            f.style.left = (pt.x - 5 + (Math.round(l / 46) % 2 ? 6 : -6)) + 'px'; f.style.top = pt.y + 'px';
            document.body.appendChild(f);
            setTimeout(() => f.remove(), 2600);
        }
        lastL = l;
    });
}

/* ---------- odometer: px → cm at 96dpi, milestone toasts ---------- */
export const odo = { meters: 0 };
function initOdometer() {
    const b = $('.odometer b');
    const MILESTONES = [[10, 'you scrolled 10 m ✦ a whole classroom!'], [42, '42 m: the answer to everything :skull:'],
        [90, '≈90 m: the height of the Faisal Mosque minarets :moon:'], [100, '100 m scrolled. olympic sprinter energy :run:'],
        [250, '250 m… are you okay? drink water ♡'], [500, '500 m. you deserve a kuromi medal :medal:']];
    let last = scrollY, hit = 0;
    on('scroll', () => {
        const d = Math.abs(scrollY - last); last = scrollY;
        odo.meters += d * 2.54 / 96 / 100;
        b.textContent = (odo.meters < 10 ? odo.meters.toFixed(1) : Math.round(odo.meters)) + ' m';
        while (hit < MILESTONES.length && odo.meters >= MILESTONES[hit][0]) {
            toast(MILESTONES[hit][1], 3000);
            emit('odometer', MILESTONES[hit][0]);
            hit++;
        }
    });
}

/* ---------- velocity juice: skew + chromatic aberration with a spring settle ---------- */
function initJuice() {
    if (reduce) return;
    let s = 0, sv = 0;
    /* vars live on the few headings that use them, never on :root (that would restyle the whole page) */
    const els = $$('.section-title, .hero h1, .letter h2');
    const set = (sk, ab) => els.forEach(e => { e.style.setProperty('--skew', sk); e.style.setProperty('--ab', ab); });
    tick(() => {
        const target = clamp(scr.vel * 0.12, -7, 7);
        sv += (target - s) * 0.18; sv *= 0.72; s += sv;
        if (Math.abs(s) < 0.01 && Math.abs(target) < 0.01) { if (s) { s = 0; set(0, 0); } return; }
        set(s.toFixed(2), (Math.abs(s) * 0.4).toFixed(2));
    });
}

/* ---------- kuromi runs along the top edge ---------- */
function initRunner() {
    const bar = $('.scroll-progress'), runner = $('.runner');
    let stopT, lastP = '';
    tick(() => {
        const p = scr.p.toFixed(4);
        if (p !== lastP) { lastP = p; bar.style.setProperty('--p', p); }
        if (Math.abs(scr.vel) > 0.5) {
            bar.style.setProperty('--dir', scr.vel > 0 ? -1 : 1);
            if (!reduce) runner.classList.add('running');
            clearTimeout(stopT);
            stopT = setTimeout(() => runner.classList.remove('running'), 150);
        }
    });
}

/* ---------- the ending: night sky, floaties form a heart, footer kuromi falls asleep ---------- */
function initEnding() {
    let ended = false, lastNight = '';
    const heartPt = (t, cx, cy, s) => [cx + s * 16 * Math.sin(t) ** 3, cy - s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
    tick(() => {
        const end = scr.max - scr.y < 40;
        const n = clamp(1 - (scr.max - scr.y) / (scr.vh * 0.8), 0, 1).toFixed(2);
        if (n !== lastNight) { lastNight = n; document.body.style.setProperty('--night', n); }
        if (end === ended) return;
        ended = end;
        const cx = innerWidth / 2, cy = innerHeight * 0.38, sc = Math.min(innerWidth, 700) / 48;
        floaties.forEach((f, i) => {
            if (end) { [f.gx, f.gy] = heartPt(i / floaties.length * Math.PI * 2, cx, cy, sc); } else { f.gx = f.gy = null; }
        });
        if (end) {
            root.classList.add('yawn');
            setTimeout(() => { root.classList.remove('yawn'); if (ended) { root.classList.add('asleep'); emit('ending'); } }, 1000);
        } else root.classList.remove('asleep', 'yawn');
    });
}

export function initScrollFx() {
    initLetters(); initPortal(); initWarp(); initBand(); initPath(); initOdometer(); initJuice(); initRunner(); initEnding();
}
