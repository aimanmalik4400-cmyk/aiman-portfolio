/* playground.js — C++ playground: preset snippets + a SIMULATED compile (nothing actually compiles) */
import { $, $$, rich, pick, emit, blip, reduce } from './core.js';

const SNIPPETS = [
    {
        file: 'hello.cpp',
        code: `#include <iostream>
using namespace std;

int main() {
    // my very first program ♡
    cout << "Hello, World! ♡" << endl;
    return 0;
}`,
        out: 'Hello, World! ♡'
    },
    {
        file: 'hearts.cpp',
        code: `#include <iostream>
using namespace std;

int main() {
    // a loop that prints hearts
    for (int row = 1; row <= 5; row++) {
        for (int i = 0; i < row; i++) {
            cout << "♡ ";
        }
        cout << endl;
    }
    return 0;
}`,
        out: '♡ \n♡ ♡ \n♡ ♡ ♡ \n♡ ♡ ♡ ♡ \n♡ ♡ ♡ ♡ ♡ '
    },
    {
        file: 'fizzbuzz.cpp',
        code: `#include <iostream>
using namespace std;

int main() {
    for (int i = 1; i <= 15; i++) {
        if (i % 15 == 0)     cout << "FizzBuzz";
        else if (i % 3 == 0) cout << "Fizz";
        else if (i % 5 == 0) cout << "Buzz";
        else                 cout << i;
        cout << endl;
    }
    return 0;
}`,
        out: Array.from({ length: 15 }, (_, k) => { const i = k + 1; return i % 15 === 0 ? 'FizzBuzz' : i % 3 === 0 ? 'Fizz' : i % 5 === 0 ? 'Buzz' : String(i); }).join('\n')
    },
    {
        file: 'student.cpp',
        code: `#include <iostream>
#include <string>
using namespace std;

struct Student {
    string name;
    int semester;
    string vibe;
};

int main() {
    Student me = {"Aiman", 1, "goth-cute ♡"};
    cout << "name: " << me.name << endl;
    cout << "semester: " << me.semester << endl;
    cout << "vibe: " << me.vibe << endl;
    return 0;
}`,
        out: 'name: Aiman\nsemester: 1\nvibe: goth-cute ♡'
    }
];

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function highlight(code) {
    return esc(code)
        .replace(/(\/\/[^\n]*)/g, '\u0001c$1\u0002')
        .replace(/("(?:[^"\\]|\\.)*")/g, '\u0001s$1\u0002')
        .replace(/\b(int|return|for|if|else|using|namespace|struct)\b/g, '\u0001k$1\u0002')
        .replace(/\b(string|cout|endl|std|main)\b/g, '\u0001t$1\u0002')
        .replace(/(#include)/g, '\u0001k$1\u0002')
        .replace(/\b(\d+)\b/g, '\u0001n$1\u0002')
        .replace(/\u0001(\w)/g, '<span class="$1">').replace(/\u0002/g, '</span>');
}

export const ranSnippets = new Set();
export function initPlayground() {
    const tabs = $('.pg-tabs'), code = $('.pg-code code'), out = $('.pg-out'), run = $('.pg-run');
    if (!tabs) return;
    let cur = 0, busy = false;
    SNIPPETS.forEach((s, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.role = 'tab'; b.textContent = s.file; b.id = 'pg-tab-' + i;
        b.setAttribute('aria-selected', i === 0);
        b.addEventListener('click', () => select(i));
        b.addEventListener('keydown', e => {
            const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (!d) return;
            const n = (i + d + SNIPPETS.length) % SNIPPETS.length;
            select(n); tabs.children[n].focus();
        });
        tabs.appendChild(b);
    });
    function select(i) {
        if (busy) return;
        cur = i;
        [...tabs.children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
        code.innerHTML = highlight(SNIPPETS[i].code);
        out.innerHTML = '<span class="muted">$ waiting for you to press ▶ …</span>';
        blip('click');
    }
    select(0);

    const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 60) : ms));
    run.addEventListener('click', async () => {
        if (busy) return;
        busy = true; run.disabled = true;
        const s = SNIPPETS[cur];
        const line = (t, cls = '') => { out.insertAdjacentHTML('beforeend', `<span class="${cls}">${rich(t)}</span>\n`); };
        out.innerHTML = '';
        line(`$ g++ ${s.file} -o a.out`, 'muted');
        await wait(350);
        for (const step of ['preprocessing… ✦', 'parsing the vibes…', pick(['counting semicolons… all present (this time)', 'checking for missing braces… found 0 :skull:', 'linking hearts…']), 'optimising cuteness -O2']) {
            line('  ' + step, 'muted'); await wait(300);
        }
        line('compiled with 0 errors, 0 warnings ♡', 'ok');
        await wait(250);
        line('$ ./a.out', 'muted');
        await wait(200);
        for (const l of s.out.split('\n')) { line(l); await wait(90); }
        line(`\n[process exited with code 0] ✦ (simulated output)`, 'muted');
        blip('win');
        ranSnippets.add(s.file);
        emit('cpp-run', { file: s.file, all: ranSnippets.size === SNIPPETS.length });
        busy = false; run.disabled = false;
    });
}
export { SNIPPETS };
