/* pet.js — kuromi pet state machine: idle → curious → hop → dodge → sleepy → asleep → wake → party
   + section reactions, Islamabad time-of-day lines, treats + hearts meter, keyboard pet dock */
import { $, $$, icon, rand, pick, clamp, reduce, ptr, on, emit, toast, blip, burst, centerOf, pkTime } from './core.js';
import { K, say, jump, pickSpot } from './kuromi.js';
import { kuromiParty } from './fun.js';

export const pet = { state: 'idle', hearts: 0, fed: 0 };
const label = () => $('.pet-state b');
function setState(s) {
    if (pet.state === s) return;
    K.el.classList.remove('st-' + pet.state);
    pet.state = s;
    K.el.classList.add('st-' + s);
    if (label()) label().textContent = s;
    emit('pet-state', s);
}

const SECTION_LINES = {
    intro: ['welcome to aiman\'s world ♡', 'scroll, i dare you ✦'],
    about: ['that\'s aiman! hi aiman ♡', 'flip the ID card, i hid something :shh:'],
    education: ['ooh, education! :books:', 'turn the pages ✧'],
    experience: ['teaching? respect ✦', 'two years of patience :heart:'],
    learning: ['press ▶, it\'s fake but cute :laptop:', 'missing semicolon detected :skull:'],
    loves: ['aiman is still writing these :pen:', 'polaroid time :camera:'],
    skills: ['spin the globe! :globe:', 'click a superpower ✦'],
    contact: ['say hi!! she\'s nice ♡', 'the envelope is for you :letter:']
};
function timeLine() {
    const { h } = pkTime();
    if (h >= 1 && h < 5) return `it's ${h}am in islamabad… go to sleep :skull:`;
    if (h >= 5 && h < 9) return 'good morning from islamabad :sun:';
    if (h >= 22 || h < 1) return 'it\'s late in islamabad, night owl :owl:';
    return null;
}

export function initPet() {
    const zz = document.createElement('span');
    zz.className = 'zz'; zz.textContent = 'zZz'; zz.setAttribute('aria-hidden', 'true');
    K.el.appendChild(zz);
    K.el.classList.add('st-idle');

    /* activity watcher: 20s idle → sleepy → asleep */
    let lastInput = performance.now();
    const wakeUp = () => {
        lastInput = performance.now();
        if (pet.state === 'asleep' || pet.state === 'sleepy') {
            const was = pet.state;
            setState('wake');
            if (was === 'asleep') { emit('woke-kuromi'); blip('pop'); }
            if (K.el.classList.contains('show') && !reduce) jump({ x: K.pos.x, y: K.pos.y - 1 }, { height: 70, dur: 500 });
            say(pick(['huh?! i\'m up! :skull:', 'w-who\'s there?!', '*yawn* hi ♡']));
            setTimeout(() => pet.state === 'wake' && setState('idle'), 1500);
        }
    };
    ['pointermove', 'keydown', 'scroll', 'pointerdown'].forEach(ev => addEventListener(ev, wakeUp, { passive: true }));
    setInterval(() => {
        if (K.busy || pet.state === 'party') return;
        const idle = performance.now() - lastInput;
        if (idle > 30000 && pet.state === 'sleepy') { setState('asleep'); say('zzz…', 2500); emit('kuromi-asleep'); }
        else if (idle > 20000 && pet.state !== 'asleep' && pet.state !== 'sleepy') { setState('sleepy'); say('*yawn* so sleepy…'); }
    }, 1000);

    /* curious when the cursor is near-ish; hop/dodge come from kuromi.js events */
    addEventListener('pointermove', () => {
        if (!K.el.classList.contains('show') || K.jumping || pet.state !== 'idle') return;
        const d = Math.hypot(ptr.x - K.pos.x - 40, ptr.y - K.pos.y - 40);
        if (d < 220) setState('curious');
    }, { passive: true });
    on('kuromi-jump', () => { if (pet.state !== 'party') setState('hop'); });
    on('kuromi-dodge', () => setState('dodge'));
    const settle = () => setTimeout(() => { if (['hop', 'dodge', 'curious'].includes(pet.state) && !K.jumping) setState('idle'); }, 1200);
    on('kuromi-jump', settle); on('kuromi-dodge', settle);
    on('party', () => { setState('party'); setTimeout(() => setState('idle'), 3400); });

    /* section + time-of-day lines */
    const said = new Set();
    on('section', id => {
        if (!K.el.classList.contains('show') || said.has(id) || pet.state === 'asleep') return;
        said.add(id);
        setTimeout(() => say(pick(SECTION_LINES[id] || ['✦'])), 700);
    });
    setTimeout(() => { const t = timeLine(); if (t) { say(t, 3500); } }, 9000);

    /* ---------- treats: drag (pointer) or press (keyboard) ---------- */
    const meter = $('.hearts-meter');
    const feed = (treat) => {
        pet.fed++;
        pet.hearts = Math.min(5, pet.hearts + 1);
        meter.style.setProperty('--fill', pet.hearts / 5);
        meter.setAttribute('aria-valuenow', pet.hearts);
        const [x, y] = centerOf(K.el);
        burst(x, y, 8, ['♡', ':sheart:', `:${treat}:`], 30, 70);
        blip('pop');
        emit('fed-kuromi', pet.fed);
        if (pet.hearts >= 5) {
            say('i love you!! dance time :dance:', 2500);
            kuromiParty('fed');
            pet.hearts = 0;
            setTimeout(() => { meter.style.setProperty('--fill', 0); meter.setAttribute('aria-valuenow', 0); }, 2000);
        } else say(pick([`yum :${treat}:!`, 'nom nom ♡', 'more pls :plead:', `:${treat}:!! my fave`]));
    };
    const ensureVisible = () => { K.el.classList.add('show'); };
    $$('.treat').forEach(b => {
        b.addEventListener('click', () => { if (b._dragged) return; ensureVisible(); feed(b.dataset.treat); });
        b.addEventListener('pointerdown', e => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            b._dragged = false;
            const ghost = document.createElement('span');
            ghost.className = 'drag-treat'; ghost.innerHTML = icon(b.dataset.treat); ghost.setAttribute('aria-hidden', 'true');
            const sx = e.clientX, sy = e.clientY;
            let started = false;
            const over = (x, y) => { const r = K.el.getBoundingClientRect(); return x > r.left - 20 && x < r.right + 20 && y > r.top - 20 && y < r.bottom + 20; };
            const move = ev => {
                if (!started && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) { started = true; b._dragged = true; ensureVisible(); document.body.appendChild(ghost); }
                if (!started) return;
                ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
                K.el.classList.toggle('drop-ok', over(ev.clientX, ev.clientY));
            };
            const up = ev => {
                removeEventListener('pointermove', move); removeEventListener('pointerup', up);
                K.el.classList.remove('drop-ok');
                if (!started) return;
                ghost.remove();
                if (over(ev.clientX, ev.clientY)) feed(b.dataset.treat);
                else say('hey, that was for me :plead:');
                setTimeout(() => { b._dragged = false; }, 0);
            };
            addEventListener('pointermove', move); addEventListener('pointerup', up);
        });
    });

    /* ---------- dock (keyboard parity) ---------- */
    const toggle = $('.pet-toggle'), panel = $('#pet-panel');
    toggle.addEventListener('click', () => {
        const open = panel.hidden;
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', open);
        if (open) { ensureVisible(); say('hiii ♡'); }
    });
    $$('.pet-actions button').forEach(b => b.addEventListener('click', () => {
        ensureVisible();
        const act = b.dataset.act;
        if (act === 'pat') { const [x, y] = centerOf(K.el); burst(x, y, 6, ['♡', '✦'], 20, 50); say(pick(['hehe ♡', 'purr… wait i\'m not a cat :skull:', 'more pats pls'])); blip('click'); emit('pat'); }
        if (act === 'wake') { lastInput = 0; setState('asleep'); wakeUp(); }
        if (act === 'hop') jump(pickSpot());
        if (act === 'game') emit('start-game');
    }));
    addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; toggle.setAttribute('aria-expanded', false); toggle.focus(); } });
}
