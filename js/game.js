/* game.js — opt-in 30s "catch kuromi" mini-game: HUD, combo, speed-up, local high score, pookie rank */
import { $, rand, store, on, emit, toast, blip, burst, centerOf, reduce } from './core.js';
import { K, jump, pickSpot, say } from './kuromi.js';

export const game = { running: false };

const RANKS = [[40, 'S'], [28, 'A'], [18, 'B'], [8, 'C'], [0, 'D']];

export function initGame() {
    const hud = $('.game-hud'), res = $('.game-result');
    const tEl = $('.g-time'), sEl = $('.g-score'), cEl = $('.g-combo');
    let score = 0, combo = 1, left = 30, timer = 0, hopper = 0, lastCatch = 0, opener = null;

    const nextHop = () => {
        clearTimeout(hopper);
        if (!game.running) return;
        const speed = Math.max(380, 1400 - score * 28);
        jump(pickSpot(), { dur: reduce ? 0 : Math.max(320, 720 - score * 12), height: rand(60, 160) });
        hopper = setTimeout(nextHop, speed + rand(0, 300));
    };

    function start() {
        if (game.running) return;
        opener = document.activeElement;
        res.hidden = true;
        game.running = true; K.busy = true;
        score = 0; combo = 1; left = 30;
        sEl.textContent = 0; cEl.textContent = 'x1'; tEl.textContent = left;
        hud.hidden = false;
        document.documentElement.classList.add('gaming');
        K.el.classList.add('show');
        toast('catch kuromi! 30 seconds, go go go ✦');
        say('you\'ll never catch me :skull:');
        K.el.focus({ preventScroll: true });
        timer = setInterval(() => {
            left--; tEl.textContent = left;
            if (left <= 0) end();
        }, 1000);
        setTimeout(nextHop, 600);
        emit('game-start');
    }

    function end(quit = false) {
        if (!game.running) return;
        game.running = false; K.busy = false;
        clearInterval(timer); clearTimeout(hopper);
        hud.hidden = true;
        document.documentElement.classList.remove('gaming');
        if (quit) { toast('game quit ♡'); opener?.focus?.(); return; }
        const best = store.get('best', 0);
        const isBest = score > best;
        if (isBest) store.set('best', score);
        const rank = RANKS.find(([min]) => score >= min)[1];
        $('.gr-score').textContent = `you caught kuromi ${score} times`;
        $('.gr-rank').textContent = `pookie rank: ${rank}`;
        $('.gr-best').textContent = isBest ? '✦ new high score! ✦' : `best: ${Math.max(best, score)}`;
        res.hidden = false;
        $('.g-again').focus();
        blip('win');
        emit('game-end', { score, rank });
    }

    /* catching during a game replaces the normal click */
    K.onClick = () => {
        if (!game.running) return true;
        const now = performance.now();
        combo = now - lastCatch < 1600 ? Math.min(combo + 1, 5) : 1;
        lastCatch = now;
        score += combo;
        sEl.textContent = score; cEl.textContent = 'x' + combo;
        const [x, y] = centerOf(K.el);
        burst(x, y, 6 + combo * 2, ['♡', ':skull:', '✦'], 30, 80);
        blip('catch');
        emit('kuromi-caught-game', score);
        nextHop();
        return false;
    };

    $('.g-quit').addEventListener('click', () => end(true));
    $('.g-again').addEventListener('click', start);
    $('.g-close').addEventListener('click', () => { res.hidden = true; opener?.focus?.(); });
    addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (game.running) end(true);
        else if (!res.hidden) { res.hidden = true; opener?.focus?.(); }
    });
    on('start-game', start);
}
