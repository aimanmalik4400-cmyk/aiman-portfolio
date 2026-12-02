import { pick, reduce, fine, burst, blip, emit, centerOf, $ } from './core.js';

const QUOTES = ['hehe you found me ♡','main character energy ✦','ship it, then snack','compiling cuteness…','0 bugs, 100% sparkle','you are doing great ✧','one more commit ♡'];

export function initPortrait() {
  const card = $('.portrait-card');
  if (!card) return;
  const bubble = $('.portrait-bubble');
  const flipBtn = $('.portrait-flip-btn');
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;

  const apply = () => {
    cx += (tx - cx) * 0.15; cy += (ty - cy) * 0.15;
    card.style.setProperty('--rx', cx.toFixed(2) + 'deg');
    card.style.setProperty('--ry', cy.toFixed(2) + 'deg');
    raf = (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) ? requestAnimationFrame(apply) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(apply); };

  if (fine && !reduce) {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      ty = (px - 0.5) * 22; tx = (0.5 - py) * 18;
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      card.classList.add('tilting');
      kick();
    });
    card.addEventListener('pointerleave', () => {
      tx = ty = 0; card.classList.remove('tilting'); kick();
    });
  }

  const sparkle = () => {
    const [x, y] = centerOf(card);
    burst(x, y);
    blip('pop');
    if (bubble) bubble.textContent = pick(QUOTES);
    emit('portrait-sparkle');
  };
  const flip = () => card.classList.toggle('flipped');

  card.addEventListener('click', sparkle);
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sparkle(); }
    else if (e.key === 'r' || e.key === 'R') flip();
  });
  if (flipBtn) flipBtn.addEventListener('click', e => { e.stopPropagation(); flip(); });
}
