/* stickers.js — hidden stickers → sticker book drawer → drag them onto the page (persisted per viewer) */
import { $, $$, rich, rand, store, emit, toast, blip, burst, centerOf } from './core.js';

const ALL = { bow: ':bow:', skull: ':skull:', star: ':star:', bat: ':bat:', heart: ':sheart:', moon: ':moon:' };
export const stickers = { found: new Set(store.get('stickers', [])), total: Object.keys(ALL).length };

export function initStickers() {
    const tab = $('.sticker-tab'), book = $('#sticker-book'), grid = $('.sb-grid'), count = $('.sticker-count'), layer = $('.placed-stickers');
    let placed = store.get('placed', []);

    const save = () => { store.set('stickers', [...stickers.found]); store.set('placed', placed); };
    const render = () => {
        count.textContent = `${stickers.found.size}/${stickers.total}`;
        grid.innerHTML = '';
        for (const [id, g] of Object.entries(ALL)) {
            const li = document.createElement('li');
            const b = document.createElement('button');
            b.type = 'button';
            const has = stickers.found.has(id);
            b.innerHTML = has ? rich(g) : '?';
            b.disabled = !has;
            b.setAttribute('aria-label', has ? `${id} sticker: drag onto the page or press to place` : 'not found yet');
            if (has) wireDrag(b, id);
            li.appendChild(b); grid.appendChild(li);
        }
        $$('.hidden-sticker').forEach(h => h.classList.toggle('found', stickers.found.has(h.dataset.sticker)));
    };

    /* page-space placement */
    const drawPlaced = () => {
        layer.innerHTML = '';
        placed.forEach((p, i) => {
            const el = document.createElement('span');
            el.className = 'placed'; el.innerHTML = rich(ALL[p.id]);
            el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; el.style.rotate = p.r + 'deg';
            el.addEventListener('pointerdown', e => {
                e.preventDefault();
                const ox = e.pageX - p.x, oy = e.pageY - p.y;
                const mv = ev => { p.x = ev.pageX - ox; p.y = ev.pageY - oy; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; };
                const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); save(); };
                addEventListener('pointermove', mv); addEventListener('pointerup', up);
            });
            el.addEventListener('dblclick', () => { placed.splice(i, 1); save(); drawPlaced(); });
            layer.appendChild(el);
        });
    };
    const place = (id, pageX, pageY) => {
        placed.push({ id, x: Math.round(pageX - 20), y: Math.round(pageY - 24), r: Math.round(rand(-20, 20)) });
        if (placed.length > 40) placed.shift();
        save(); drawPlaced(); blip('pop');
        emit('sticker-placed');
    };

    function wireDrag(b, id) {
        b.addEventListener('click', () => { if (b._dragged) return; place(id, innerWidth / 2 + rand(-120, 120) + scrollX, scrollY + innerHeight / 2 + rand(-100, 100)); });
        b.addEventListener('pointerdown', e => {
            b._dragged = false;
            const ghost = document.createElement('span');
            ghost.className = 'drag-treat'; ghost.innerHTML = rich(ALL[id]);
            const sx = e.clientX, sy = e.clientY;
            let on = false;
            const mv = ev => {
                if (!on && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) { on = true; b._dragged = true; document.body.appendChild(ghost); }
                if (on) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; }
            };
            const up = ev => {
                removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
                if (on) { ghost.remove(); if (!book.contains(document.elementFromPoint(ev.clientX, ev.clientY))) place(id, ev.pageX, ev.pageY); }
                setTimeout(() => { b._dragged = false; }, 0);
            };
            addEventListener('pointermove', mv); addEventListener('pointerup', up);
        });
    }

    $$('.hidden-sticker').forEach(h => h.addEventListener('click', () => {
        const id = h.dataset.sticker;
        if (stickers.found.has(id)) return;
        stickers.found.add(id);
        const [x, y] = centerOf(h);
        burst(x, y, 12, [ALL[id], '✦', '♡'], 40, 90);
        blip('win');
        toast(`sticker found: ${ALL[id]} (${stickers.found.size}/${stickers.total}) open the :book: book`);
        save(); render();
        emit('sticker-found', stickers.found.size);
        if (stickers.found.size === stickers.total) emit('all-stickers');
    }));

    const setOpen = open => { book.hidden = !open; tab.setAttribute('aria-expanded', open); if (open) book.querySelector('button:not(:disabled)')?.focus(); };
    tab.addEventListener('click', () => setOpen(book.hidden));
    addEventListener('keydown', e => { if (e.key === 'Escape' && !book.hidden) { setOpen(false); tab.focus(); } });
    $('.sb-peel').addEventListener('click', () => { placed = []; save(); drawPlaced(); toast('all peeled off ♡'); });

    render(); drawPlaced();
    return { open: () => setOpen(true) };
}
