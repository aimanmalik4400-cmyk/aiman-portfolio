/* settings.js — theme switch (midnight / sweet dreams), sound toggle, custom right-click menu ✦ */
import { $, $$, icon, store, sound, blip, emit, on, toast, rand } from './core.js';
import { summonBat } from './fun.js';

export function setTheme(t, animate = true) {
    const apply = () => {
        document.documentElement.dataset.theme = t;
        const btn = $('.theme-toggle');
        const sweet = t === 'sweet';
        btn.setAttribute('aria-pressed', sweet);
        btn.setAttribute('aria-label', sweet ? 'switch to midnight (dark) theme' : 'switch to sweet dreams (light) theme');
        btn.firstElementChild.innerHTML = icon(sweet ? 'cloud' : 'moon');
        $('meta[name="theme-color"]').content = sweet ? '#fff4fa' : '#100b18';
    };
    if (animate && document.startViewTransition && !document.documentElement.classList.contains('calm')) document.startViewTransition(apply);
    else apply();
    store.set('theme', t);
    emit('theme', t);
}
export const toggleTheme = () => setTheme(document.documentElement.dataset.theme === 'sweet' ? 'midnight' : 'sweet');

export function initSettings() {
    /* theme: saved choice → system preference */
    const saved = store.get('theme', null);
    setTheme(saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'sweet' : 'midnight'), false);
    $('.theme-toggle').addEventListener('click', () => { toggleTheme(); blip('click'); });

    /* sound: OFF by default */
    const sb = $('.sound-toggle');
    const showSound = v => {
        sb.setAttribute('aria-pressed', v);
        sb.setAttribute('aria-label', 'sound effects: ' + (v ? 'on' : 'off'));
        sb.firstElementChild.innerHTML = icon(v ? 'sound' : 'mute');
    };
    showSound(sound.on);
    sb.addEventListener('click', () => { sound.on = !sound.on; showSound(sound.on); if (sound.on) blip('win'); toast(sound.on ? 'sound on ♪ tiny blips only' : 'sound off :mute:'); });

    /* custom right-click menu (hold shift for the native one) */
    const menu = $('.ctx-menu');
    let ctxSection = null;
    const close = () => { menu.hidden = true; };
    addEventListener('contextmenu', e => {
        if (e.shiftKey || e.target.closest('input, textarea, a')) return;
        e.preventDefault();
        ctxSection = e.target.closest('section[id]')?.id || 'intro';
        menu.hidden = false;
        const w = menu.offsetWidth, h = menu.offsetHeight;
        menu.style.left = Math.min(e.clientX, innerWidth - w - 8) + 'px';
        menu.style.top = Math.min(e.clientY, innerHeight - h - 8) + 'px';
        menu.querySelector('button').focus();
        emit('right-click');
    });
    addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target)) close(); });
    addEventListener('scroll', close, { passive: true });
    menu.addEventListener('keydown', e => {
        const items = $$('button', menu), i = items.indexOf(document.activeElement);
        if (e.key === 'Escape') { close(); }
        if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    menu.addEventListener('click', async e => {
        const b = e.target.closest('button');
        if (!b) return;
        close();
        const act = b.dataset.ctx;
        if (act === 'copy') {
            const url = location.href.split('#')[0] + '#' + ctxSection;
            try { await navigator.clipboard.writeText(url); toast('link copied ♡ ' + '#' + ctxSection); }
            catch { toast('couldn\'t copy, here it is: #' + ctxSection); }
        }
        if (act === 'xray') emit('xray-toggle');
        if (act === 'bats') { for (let i = 0; i < 5; i++) setTimeout(summonBat, i * rand(150, 350)); toast(':bat: bats summoned :skull:'); emit('bats-summoned'); }
        if (act === 'terminal') emit('terminal-open');
    });
}
