/* scroll.js — nav, progress, reveals, ribbons, floaties, hero parallax, section tilt ✦ */
import { $, $$, rich, rand, pick, clamp, reduce, fine, mobile, ptr, scr, tick, track, vTop, on, emit, burst, toast, scrollToEl, scrollToY, blip } from './core.js';

/* ---------- nav: glass, mobile menu, active link, smooth links ---------- */
export function initNav() {
    const nav = $('.site-nav');
    const toggle = $('.menu-toggle');
    const toTop = $('.to-top');
    const setOpen = open => {
        nav.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', open);
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); } });

    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href').slice(1);
        const target = id ? document.getElementById(id) : null;
        if (!target) return;
        e.preventDefault();
        setOpen(false);
        if (id === 'intro') scrollToY(0); else scrollToEl(target, 0);
        history.replaceState(null, '', '#' + id);
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
    }));

    const onScroll = () => {
        nav.classList.toggle('scrolled', scrollY > 20);
        toTop.classList.toggle('show', scrollY > innerHeight * 0.8);
    };
    on('scroll', onScroll);
    onScroll();
    toTop.addEventListener('click', () => { scrollToY(0); $('.logo').focus({ preventScroll: true }); });

    const links = $$('.nav-links a');
    let current = '';
    const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting || e.target.id === current) return;
        current = e.target.id;
        links.forEach(a => {
            const on = a.getAttribute('href') === '#' + current;
            a.classList.toggle('active', on);
            on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
        });
        emit('section', current);
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(s => io.observe(s));
}

/* ---------- progress bar ---------- */
export function initProgress() {
    const bar = $('.scroll-progress');
    if (!bar) return;
    tick(() => { bar.style.transform = `scaleX(${scr.p.toFixed(4)})`; });
}

/* ---------- reveal on scroll ---------- */
export function initReveal(extra = '') {
    const sel = '.section-label, .section-title, .about-box, .stat, .timeline-item, .experience-card, .journey-box, .skill, .contact h2, .contact > p, .contact-links' + extra;
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        setTimeout(() => { e.target.style.transitionDelay = ''; }, 1600);
        io.unobserve(e.target);
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$(sel).forEach(el => {
        if (el.closest('.hero')) return;
        const sibs = [...el.parentElement.children].filter(c => c.matches(sel));
        el.style.transitionDelay = Math.min(sibs.indexOf(el), 8) * 80 + 'ms';
        el.classList.add('reveal');
        io.observe(el);
    });
}

/* ---------- twinkling sky + floaties (parallax depth with blur) ---------- */
export const floaties = [];
export function initSky() {
    const sky = $('.sky');
    const glyphs = ['✦', '✧', '•', '•', '•', '♡'];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 40; i++) {
        const s = document.createElement('span');
        s.textContent = pick(glyphs);
        s.style.cssText = `left:${rand(0, 100)}%;top:${rand(0, 100)}%;font-size:${rand(6, 15)}px;animation-delay:${rand(0, 5)}s;animation-duration:${rand(2.5, 6)}s`;
        frag.appendChild(s);
    }
    sky.appendChild(frag);

    if (reduce) return;
    const wrap = $('.floaties');
    const count = mobile() ? 10 : 18;
    const goodies = [':bat:', ':skull:', ':bow:', '♡', '✦', ':heart:', ':lheart:', ':moon:', '✧', '♡'];
    for (let i = 0; i < count; i++) {
        const d = rand(0.15, 1);
        const el = document.createElement('div');
        el.className = 'floaty';
        const inner = document.createElement(i % 6 === 0 ? 'img' : 'span');
        if (i % 6 === 0) { inner.src = 'kuromi-xs.webp'; inner.alt = ''; inner.style.width = (26 + d * 46) + 'px'; }
        else { inner.innerHTML = rich(pick(goodies)); inner.style.fontSize = (12 + d * 26) + 'px'; }
        el.appendChild(inner);
        el.style.opacity = (0.22 + d * 0.5).toFixed(2);
        if (d < 0.45) el.style.filter = `blur(${((0.45 - d) * 5).toFixed(1)}px)`;
        el.style.animationDelay = -rand(0, 5) + 's';
        inner.style.animationDuration = rand(4, 7) + 's';
        wrap.appendChild(el);
        floaties.push({ el, d, x: rand(2, 94), base: rand(0, innerHeight + 300), gx: null, gy: null });
    }
    let key = '';
    tick(() => {
        /* skip the whole loop when scroll + smoothed pointer haven't moved (and nobody is gathering into a heart) */
        const k = scr.y + '|' + ptr.sx.toFixed(3) + '|' + ptr.sy.toFixed(3);
        if (k === key && !floaties.some(f => f.gx != null || f.k)) return;
        key = k;
        const H = scr.vh + 300, ox = ptr.sx - 0.5, oy = ptr.sy - 0.5, vw = scr.vw;
        for (const f of floaties) {
            let x = f.x / 100 * vw + ox * -60 * f.d;
            let y = (((f.base - scr.y * f.d * 0.9) % H) + H) % H - 150 + oy * -40 * f.d;
            if (f.gx != null) { f.k = Math.min(1, (f.k || 0) + 0.02); x = x + (f.gx - x) * f.k; y = y + (f.gy - y) * f.k; }
            else if (f.k) { f.k = Math.max(0, f.k - 0.03); }
            f.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
        }
    });
}

/* ---------- ribbons that speed up with scroll velocity ---------- */
export function initRibbons() {
    const words = ['✦ CURIOUS STUDENT', '♡ FUTURE COMPUTER SCIENTIST', ':skull: LITTLE DEVIL ENERGY',
        ':bow: CERTIFIED POOKIE', '✧ C++ ERA', ':heart: PATIENT TEACHER', ':bat: GOTH GIRL CODING'];
    const tracks = $$('.ribbon-track');
    tracks.forEach((t, i) => {
        const w = i % 2 ? [...words].reverse() : words;
        const set = Array(3).fill(w.map(x => `<span>${rich(x)}</span>`).join('')).join('');
        t.innerHTML = set + set;
    });
    let halves = [];
    const off = tracks.map(() => 0);
    const measure = () => { halves = tracks.map(t => t.scrollWidth / 2); };
    measure();
    on('layout', measure);
    if (reduce) return;
    const boxes = tracks.map(t => t.closest('.ribbons'));
    tick(() => {
        tracks.forEach((t, i) => {
            const half = halves[i];
            const top = vTop(boxes[i]);
            if (!half || top > scr.vh || top < -200) return;
            const dir = i % 2 ? 1 : -1;
            const sign = scr.vel < -0.5 ? -1 : 1;
            let o = off[i] + dir * sign * (0.6 + Math.abs(scr.vel) * 0.35);
            o = ((o % half) + half) % half - half;
            off[i] = o;
            t.style.transform = `translateX(${o.toFixed(1)}px)`;
        });
    });
}

/* ---------- spotlight + gentle section tilt ---------- */
export function initDepth() {
    const spot = $('.spotlight').style;
    let lx = -1, ly = -1;
    if (fine) tick(() => {
        if (ptr.x === lx && ptr.y === ly) return;
        lx = ptr.x; ly = ptr.y;
        spot.setProperty('--mx', lx.toFixed(0) + 'px');
        spot.setProperty('--my', ly.toFixed(0) + 'px');
    });
    if (reduce) return;
    const els = $$('[data-tilt-scroll]');
    tick(() => {
        for (const el of els) {
            const r = track(el), top = r.top - scr.y;
            if (top + r.h < -200 || top > scr.vh + 200) continue;
            const p = clamp((top + r.h / 2 - scr.vh / 2) / scr.vh, -1, 1);
            el.style.transform = `perspective(1100px) rotateX(${(p * 12).toFixed(2)}deg) scale(${(1 - Math.abs(p) * 0.07).toFixed(3)})`;
        }
    });
}

/* ---------- hero: mouse parallax, 3D scroll-out, card flip ---------- */
export function initHero() {
    const heroText = $('.hero-text'), heroCard = $('.hero-card'), cardInner = $('.card-inner'), heroK = $('.hero-kuromi');
    let flipStart = -1, key = '';
    if (!reduce) tick(now => {
        const sy = scr.y, vh = scr.vh;
        if (sy > vh * 1.6) return;
        const k = sy + '|' + ptr.sx.toFixed(3) + '|' + ptr.sy.toFixed(3);
        if (k === key && flipStart < 0) return;
        key = k;
        const ox = ptr.sx - 0.5, oy = ptr.sy - 0.5, hp = clamp(sy / vh, 0, 1.5);
        heroText.style.translate = `${(ox * -24).toFixed(1)}px ${(oy * -18 + sy * 0.25).toFixed(1)}px`;
        heroK.style.translate = `${(ox * 50).toFixed(1)}px ${(oy * 35 + sy * 0.45).toFixed(1)}px`;
        heroCard.style.translate = `${(ox * 30).toFixed(1)}px ${(oy * 30 - sy * 0.12).toFixed(1)}px`;
        let flip = 0;
        if (flipStart >= 0) {
            const t = Math.min((now - flipStart) / 900, 1);
            flip = (1 - Math.pow(1 - t, 3)) * 360;
            if (t >= 1) flipStart = -1;
        }
        cardInner.style.transform = `rotateX(${(-oy * 24 + hp * 30).toFixed(2)}deg) rotateY(${(ox * 30 + flip).toFixed(2)}deg)`;
        cardInner.style.setProperty('--gx', (ptr.sx * 100).toFixed(1) + '%');
        cardInner.style.setProperty('--gy', (ptr.sy * 100).toFixed(1) + '%');
    });
    cardInner.addEventListener('click', () => {
        const r = cardInner.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 14, ['♡', ':heart:', ':bow:', '✦'], 60, 140);
        blip('pop');
        if (!reduce) flipStart = performance.now();
        toast(pick(['pookie mode: ON :bow:', 'you found a cutie ♡', 'boo! :skull:', 'certified pookie :heart:']));
        emit('card-flip');
    });
}
