/* fun.js — typing, count-ups, tilt cards, magnetic buttons, trail, taps, bats, kuromi party */
import { $, $$, icon, rand, pick, reduce, fine, PINK, LAV, particle, burst, toast, emit, on, blip, ptr, tick, tween } from './core.js';

export function initTyping() {
    const typed = $('#typed');
    if (!typed || reduce) return;
    const words = ['a curious student ✦', 'a big dreamer ♡', 'a future computer scientist',
        'a patient teacher ✧', 'a certified pookie ♡', 'learning C++ every day'];
    let w = 0, i = 0, deleting = false;
    (function step() {
        const chars = Array.from(words[w]);
        i += deleting ? -1 : 1;
        typed.textContent = chars.slice(0, i).join('');
        let delay = deleting ? 35 : 75;
        if (!deleting && i === chars.length) { deleting = true; delay = 1700; }
        else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
        setTimeout(step, document.hidden ? 1500 : delay);
    })();
}

export function initCountUps(sel = '.stat h3, [data-count]') {
    $$(sel).forEach(h => {
        const m = h.textContent.trim().match(/^(\d+)(.*)$/);
        if (!m || reduce) return;
        const target = +m[1], pad = m[1].length, suffix = m[2];
        const fmt = v => String(v).padStart(pad, '0') + suffix;
        h.setAttribute('aria-label', h.textContent.trim());
        h.textContent = fmt(0);
        const io = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            io.disconnect();
            tween(1400, k => { h.textContent = fmt(Math.round(target * k)); });
        }, { threshold: 0.6 });
        io.observe(h);
    });
}

export function initTilt(sel = '.timeline-item, .skill') {
    if (!fine || reduce) return;
    $$(sel).forEach(el => {
        el.classList.add('tilt');
        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            el.style.transform = `perspective(700px) rotateX(${((0.5 - y) * 16).toFixed(2)}deg) rotateY(${((x - 0.5) * 18).toFixed(2)}deg) scale(1.04)`;
            el.style.setProperty('--gx', x * 100 + '%');
            el.style.setProperty('--gy', y * 100 + '%');
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
}

export function initMagnetic(sel = '.button, .to-top') {
    if (!fine || reduce) return;
    $$(sel).forEach(el => {
        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            el.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.3).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1)}px`;
        });
        el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
}

export function initTrail() {
    if (!fine || reduce) return;
    let last = 0;
    addEventListener('pointermove', e => {
        const now = performance.now();
        if (now - last < 50) return;
        last = now;
        const ch = Math.random() < 0.06 ? ':skull:' : (Math.random() < 0.5 ? '✦' : '♡');
        particle(e.clientX, e.clientY, ch, rand(-15, 15), rand(20, 45), 800, rand(8, 14), Math.random() < 0.5 ? PINK : LAV);
    }, { passive: true });
}

export function initTaps() {
    addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest('a, button, input, textarea, [role="button"], .no-burst, canvas, .card-inner')) return;
        burst(e.clientX, e.clientY, 6, ['♡', '✦', '✧'], 20, 45);
    });
}

/* ---------- kuromi party (easter egg) ---------- */
let partying = false;
export function kuromiParty(reason = 'party') {
    if (partying) return;
    partying = true;
    setTimeout(() => { partying = false; }, 3500);
    toast('✦ KUROMI PARTY ✦ :skull::bow:');
    blip('win');
    emit('party', reason);
    if (reduce) { burst(innerWidth / 2, innerHeight / 2, 3); return; }
    for (let i = 0; i < 22; i++) {
        const im = document.createElement('img');
        im.src = 'kuromi-sm.webp'; im.alt = ''; im.className = 'rain';
        im.setAttribute('aria-hidden', 'true');
        im.style.width = rand(36, 90) + 'px';
        im.style.left = rand(-3, 97) + 'vw';
        document.body.appendChild(im);
        im.animate([
            { transform: `translateY(-130px) rotate(${rand(-40, 40)}deg)` },
            { transform: `translateY(${innerHeight + 160}px) rotate(${rand(-360, 360)}deg)` }
        ], { duration: rand(2200, 4200), delay: rand(0, 1200), easing: 'cubic-bezier(.3,.1,.7,1)', fill: 'backwards' }).onfinish = () => im.remove();
    }
    for (let i = 0; i < 6; i++) setTimeout(() => burst(rand(0.1, 0.9) * innerWidth, rand(0.2, 0.7) * innerHeight, 10, ['♡', ':heart:', ':skull:', ':bow:', '✦']), i * 250);
}

export function initParty() {
    const navK = $('.nav-kuromi');
    const flip = () => {
        if (reduce) return;
        navK.animate([
            { transform: 'translateX(-50%) translateY(0) rotate(0deg)' },
            { transform: 'translateX(-50%) translateY(-20px) rotate(180deg)', offset: 0.45 },
            { transform: 'translateX(-50%) translateY(0) rotate(360deg)' }
        ], { duration: 750, easing: 'ease-out' });
    };
    on('section', flip);
    navK.addEventListener('click', () => { flip(); kuromiParty('nav'); });
    let keys = '';
    addEventListener('keydown', e => {
        if (e.key.length !== 1 || e.target.closest('input, textarea, [contenteditable]')) return;
        keys = (keys + e.key.toLowerCase()).slice(-6);
        if (keys === 'kuromi') { kuromiParty('typed'); emit('typed-kuromi'); }
    });
}

/* ---------- bats: fly by, avoid the cursor, click → ---------- */
export function summonBat() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bat';
    b.innerHTML = icon('bat');
    b.setAttribute('aria-label', 'a little bat, click to turn it into a heart');
    b.tabIndex = -1;
    const ltr = Math.random() < 0.5;
    const baseY = rand(0.15, 0.6) * innerHeight;
    document.body.appendChild(b);
    const dur = rand(4500, 7000), t0 = performance.now();
    let dodge = 0, elapsed = 0;
    const stop = tick((now, dt) => {
        elapsed += dt;
        const t = elapsed / dur;
        if (t >= 1) return finish();
        const x = ltr ? -60 + (innerWidth + 120) * t : innerWidth + 60 - (innerWidth + 120) * t;
        let y = baseY + Math.sin(t * Math.PI * 4) * 30 - t * 80;
        const d = Math.hypot(ptr.x - x, ptr.y - y);
        dodge += ((d < 110 ? (ptr.y > y ? -90 : 90) : 0) - dodge) * 0.08;
        y += dodge;
        b.style.transform = `translate(${x}px, ${y}px) scaleX(${ltr ? -1 : 1})`;
    });
    function finish() { stop(); b.remove(); }
    b.addEventListener('click', e => {
        burst(e.clientX, e.clientY, 8, [':lheart:', '♡', ':heart:'], 30, 70);
        particle(e.clientX, e.clientY, ':lheart:', 0, -60, 1100, 30, LAV);
        blip('pop');
        emit('bat-pop');
        finish();
    });
    return b;
}
export function initBats() {
    if (reduce) return;
    const loop = () => { if (!document.hidden) summonBat(); setTimeout(loop, rand(9000, 17000)); };
    setTimeout(loop, 4000);
}
