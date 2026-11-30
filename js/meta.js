/* meta.js — the site knows it's a website: x-ray exploded view, debug kuromi, tab awareness, canvas favicon,
   console greeting, copy hook, presence line, "you are here" whispers, cheat sheet, + §6 polish ✦ */
import { $, $$, rich, icon, rand, pick, clamp, reduce, fine, ptr, on, emit, toast, store, particle, burst, blip, pkTime, poolStats, tickStats, PINK, LAV } from './core.js';
import { K } from './kuromi.js';
import { pet } from './pet.js';
import { LIST, ach } from './achievements.js';

const root = document.documentElement;

/* ---------- X-RAY: the page explodes into its own layers ---------- */
function initXray() {
    const layers = [
        ['.sky', 'sky'], ['.spotlight', 'spotlight'], ['.floaties', 'floaties'], ['main', 'sections'],
        ['.roam-kuromi', 'roaming kuromi'], ['.site-nav', 'UI / nav'], ['.particles', 'particles']
    ];
    let on_ = false, rx = 58, rz = -28, debugSvg = null;
    const label = () => layers.forEach(([sel, name], i) => {
        const el = $(sel); if (!el) return;
        const z = getComputedStyle(el).zIndex;
        el.dataset.xray = `layer ${i + 1}: ${name} · ${el.querySelectorAll('*').length} nodes · z-index ${z}`;
        el.style.setProperty('--lz', (i * 110 - 220) + 'px');
    });
    const orbit = e => {
        if (!on_) return;
        rx = 40 + (e.clientY / innerHeight) * 35;
        rz = -50 + (e.clientX / innerWidth) * 45;
        root.style.setProperty('--xrx', rx + 'deg'); root.style.setProperty('--xrz', rz + 'deg');
    };
    function toggle() {
        on_ = !on_;
        if (on_) {
            label();
            root.style.setProperty('--sy', scrollY + 'px');
            root.style.setProperty('--xorigin', (scrollY + innerHeight / 2) + 'px');
            root.style.setProperty('--xrx', rx + 'deg'); root.style.setProperty('--xrz', rz + 'deg');
            root.classList.add('xray');
            debugSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            debugSvg.classList.add('debug-curve'); debugSvg.setAttribute('aria-hidden', 'true');
            document.body.appendChild(debugSvg);
            toast('x-ray vision ✦ move the mouse to orbit, X to collapse');
            emit('xray-on');
        } else {
            root.classList.remove('xray');
            debugSvg?.remove(); debugSvg = null;
        }
        blip('page');
    }
    addEventListener('pointermove', orbit, { passive: true });
    addEventListener('keydown', e => {
        if ((e.key === 'x' || e.key === 'X') && !e.target.closest('input, textarea') && !e.ctrlKey && !e.metaKey) toggle();
    });
    on('xray-toggle', toggle);
    addEventListener('scroll', () => { if (on_) toggle(); }, { passive: true });

    /* debug kuromi: hitbox, bezier + control point, state label */
    const stateLabel = () => { K.el.dataset.state = pet.state; };
    on('pet-state', stateLabel); stateLabel();
    on('kuromi-jump', c => {
        if (!debugSvg) return;
        const w = K.el.offsetWidth / 2, sy = scrollY;
        const P = p => `${p.x + w} ${p.y + w + sy}`;
        debugSvg.innerHTML = `<path d="M ${P(c.from)} Q ${P(c.ctrl)} ${P(c.to)}"/><line x1="${c.from.x + w}" y1="${c.from.y + w + sy}" x2="${c.ctrl.x + w}" y2="${c.ctrl.y + w + sy}"/><line x1="${c.to.x + w}" y1="${c.to.y + w + sy}" x2="${c.ctrl.x + w}" y2="${c.ctrl.y + w + sy}"/><circle cx="${c.ctrl.x + w}" cy="${c.ctrl.y + w + sy}" r="6"/><text x="${c.ctrl.x + w + 10}" y="${c.ctrl.y + w + sy}">control point</text>`;
    });
}

/* ---------- tab awareness + animated canvas favicon ---------- */
function initTab() {
    const title = document.title;
    let back = 0, left = 0;
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { document.title = 'come back… ♡'; left = Date.now(); }
        else {
            document.title = 'yay you\'re back ✦';
            clearTimeout(back); back = setTimeout(() => { document.title = title; }, 2000);
            if (Date.now() - left > 1500) emit('comeback');
        }
    });
    const link = document.querySelector('link[rel="icon"]');
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d');
    const img = new Image(); img.src = 'kuromi-sm.webp';
    let t = 0;
    const heart = s => {
        g.save(); g.translate(16, 17); g.scale(s, s);
        g.beginPath(); g.moveTo(0, 6);
        g.bezierCurveTo(-14, -4, -8, -14, 0, -6); g.bezierCurveTo(8, -14, 14, -4, 0, 6);
        g.fillStyle = PINK; g.fill(); g.restore();
    };
    /* render each frame ONCE to a data URL, then just cycle hrefs (no per-tick encoding).
       touch devices don't show tab favicons, so they skip the animation entirely */
    if (matchMedia('(pointer: coarse)').matches) return;
    const frame = draw => { g.clearRect(0, 0, 32, 32); draw(); return c.toDataURL('image/png'); };
    const beatFrames = [1, 1.18, 1, 1.12, 1, 1, 1, 1].map(s => frame(() => heart(s * 1.05)));
    let sleepFrames = null;
    const makeSleep = () => ['z', 'Z'].map(z => frame(() => {
        g.globalAlpha = 0.8; g.drawImage(img, 2, 5, 26, 24); g.globalAlpha = 1;
        g.fillStyle = LAV; g.font = 'bold 11px sans-serif'; g.fillText(z, 22, 10);
    }));
    setTimeout(() => setInterval(() => {
        if (document.hidden) return;
        t++;
        if (pet.state === 'asleep' && img.complete) { sleepFrames ??= makeSleep(); link.href = sleepFrames[(t >> 2) % 2]; }
        else if (!reduce) link.href = beatFrames[t % 8];
    }, 220), 4000);
}

/* ---------- dev console greeting + window.pookie() ---------- */
function initConsole() {
    const art = String.raw`
     /\_/\      ___
    ( o.o )   ( ♡ )
     > ^ <     ¯¯¯
   /| x_x |\    kuromi was here`;
    console.log('%c' + art, 'color:#ff9acb;font-family:monospace');
    console.log('%chi fellow dev ♡ type pookie() in the console', 'color:#d7a7ff;font-size:14px;font-weight:bold');
    window.pookie = () => {
        burst(innerWidth / 2, innerHeight / 2, 24, ['♡', ':skull:', ':bow:', '✦'], 80, 220);
        toast('a dev found the console egg :laptop:♡');
        const s = poolStats();
        console.table({ fps: Math.round(tickStats.fps), tickerTasks: tickStats.tasks, particlesLive: s.live, particleNodes: s.nodes, secrets: `${ach.got.size}/${LIST.length}` });
        return 'you are now officially pookie ✦';
    };
}

/* ---------- copy hook ---------- */
function initCopy() {
    document.addEventListener('copy', e => {
        const sel = String(getSelection());
        if (!sel.trim() || e.target.closest?.('input, textarea')) return;
        e.clipboardData.setData('text/plain', sel + '\n— copied from aiman\'s little world ♡');
        e.preventDefault();
    });
}

/* ---------- live presence line ---------- */
function initPresence() {
    const el = $('.presence');
    if (!el) return;
    const MSGS = [[0, 5, 'aiman is (hopefully) asleep :moon:'], [5, 9, 'aiman is probably getting ready for class :sun:'], [9, 14, 'aiman is probably in a lecture :books:'],
        [14, 17, 'aiman is probably debugging C++ :laptop:'], [17, 20, 'aiman is probably doing assignments :pen:'], [20, 23, 'aiman is probably debugging C++ :laptop:'], [23, 24, 'aiman is probably still debugging C++ :skull:']];
    const upd = () => {
        const { h, m } = pkTime();
        const h12 = ((h + 11) % 12) + 1, ap = h < 12 ? 'am' : 'pm';
        const msg = MSGS.find(([a, b]) => h >= a && h < b)[2];
        el.innerHTML = rich(`it's ${h12}:${String(m).padStart(2, '0')} ${ap} in Islamabad, ${msg}`);
    };
    upd(); setInterval(upd, 30000);
}

/* ---------- "you are here" whispers (first time only, dismissible) ---------- */
function initWhisper() {
    if (!fine || store.get('whispers-off', false)) return;
    const W = [['.cube-wrap', '← that\'s my stats cube, click it'], ['.skill', '← a skill, go on, click it'], ['.id-card', '← my student ID (flip it!)'],
        ['.pg-run', '← it\'s a fake compiler, press it'], ['.polaroid', '← aiman is still writing these'], ['.chalkboard', '← a chalkboard! click to flip'],
        ['.hero-gl', '← click the floating trinkets'], ['.envelope', '← a letter for you ♡'], ['.treat', '← drag me to kuromi']];
    const seen = new Set(store.get('whispers', []));
    const tip = document.createElement('div');
    tip.className = 'whisper'; tip.setAttribute('role', 'status');
    tip.innerHTML = '<span></span><button type="button" aria-label="turn off hints">✕</button>';
    document.body.appendChild(tip);
    let hideT;
    $('button', tip).addEventListener('click', () => { tip.classList.remove('show'); store.set('whispers-off', true); });
    addEventListener('pointermove', e => {
        if (tip.matches(':hover')) return;
        tip.style.left = Math.min(e.clientX + 18, innerWidth - 260) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
        const hit = W.find(([s]) => !seen.has(s) && e.target.closest?.(s));
        if (!hit) return;
        seen.add(hit[0]); store.set('whispers', [...seen]);
        $('span', tip).textContent = hit[1];
        tip.classList.add('show');
        clearTimeout(hideT); hideT = setTimeout(() => tip.classList.remove('show'), 2600);
    }, { passive: true });
}

/* ---------- keyboard cheat sheet (?) ---------- */
function initCheatSheet() {
    const m = document.createElement('div');
    m.className = 'cheat'; m.hidden = true;
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'cheat-title');
    document.body.appendChild(m);
    let opener = null;
    const render = () => {
        m.innerHTML = `<div class="cheat-card">
            <h2 id="cheat-title">secrets & shortcuts ✦</h2>
            <dl class="keys">
                <dt><kbd>?</kbd></dt><dd>this cheat sheet</dd>
                <dt><kbd>\`</kbd></dt><dd>terminal</dd>
                <dt><kbd>X</kbd></dt><dd>x-ray view</dd>
                <dt><kbd>Esc</kbd></dt><dd>close things</dd>
                <dt><kbd>←↑→↓</kbd></dt><dd>spin the skills globe (when focused)</dd>
                <dt><kbd>shift</kbd>+right-click</dt><dd>native menu</dd>
            </dl>
            <h3>secrets found: ${ach.got.size} / ${LIST.length}</h3>
            <ul class="secrets">${LIST.map(([id, name, g, hint]) => ach.got.has(id) ? `<li>${rich(g)} ${name}</li>` : `<li class="locked" title="hint: ${hint}">${icon('lock')} ???</li>`).join('')}</ul>
            <button type="button" class="button cheat-close">close ♡</button>
        </div>`;
        $('.cheat-close', m).addEventListener('click', close);
    };
    const open = () => { opener = document.activeElement; render(); m.hidden = false; $('.cheat-close', m).focus(); };
    const close = () => { m.hidden = true; opener?.focus?.(); };
    m.addEventListener('click', e => { if (e.target === m) close(); });
    addEventListener('keydown', e => {
        if (e.key === '?' && !e.target.closest('input, textarea')) { e.preventDefault(); m.hidden ? open() : close(); }
        if (e.key === 'Escape' && !m.hidden) close();
        if (e.key === 'Tab' && !m.hidden) { /* trap focus on the single button */ e.preventDefault(); $('.cheat-close', m).focus(); }
    });
    on('cheatsheet-open', open);
}

/* ---------- §6 polish ---------- */
function initPolish() {
    /* selection sparkle */
    const sparkleSel = () => {
        const s = getSelection();
        if (!s || s.isCollapsed || !s.rangeCount) return;
        const rects = s.getRangeAt(0).getClientRects();
        const r = rects[rects.length - 1];
        if (r) particle(r.right, r.top, '✦', 6, -24, 900, 14, PINK);
    };
    addEventListener('pointerup', () => setTimeout(sparkleSel, 10));
    addEventListener('keyup', e => { if (e.shiftKey) sparkleSel(); });

    /* heading letters wave on hover */
    $$('.section-title').forEach(h => {
        h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
        const wrap = node => [...node.childNodes].forEach(n => {
            if (n.nodeType === 3) {
                const f = document.createDocumentFragment();
                [...n.textContent].forEach(c => {
                    if (c === '\n') return;
                    const s = document.createElement('span'); s.className = 'wl'; s.textContent = c; s.setAttribute('aria-hidden', 'true');
                    f.appendChild(s);
                });
                n.replaceWith(f);
            } else wrap(n);
        });
        wrap(h);
        $$('.wl', h).forEach((s, i) => s.style.setProperty('--i', i));
    });

    /* heart cursor beats faster over links */
    addEventListener('pointerover', e => root.classList.toggle('on-link', !!e.target.closest?.('a, button')), { passive: true });

    /* footer heart → heart-rate line */
    const hb = $('.footer-heart');
    hb?.addEventListener('click', () => {
        const svg = $('.ecg');
        svg.classList.remove('play'); void svg.getBoundingClientRect(); svg.classList.add('play');
        blip('pop'); emit('heartbeat');
    });

    /* TODO(aiman) placeholders render as cute cards (the marker stays visible) */
    $$('.polaroid .cap').forEach(c => {
        if (!c.textContent.trim().startsWith('TODO(aiman)')) return;
        const raw = c.textContent.trim();
        c.innerHTML = `aiman is still writing this ${icon('pen')}<small class="todo-tag">${raw}</small>`;
        c.closest('.polaroid').classList.add('todo-card');
    });
}

export function initMeta() {
    initXray(); initTab(); initConsole(); initCopy(); initPresence(); initWhisper(); initCheatSheet(); initPolish();
}
