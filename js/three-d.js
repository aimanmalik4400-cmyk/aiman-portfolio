/* three-d.js — CSS 3D toys: lanyard ID, stat cubes, flipbook, chalkboard, skills globe, envelope, sway */
import { $, $$, rich, icon, rand, pick, clamp, reduce, fine, mobile, ptr, scr, tick, track, on, emit, burst, particle, toast, blip, centerOf, PINK, LAV } from './core.js';

/* progress of an element through the viewport: 0 when its top hits the bottom, 1 when its bottom hits the top */
const through = el => { const r = track(el); return clamp((scr.y + scr.vh - r.top) / (r.h + scr.vh), 0, 1); };
const onScreen = el => { const r = track(el), t = r.top - scr.y; return t < scr.vh + 100 && t + r.h > -100; };

/* ---------- pointer sway for every pinned/3D stage ---------- */
export function initSway() {
    if (reduce) return;
    const stages = $$('[data-sway]');
    tick(() => {
        const ox = ptr.sx - 0.5, oy = ptr.sy - 0.5;
        for (const s of stages) {
            if (!onScreen(s)) continue;
            s.style.perspectiveOrigin = `${50 + ox * 40}% ${50 + oy * 40}%`;
        }
    });
}

/* ---------- student ID on a lanyard: drag + pendulum spring ---------- */
export function initIdCard() {
    const lan = $('.lanyard'), swing = $('.lanyard-swing'), card = $('.id-card');
    if (!card) return;
    /* barcode that spells a secret */
    const secret = 'POOKIE';
    $('.barcode-text').textContent = '* ' + secret + ' *';
    const bars = $('.barcode');
    [...secret].forEach(ch => {
        const bits = ch.charCodeAt(0).toString(2).padStart(8, '0');
        [...bits].forEach(b => { const i = document.createElement('i'); i.style.width = (b === '1' ? 3 : 1) + 'px'; bars.appendChild(i); });
        bars.appendChild(document.createElement('span')).style.width = '3px';
    });

    let angle = 0, vel = 0, dragging = false, startX = 0, moved = false;
    const flip = () => {
        const f = card.classList.toggle('flipped');
        card.setAttribute('aria-pressed', f);
        blip('page');
        emit('id-flip');
    };
    card.addEventListener('click', () => { if (!moved) flip(); });
    lan.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') emit('id-flip'); });
    if (reduce) return;
    card.addEventListener('pointerdown', e => {
        dragging = true; moved = false; startX = e.clientX;
        card.setPointerCapture(e.pointerId);
    });
    card.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 4) { moved = true; card.classList.add('dragging'); }
        angle = clamp(dx * 0.35, -55, 55); vel = 0;
    });
    const end = () => { if (!dragging) return; dragging = false; card.classList.remove('dragging'); if (moved) blip('click'); };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
    let idle = 0;
    tick((t, dt) => {
        if (!onScreen(lan)) return;
        if (!dragging) {
            vel += (-angle * 0.012) * (dt / 16); vel *= 0.975; angle += vel * (dt / 16);
            angle += Math.sin(t / 900) * 0.04; /* idle breeze */
        }
        if (Math.abs(angle) > 0.01 || dragging || ++idle < 2) swing.style.transform = `rotate(${angle.toFixed(2)}deg)`;
    });
}

/* ---------- stat cubes ---------- */
export function initCubes() {
    $$('.cube-wrap').forEach(w => {
        const cube = $('.cube', w);
        let face = 0;
        w.addEventListener('click', () => {
            face++;
            cube.style.setProperty('--rx', (90 * face) + 'deg');
            const [x, y] = centerOf(w);
            burst(x, y, 6, ['✦', '♡'], 30, 60);
            blip('click');
            emit('cube-roll');
        });
    });
}

/* ---------- education flipbook ---------- */
export function initFlipbook() {
    const pin = $('.edu-pin'), leaves = $$('.leaf');
    if (!pin) return;
    leaves.forEach((l, i) => { l.style.zIndex = leaves.length - i; });
    let lastPage = -1;
    const seen = new Set();
    const render = () => {
        if (mobile() || reduce) { leaves.forEach(l => l.style.removeProperty('--turn')); return; }
        const r = track(pin);
        const p = clamp((scr.y - r.top + scr.vh * 0.1) / (r.h - scr.vh * 0.9), 0, 1);
        const pages = leaves.length - 1; /* last leaf never turns */
        const f = p * (pages + 0.4);
        leaves.forEach((l, i) => {
            const turn = clamp(f - i, 0, 1);
            const eased = turn < 0.5 ? 2 * turn * turn : 1 - Math.pow(-2 * turn + 2, 2) / 2;
            l.style.setProperty('--turn', i < pages ? eased.toFixed(3) : 0);
            l.style.setProperty('--shade', (Math.sin(eased * Math.PI)).toFixed(2));
            l.style.zIndex = turn > 0.5 ? 10 + i : leaves.length - i;
        });
        const page = Math.min(pages, Math.floor(f));
        if (page !== lastPage) {
            if (lastPage >= 0) blip('page');
            lastPage = page; seen.add(page);
            if (seen.size === leaves.length) emit('read-all-pages');
        }
    };
    tick(() => { if (onScreen(pin)) render(); });
    /* mobile / calm: reading every card counts too */
    const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        seen.add(leaves.indexOf(e.target));
        if (seen.size === leaves.length) emit('read-all-pages');
    }), { threshold: 0.6 });
    if (mobile() || reduce) leaves.forEach(l => io.observe(l));
}

/* ---------- chalkboard: tilts up on scroll, doodles draw in, click flips ---------- */
export function initChalkboard() {
    const board = $('.chalkboard'), btn = $('.chalk-flip');
    if (!board) return;
    const flip = () => {
        const f = board.classList.toggle('flipped');
        btn.setAttribute('aria-pressed', f);
        btn.textContent = f ? 'flip it back ↺' : 'flip the board ↻';
        blip('page');
        emit('chalk-flip');
    };
    btn.addEventListener('click', flip);
    board.addEventListener('click', flip);
    if (reduce) { board.style.setProperty('--draw', 1); return; }
    tick(() => {
        if (!onScreen(board)) return;
        const p = through(board);
        board.style.setProperty('--tilt', (clamp(0.45 - p, -0.3, 0.45) * 50).toFixed(2) + 'deg');
        board.style.setProperty('--draw', clamp((p - 0.15) * 2.4, 0, 1).toFixed(3));
    });
}

/* ---------- skills globe (CSS 3D, drag with inertia, keyboard) ---------- */
export function initGlobe() {
    const list = $('.skill-grid'), stage = $('.globe-stage'), proof = $('.globe-proof');
    if (!list) return;
    const tags = $$('.skill', list);
    let dragMoved = false;
    const showProof = (b) => {
        tags.forEach(t => t.classList.toggle('picked', t === b));
        const line = b.dataset.proof;
        proof.innerHTML = rich(line.startsWith('TODO(aiman)') ? 'aiman is still writing this :pen:' : line);
        proof.dataset.todo = line.startsWith('TODO') ? '1' : '';
        const [x, y] = centerOf(b);
        burst(x, y, 8, ['♡', '✦', ':skull:', ':bow:'], 30, 70);
        blip('pop');
        emit('skill-proof');
    };
    tags.forEach(b => b.addEventListener('click', () => { if (!dragMoved) showProof(b); }));
    if (reduce) return; /* plain list stays: calm + readable */

    stage.classList.add('globe-on');
    list.classList.add('globe');
    const n = tags.length;
    /* fibonacci sphere */
    const pts = tags.map((_, i) => {
        const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), th = i * Math.PI * (3 - Math.sqrt(5));
        return [Math.cos(th) * r, y, Math.sin(th) * r];
    });
    let ax = 0.3, ay = 0, vx = 0, vy = 0.004, drag = null, focusTarget = null;
    list.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; dragMoved = false; });
    addEventListener('pointermove', e => {
        if (!drag) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
        vy = dx * 0.0009; vx = -dy * 0.0009;
        drag = { x: e.clientX, y: e.clientY };
    });
    addEventListener('pointerup', () => { drag = null; setTimeout(() => { dragMoved = false; }, 0); });
    list.addEventListener('keydown', e => {
        const k = { ArrowLeft: [0, -0.06], ArrowRight: [0, 0.06], ArrowUp: [-0.06, 0], ArrowDown: [0.06, 0] }[e.key];
        if (!k) return;
        e.preventDefault();
        vx += k[0] * 0.3; vy += k[1] * 0.3;
    });
    /* tabbing to a tag spins it toward the viewer */
    tags.forEach((b, i) => b.addEventListener('focus', () => { focusTarget = i; }));
    list.addEventListener('focusout', () => { focusTarget = null; });

    tick(() => {
        if (!onScreen(stage)) return;
        const R = stage.offsetWidth * 0.38;
        if (focusTarget != null) {
            const [x, , z] = pts[focusTarget];
            const want = Math.atan2(x, z);
            let d = -want - ay; d = Math.atan2(Math.sin(d), Math.cos(d));
            vy = d * 0.08;
        } else if (!drag) {
            vy += (0.0035 - vy) * 0.02; vx *= 0.96;
        }
        ax = clamp(ax + vx, -1.2, 1.2); ay += vy;
        const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
        tags.forEach((t, i) => {
            const [x, y, z] = pts[i];
            const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
            const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
            const depth = (z2 + 1) / 2;
            const picked = t.classList.contains('picked') ? 1.25 : 1;
            t.style.transform = `translate(-50%,-50%) translate3d(${(x1 * R).toFixed(1)}px,${(y2 * R).toFixed(1)}px,${(z2 * R).toFixed(1)}px) scale(${((0.65 + depth * 0.55) * picked).toFixed(3)})`;
            t.style.opacity = (0.35 + depth * 0.65).toFixed(2);
            t.style.zIndex = Math.round(depth * 100);
        });
    });
}

/* ---------- envelope: scroll opens it, "say hello" folds a paper plane ---------- */
export function initEnvelope() {
    const env = $('.envelope'), hello = $('.say-hello');
    if (!env) return;
    if (!reduce) tick(() => {
        if (!onScreen(env)) return;
        /* driven by where the envelope sits in the viewport, so it fully opens even at the page bottom */
        const top = track(env).top - scr.y;
        const p = clamp((scr.vh * 0.95 - top) / (scr.vh * 0.6), 0, 1);
        const open = clamp(p * 2, 0, 1), slide = clamp((p - 0.45) * 1.9, 0, 1);
        env.style.setProperty('--open', open.toFixed(3));
        env.style.setProperty('--slide', slide.toFixed(3));
        env.classList.toggle('open', open > 0.55);
    });
    hello.addEventListener('click', e => {
        if (reduce || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        const [x, y] = centerOf(hello);
        const plane = document.createElement('span');
        plane.className = 'plane'; plane.setAttribute('aria-hidden', 'true');
        plane.innerHTML = icon('mail');
        plane.style.left = x + 'px'; plane.style.top = y + 'px';
        document.body.appendChild(plane);
        blip('win');
        const a = plane.animate([
            { transform: 'translate(-50%,-50%) perspective(400px) rotateX(0) scale(1)', offset: 0 },
            { transform: 'translate(-50%,-50%) perspective(400px) rotateX(70deg) rotateZ(-20deg) scale(.7)', offset: 0.25 },
            { transform: `translate(${innerWidth * 0.3}px, ${-innerHeight * 0.4}px) perspective(400px) rotateX(40deg) rotateZ(-35deg) scale(.6)`, offset: 0.7 },
            { transform: `translate(${innerWidth}px, ${-innerHeight}px) rotateZ(-40deg) scale(.3)`, opacity: 0 }
        ], { duration: 1300, easing: 'ease-in' });
        for (let i = 0; i < 8; i++) setTimeout(() => particle(x + i * 30, y - i * 25, pick(['♡', '✦']), 0, 20, 700, 12, i % 2 ? PINK : LAV), i * 90);
        a.onfinish = () => { plane.remove(); location.href = hello.href; };
        emit('say-hello');
    });
}

export function initThreeD() {
    initSway(); initIdCard(); initCubes(); initFlipbook(); initChalkboard(); initGlobe(); initEnvelope();
}
