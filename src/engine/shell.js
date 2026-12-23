// Runs one game definition: HUD, start and game-over screens, input,
// best scores, the frame loop and cleanup.
//
// A definition is either
//   { w, h, pad, start, canvas(g) => ({ update, draw, down, move, up, key, keyup }) }
// or
//   { dom(g) }
// Canvas update() runs at a fixed 60 steps per second.

import { el, rand } from './util.js';
import { sfx, isMuted, toggleMuted } from './sound.js';

const STEP = 1000 / 60;

const KEYMAP = {
  arrowleft: 'left', a: 'left',
  arrowright: 'right', d: 'right',
  arrowup: 'up', w: 'up',
  arrowdown: 'down', s: 'down',
  ' ': 'space', enter: 'space',
};
const NAV = ['left', 'right', 'up', 'down', 'space'];

const PADS = {
  dpad: ['left', 'up', 'down', 'right'],
  dpadfire: ['left', 'up', 'down', 'right', 'space'],
  lr: ['left', 'right'],
  lrfire: ['left', 'right', 'space'],
  ud: ['up', 'down'],
  fire: ['space'],
};
const PAD_LABELS = { left: '◀', right: '▶', up: '▲', down: '▼', space: '●' };

export function getBest(id) {
  try {
    const v = localStorage.getItem(`arcade.best.${id}`);
    return v === null ? null : Number(v);
  } catch {
    return null;
  }
}

// The best score as it was shown in the game, e.g. "12s".
export function getBestText(id) {
  try {
    return localStorage.getItem(`arcade.bestText.${id}`);
  } catch {
    return null;
  }
}

// Returns true when an earlier best was beaten.
function saveBest(id, value, lowerBetter, format) {
  // Scoring nothing is not a record.
  if (!lowerBetter && !(value > 0)) return false;
  const prev = getBest(id);
  const better = prev === null || (lowerBetter ? value < prev : value > prev);
  if (better) {
    try {
      localStorage.setItem(`arcade.best.${id}`, String(value));
      localStorage.setItem(`arcade.bestText.${id}`, `Best ${format(value)}`);
    } catch {
      // ignore
    }
  }
  return better && prev !== null;
}

export function runGame(container, meta, def) {
  const hud = el('div', 'hud', container);
  const scoreEl = el('span', 'hud-score', hud);
  const infoEl = el('span', 'hud-info', hud);
  const bestEl = el('span', 'hud-best', hud);
  const soundBtn = el('button', 'btn small', hud, isMuted() ? '🔇' : '🔊');
  soundBtn.setAttribute('aria-label', 'Toggle sound');
  const restartBtn = el('button', 'btn small', hud, 'Restart');
  const box = el('div', def.canvas ? 'stage-box' : 'stage-box dom', container);

  let session = null;
  const fmt = (v) => (def.format ? def.format(v) : v);
  const showBest = () => {
    const best = getBest(meta.id);
    bestEl.textContent = best === null ? '' : `Best: ${fmt(best)}`;
  };

  function clearTimers(s) {
    for (const t of s.timers) {
      clearTimeout(t);
      clearInterval(t);
    }
    s.timers.length = 0;
  }

  function stop() {
    if (!session) return;
    cancelAnimationFrame(session.raf);
    clearTimers(session);
    for (const off of session.offs) off();
    session = null;
  }

  function start(autoplay) {
    stop();
    box.innerHTML = '';
    scoreEl.textContent = '';
    infoEl.textContent = '';
    showBest();

    const s = { raf: 0, timers: [], offs: [], state: 'ready', score: null, overAt: 0 };
    session = s;
    const overlay = el('div', 'overlay hidden');

    const on = (target, type, fn) => {
      target.addEventListener(type, fn);
      s.offs.push(() => target.removeEventListener(type, fn));
    };

    function showOverlay(title, message, label, action) {
      overlay.innerHTML = '';
      const card = el('div', 'overlay-card', overlay);
      el('h2', '', card, title);
      if (message) el('p', '', card, message);
      const button = el('button', 'btn primary', card, label);
      button.addEventListener('click', (e) => {
        e.stopPropagation();
        action();
      });
      overlay.classList.remove('hidden');
    }

    function finish(message, opts) {
      if (s.state === 'over' || session !== s) return;
      s.state = 'over';
      s.overAt = performance.now();
      if (def.dom) clearTimers(s);
      sfx(opts.win ? 'win' : 'lose');
      // "Lower is better" games (moves, time) only record finished runs.
      let value = null;
      if ('score' in opts) value = opts.score;
      else if (!def.lowerBetter || opts.win) value = s.score;
      const beaten = value !== null && saveBest(meta.id, value, def.lowerBetter, fmt);
      showBest();
      showOverlay(
        opts.title || (opts.win ? 'You win!' : 'Game over'),
        `${message}${beaten ? ' New best!' : ''}`,
        'Play again',
        () => start(true),
      );
    }

    const g = {
      on,
      sfx,
      after(ms, fn) {
        const t = setTimeout(fn, ms);
        s.timers.push(t);
        return t;
      },
      every(ms, fn) {
        const t = setInterval(fn, ms);
        s.timers.push(t);
        return t;
      },
      get score() {
        return s.score ?? 0;
      },
      get isOver() {
        return s.state === 'over';
      },
      set(v) {
        s.score = v;
        scoreEl.textContent = `${def.label || 'Score'}: ${fmt(v)}`;
      },
      add(n = 1) {
        g.set((s.score ?? 0) + n);
      },
      info(t) {
        if (infoEl.textContent !== t) infoEl.textContent = t;
      },
      over(message = '', opts = {}) {
        finish(message, opts);
      },
      win(message = '', opts = {}) {
        finish(message, { ...opts, win: true });
      },
    };

    if (def.canvas) setupCanvas(s, g, on, overlay, showOverlay, autoplay);
    else setupDom(s, g, on, overlay);
  }

  function setupCanvas(s, g, on, overlay, showOverlay, autoplay) {
    const { w = 480, h = 360 } = def;
    const canvas = el('canvas', 'game-canvas', box);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.aspectRatio = `${w} / ${h}`;
    canvas.style.width = `min(100%, ${Math.min(720, w * 1.5)}px, ${((66 * w) / h).toFixed(1)}vh)`;
    const c = canvas.getContext('2d');
    box.append(overlay);

    const particles = [];
    let shake = 0;
    Object.assign(g, {
      w,
      h,
      keys: new Set(),
      held: (k) => g.keys.has(k),
      ptr: { x: w / 2, y: h / 2, down: false },
      burst(x, y, color = '#fff', n = 10) {
        for (let i = 0; i < n; i++) {
          particles.push({ x, y, vx: rand(-3, 3), vy: rand(-4, 2), life: 30, color });
        }
      },
      shake(m) {
        shake = Math.max(shake, m);
      },
    });

    const game = def.canvas(g);

    function render() {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shake > 0.4) c.translate(rand(-shake, shake), rand(-shake, shake));
      c.save();
      game.draw(c);
      c.restore();
      for (const p of particles) {
        c.globalAlpha = p.life / 30;
        c.fillStyle = p.color;
        c.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
      c.globalAlpha = 1;
    }

    function step() {
      if (s.state === 'playing') game.update?.();
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.15;
        if (--p.life <= 0) particles.splice(i, 1);
      }
      shake *= 0.85;
    }

    let last = performance.now();
    let acc = 0;
    function frame(now) {
      acc += Math.min(100, Math.max(0, now - last));
      last = now;
      while (acc >= STEP) {
        step();
        acc -= STEP;
      }
      render();
      s.raf = requestAnimationFrame(frame);
    }
    s.raf = requestAnimationFrame(frame);

    function begin() {
      if (s.state !== 'ready') return;
      s.state = 'playing';
      overlay.classList.add('hidden');
    }

    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) * w) / r.width, ((e.clientY - r.top) * h) / r.height];
    };
    on(canvas, 'pointerdown', (e) => {
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Not every pointer can be captured.
      }
      const [x, y] = pos(e);
      Object.assign(g.ptr, { x, y, down: true });
      if (s.state === 'playing') game.down?.(x, y, e.button);
    });
    on(canvas, 'pointermove', (e) => {
      const [x, y] = pos(e);
      g.ptr.x = x;
      g.ptr.y = y;
      if (s.state === 'playing') game.move?.(x, y);
    });
    const release = (e) => {
      const [x, y] = pos(e);
      Object.assign(g.ptr, { x, y, down: false });
      if (s.state === 'playing') game.up?.(x, y);
    };
    on(canvas, 'pointerup', release);
    on(canvas, 'pointercancel', release);
    on(canvas, 'contextmenu', (e) => e.preventDefault());

    const press = (k, repeat) => {
      begin();
      g.keys.add(k);
      game.key?.(k, repeat);
    };
    const lift = (k) => {
      if (g.keys.delete(k)) game.keyup?.(k);
    };
    on(window, 'keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Leave Enter and Space alone on focused links and page controls.
      if (e.target.closest?.('a, input, select, .site-header, .game-head, .hud')) return;
      const raw = e.key.toLowerCase();
      const k = KEYMAP[raw] || raw;
      if (NAV.includes(k)) e.preventDefault();
      if (s.state === 'over') {
        if (k === 'space' && !e.repeat && performance.now() - s.overAt > 600) start(true);
        return;
      }
      if (s.state === 'ready' && !NAV.includes(k)) return;
      press(k, e.repeat);
    });
    on(window, 'keyup', (e) => {
      const raw = e.key.toLowerCase();
      lift(KEYMAP[raw] || raw);
    });
    on(window, 'blur', () => g.keys.clear());

    if (def.pad) {
      const pad = el('div', 'pad', box);
      for (const k of PADS[def.pad]) {
        const b = el('button', 'pad-btn', pad, PAD_LABELS[k]);
        b.setAttribute('aria-label', k);
        on(b, 'pointerdown', (e) => {
          e.preventDefault();
          if (s.state !== 'over') press(k, false);
        });
        for (const type of ['pointerup', 'pointerleave', 'pointercancel']) on(b, type, () => lift(k));
      }
    }

    if (def.start === 'now' || autoplay) {
      s.state = 'playing';
    } else {
      showOverlay(meta.title, meta.help, 'Play', begin);
      on(overlay, 'click', begin);
    }
  }

  function setupDom(s, g, on, overlay) {
    const root = el('div', 'dom-game', box);
    box.append(overlay);
    s.state = 'playing';
    const statusEl = el('p', 'status', root);
    Object.assign(g, {
      root,
      status(t) {
        statusEl.textContent = t;
      },
      el: (tag, cls = '', parent = root, textContent = null) => el(tag, cls, parent, textContent),
      btn(label, fn, parent = root, cls = '') {
        const b = el('button', `btn ${cls}`.trim(), parent, label);
        on(b, 'click', () => {
          if (s.state !== 'over') fn(b);
        });
        return b;
      },
      grid(cols, rows, { size = 48, gap = 4, cls = '', click, alt } = {}) {
        const board = el('div', `board ${cls}`.trim(), root);
        board.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
        board.style.width = `min(100%, ${cols * size + (cols - 1) * gap}px)`;
        board.style.gap = `${gap}px`;
        board.style.setProperty('--cols', cols);
        board.style.setProperty('--font', `${Math.round(size * 0.5)}px`);
        const cells = [];
        for (let i = 0; i < cols * rows; i++) {
          const cell = el('button', 'cell', board);
          if (click) {
            cell.addEventListener('click', () => {
              if (s.state !== 'over') click(i, i % cols, Math.floor(i / cols));
            });
          }
          if (alt) {
            cell.addEventListener('contextmenu', (e) => {
              e.preventDefault();
              if (s.state !== 'over') alt(i, i % cols, Math.floor(i / cols));
            });
          }
          cells.push(cell);
        }
        return { el: board, cells };
      },
      onKey(fn) {
        on(window, 'keydown', (e) => {
          if (s.state === 'over' || e.ctrlKey || e.metaKey || e.altKey) return;
          fn(e.key.length === 1 ? e.key.toLowerCase() : e.key, e);
        });
      },
    });
    const cleanup = def.dom(g);
    if (cleanup) s.offs.push(cleanup);
  }

  restartBtn.addEventListener('click', () => {
    restartBtn.blur();
    start(true);
  });
  soundBtn.addEventListener('click', () => {
    soundBtn.textContent = toggleMuted() ? '🔇' : '🔊';
    soundBtn.blur();
  });

  start(false);
  return stop;
}
