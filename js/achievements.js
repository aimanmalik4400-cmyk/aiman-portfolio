/* achievements.js — "secrets found: n / 15" with a footer ring, toast + confetti badge, persisted */
import { $, rich, store, on, emit, toast, burst, blip, pkTime } from './core.js';

export const LIST = [
    ['terminal', 'found the terminal', ':bow:', 'press ` or the :bow: button'],
    ['xray', 'x-ray vision', ':xray:', 'press X'],
    ['catcher', 'caught 5 kuromis', ':heart:', 'click her five times'],
    ['fed', 'fed kuromi', ':strawberry:', 'drag her a treat'],
    ['woke', 'woke her up', ':alarm:', 'let her fall asleep, then wake her'],
    ['scroll100', 'scrolled 100 m', ':ruler:', 'keep scrolling…'],
    ['typed', 'typed "kuromi"', ':keyboard:', 'just type her name'],
    ['konami', 'konami code', ':game:', '↑↑↓↓←→←→BA'],
    ['night', 'visited at night', ':moon:', 'come back after 10pm (Islamabad)'],
    ['reader', 'read every education page', ':books:', 'turn every page'],
    ['idcard', 'flipped the ID card', ':idcard:', 'hover or press the ID'],
    ['popper', 'popped 10 trinkets', ':boom:', 'click the 3D hero trinkets'],
    ['rightclick', 'right-clicked', ':mouse:', 'right-click anywhere'],
    ['comeback', 'came back after leaving the tab', ':plead:', 'switch tabs and return'],
    ['stickers', 'found every sticker', ':book:', 'look closely around the page'],
    ['portrait', 'poked aiman\'s card', ':heart:', 'click aiman\'s portrait card'],
    ['fortune', 'drew a fortune', ':moon:', 'draw a daily pookie fortune'],
    ['guestbook', 'pinned a note', ':pen:', 'leave a note on aiman\'s wall']
];
export const ach = { got: new Set(store.get('ach', [])) };

export function unlock(id) {
    if (ach.got.has(id)) return;
    const a = LIST.find(x => x[0] === id);
    if (!a) return;
    ach.got.add(id);
    store.set('ach', [...ach.got]);
    toast(`${a[2]} secret unlocked: ${a[1]} (${ach.got.size}/${LIST.length})`, 3000);
    const badge = document.createElement('div');
    badge.className = 'badge-pop'; badge.innerHTML = rich(a[2]); badge.setAttribute('aria-hidden', 'true');
    document.body.appendChild(badge);
    setTimeout(() => badge.remove(), 2200);
    burst(innerWidth / 2, innerHeight - 90, 18, [':party:', '✦', '♡', a[2]], 60, 160);
    blip('win');
    render();
    emit('achievement', id);
}

function render() {
    const ring = $('.ach-ring');
    if (!ring) return;
    ring.style.setProperty('--pct', ach.got.size / LIST.length);
    $('.ach-count').textContent = `${ach.got.size} / ${LIST.length}`;
    ring.setAttribute('aria-label', `secrets found: ${ach.got.size} of ${LIST.length}. open the list`);
}

export function initAchievements() {
    render();
    on('terminal-opened', () => unlock('terminal'));
    on('xray-on', () => unlock('xray'));
    on('kuromi-caught', n => n >= 5 && unlock('catcher'));
    on('fed-kuromi', () => unlock('fed'));
    on('woke-kuromi', () => unlock('woke'));
    on('odometer', m => m >= 100 && unlock('scroll100'));
    on('typed-kuromi', () => unlock('typed'));
    on('konami', () => unlock('konami'));
    on('read-all-pages', () => unlock('reader'));
    on('id-flip', () => unlock('idcard'));
    on('trinket-pop', n => n >= 10 && unlock('popper'));
    on('right-click', () => unlock('rightclick'));
    on('comeback', () => unlock('comeback'));
    on('all-stickers', () => unlock('stickers'));
    on('portrait-sparkle', () => unlock('portrait'));
    on('fortune-drawn', () => unlock('fortune'));
    on('guestbook-signed', () => unlock('guestbook'));
    const { h } = pkTime();
    if (h >= 22 || h < 5) setTimeout(() => unlock('night'), 4000);

    /* konami */
    const K = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let i = 0;
    addEventListener('keydown', e => {
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        i = k === K[i] ? i + 1 : (k === K[0] ? 1 : 0);
        if (i === K.length) { i = 0; emit('konami'); toast('↑↑↓↓←→←→BA… cheat mode: infinite pookie :game:'); }
    });
    $('.ach-ring')?.addEventListener('click', () => emit('cheatsheet-open'));
}
