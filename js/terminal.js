/* terminal.js — a cute in-page terminal: draggable, minimisable, history + tab completion */
import { $, $$, rich, icon, on, emit, toast, scrollToEl, scrollToY, blip, reduce } from './core.js';
import { kuromiParty, summonBat } from './fun.js';
import { toggleTheme } from './settings.js';
import { LIST, ach } from './achievements.js';

const SECTIONS = ['intro', 'about', 'education', 'experience', 'learning', 'loves', 'desk', 'skills', 'contact'];
const FILES = {
    'about.txt': 'aiman malik ♡ 19. first-semester BSCS @ Air University, Islamabad.\n~2 years of teaching. goth-cute. learning C++ one semicolon at a time.',
    'skills.txt': 'communication · teaching · time management · teamwork\ncreativity · problem solving · C++ learning · adaptability',
    'hello.cpp': '#include <iostream>\nint main() { std::cout << "Hello, World! ♡"; }',
    'contact.txt': 'email: aimanmalik4400@gmail.com\ninstagram: @aim.an9110 (https://www.instagram.com/aim.an9110/)'
};
const CMDS = ['help', 'whoami', 'aiman', 'ls', 'cd', 'cat', 'g++', 'sudo', 'kuromi', 'bats', 'theme', 'radio', 'fortune', 'game', 'xray', 'stickers', 'achievements', 'contact', 'socials', 'clear', 'exit', 'rm', 'date', 'echo'];

export function initTerminal() {
    const win = document.createElement('div');
    win.className = 'term'; win.hidden = true;
    win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', 'terminal');
    win.innerHTML = `
        <div class="term-bar">
            <button type="button" class="tl tl-close" aria-label="close terminal"></button>
            <button type="button" class="tl tl-min" aria-label="minimise terminal"></button>
            <button type="button" class="tl tl-max" aria-label="expand terminal"></button>
            <span class="term-title">aiman@little-world: ~</span>
        </div>
        <div class="term-body" aria-live="polite"></div>
        <form class="term-line"><label for="term-in" class="prompt">♡ ~ $</label><input id="term-in" autocomplete="off" spellcheck="false" autocapitalize="off"></form>`;
    document.body.appendChild(win);
    const body = $('.term-body', win), input = $('#term-in', win), bar = $('.term-bar', win);
    const hist = []; let hi = 0, opener = null;

    const print = (t, cls = '') => {
        const p = document.createElement('div');
        p.className = 'tl-out ' + cls; p.innerHTML = rich(t);
        body.appendChild(p); body.scrollTop = body.scrollHeight;
    };
    const printLink = (label, href) => {
        const a = document.createElement('a');
        a.href = href; a.innerHTML = rich(label); a.className = 'tl-out';
        if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', label + ' (opens in a new tab)'); }
        body.appendChild(a); body.appendChild(document.createElement('br'));
    };
    const contact = () => {
        print('✦ say hi ✦', 'ok');
        printLink(':mail: aimanmalik4400@gmail.com', 'mailto:aimanmalik4400@gmail.com');
        printLink('✦ instagram @aim.an9110', 'https://www.instagram.com/aim.an9110/');
    };

    function open() {
        if (!win.hidden && !win.classList.contains('min')) { input.focus(); return; }
        opener = document.activeElement;
        win.hidden = false; win.classList.remove('min');
        if (!body.childElementCount) print('welcome to aiman\'s little world ✦ type `help` ♡', 'ok');
        input.focus();
        emit('terminal-opened');
    }
    function close() { win.hidden = true; opener?.focus?.(); }
    on('terminal-open', open);
    $('.term-toggle')?.addEventListener('click', open);
    $('.tl-close', win).addEventListener('click', close);
    $('.tl-min', win).addEventListener('click', () => win.classList.toggle('min'));
    $('.tl-max', win).addEventListener('click', () => win.classList.toggle('max'));
    addEventListener('keydown', e => {
        if (e.key === '`' && !e.target.closest('input, textarea')) { e.preventDefault(); win.hidden ? open() : close(); }
        if (e.key === 'Escape' && !win.hidden && win.contains(document.activeElement)) close();
    });

    /* drag by the title bar */
    bar.addEventListener('pointerdown', e => {
        if (e.target.closest('button')) return;
        const r = win.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
        const mv = ev => { win.style.left = Math.max(0, Math.min(innerWidth - 80, ev.clientX - ox)) + 'px'; win.style.top = Math.max(0, Math.min(innerHeight - 40, ev.clientY - oy)) + 'px'; win.style.right = 'auto'; win.style.bottom = 'auto'; };
        const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
        addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });

    const run = raw => {
        const line = raw.trim();
        print('♡ ~ $ ' + line, 'cmd');
        if (!line) return;
        const [cmd, ...args] = line.split(/\s+/);
        const arg = args.join(' ');
        blip('click');
        switch (cmd) {
            case 'help': print('commands:\n  whoami · aiman · ls · cd <section> · cat <file> · g++ hello.cpp && ./a.out\n  sudo hire aiman · kuromi · bats · theme · radio · fortune · game · xray\n  stickers · achievements · contact · socials · date · echo · clear · exit'); break;
            case 'whoami': print('a curious visitor ♡ (and aiman is a first-semester CS student who used to teach)'); break;
            case 'aiman': print('✦ Aiman Malik · 19 · BSCS Sem 01 @ Air University, Islamabad\n♡ ~2 yrs teaching · C++ learner · goth-cute sketchbook keeper'); break;
            case 'radio': emit('radio-toggle'); print('♪ toggled lo-fi study radio ✦'); break;
            case 'fortune': {
                const f = ['your next C++ build will compile on the first try ✦', 'chai + patience solves 99% of bugs ♡', 'kuromi approves of your energy today ✧', 'a tiny break now = 2x focus after ☾'];
                print(':moon: ' + f[Math.floor(Math.random() * f.length)], 'ok');
                break;
            }
            case 'ls': print(SECTIONS.map(s => s + '/').join('  ') + '\n' + Object.keys(FILES).join('  ')); break;
            case 'cd': {
                const s = arg.replace(/[/~.]/g, '') || 'intro';
                if (!SECTIONS.includes(s)) { print(`cd: no such section: ${s} :skull:`, 'err'); break; }
                print('→ flying to ' + s + ' ✦');
                s === 'intro' ? scrollToY(0) : scrollToEl(document.getElementById(s), 0);
                break;
            }
            case 'cat': FILES[arg] ? print(FILES[arg]) : print(`cat: ${arg || '?'}: no such file (try about.txt or skills.txt)`, 'err'); break;
            case 'g++':
                if (/hello\.cpp/.test(line)) { print('compiling hello.cpp… ✦'); setTimeout(() => print(/\.\/a\.out/.test(line) ? 'Hello, World! ♡' : 'done. now run ./a.out', 'ok'), 500); }
                else print('g++: fatal error: no input files (try: g++ hello.cpp && ./a.out)', 'err');
                break;
            case './a.out': print('Hello, World! ♡', 'ok'); break;
            case 'sudo':
                if (/hire\s+aiman/i.test(arg)) {
                    print('[sudo] password for you: ********');
                    setTimeout(() => print('permission granted ✦✦✦', 'ok big'), 500);
                    setTimeout(() => { kuromiParty('hire'); scrollToEl(document.getElementById('contact'), 0); contact(); }, 1100);
                } else print('nice try :skull: (psst: sudo hire aiman)', 'err');
                break;
            case 'kuromi': kuromiParty('terminal'); print(':party: party started'); break;
            case 'bats': for (let i = 0; i < 5; i++) setTimeout(summonBat, i * 220); print(':bat::bat::bat:'); break;
            case 'theme': toggleTheme(); print('theme: ' + document.documentElement.dataset.theme); break;
            case 'game': close(); emit('start-game'); break;
            case 'xray': emit('xray-toggle'); print('x-ray toggled ✦ (press X too)'); break;
            case 'stickers': emit('stickers-open'); print(':book: sticker book opened'); break;
            case 'achievements': print(LIST.map(([id, name, g]) => (ach.got.has(id) ? `${g} ${name}` : ':lock: ???')).join('\n') + `\n${ach.got.size}/${LIST.length} found`); break;
            case 'contact': case 'socials': contact(); break;
            case 'date': print(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Karachi' }) + ' (Islamabad)'); break;
            case 'echo': print(arg || '…'); break;
            case 'clear': body.innerHTML = ''; break;
            case 'exit': close(); break;
            case 'rm':
                if (/-rf\s+\/?/.test(arg)) { print('rm: absolutely not.', 'err'); emit('nope'); }
                else print('rm: what are you trying to delete?? :skull:', 'err');
                break;
            default: print(`${cmd}: command not found. type \`help\` ♡`, 'err');
        }
    };
    $('.term-line', win).addEventListener('submit', e => {
        e.preventDefault();
        const v = input.value;
        if (v.trim()) { hist.push(v); hi = hist.length; }
        input.value = '';
        run(v);
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); input.value = hist[hi]; }
        else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; }
        else if (e.key === 'Tab' && input.value) {
            const parts = input.value.split(' ');
            const last = parts.pop();
            const pool = parts.length ? (parts[0] === 'cd' ? SECTIONS : parts[0] === 'cat' ? Object.keys(FILES) : []) : CMDS;
            const hits = pool.filter(c => c.startsWith(last));
            if (hits.length) { e.preventDefault(); if (hits.length === 1) input.value = [...parts, hits[0]].join(' ') + (parts.length ? '' : ' '); else print(hits.join('  ')); }
        }
    });

    /* rm -rf: kuromi sprints across yelling NOPE */
    on('nope', () => {
        const k = document.createElement('div');
        k.className = 'nope-run'; k.setAttribute('aria-hidden', 'true');
        k.innerHTML = '<span>NOPE ' + icon('skull') + '</span><img src="kuromi-sm.webp" alt="">';
        document.body.appendChild(k);
        const a = k.animate([{ transform: 'translateX(-160px)' }, { transform: `translateX(${innerWidth + 160}px)` }], { duration: reduce ? 1 : 1600, easing: 'ease-in' });
        a.onfinish = () => k.remove();
        toast('NOPE :skull: nothing was deleted');
    });
}
