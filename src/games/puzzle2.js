import { rand, randInt, pick, clamp, dist, range, shuffle, rect, circle, line, text, emoji, bg, PAL } from '../engine/util.js';
import {
  makePipes, rotatePipe, wetPipes, makeWater, canPour, pour, sorted, makeTakuzu, takuzuValid,
  makeUnblock, carRange, makeFlow, makeMirrors, traceLaser,
} from '../engine/puzzles.js';
import { WORDS } from '../engine/words.js';

const pipes = {
  lowerBetter: true,
  label: 'Turns',
  dom(g) {
    const N = 6;
    const tiles = makePipes(N);
    const middle = Math.floor(N / 2) * N + Math.floor(N / 2);
    do {
      for (let i = 0; i < tiles.length; i++) {
        for (let k = randInt(0, 3); k > 0; k--) tiles[i] = rotatePipe(tiles[i]);
      }
    } while (wetPipes(tiles, N).size === N * N);
    const { cells } = g.grid(N, N, {
      size: 54,
      gap: 1,
      cls: 'flat',
      click: (i) => {
        tiles[i] = rotatePipe(tiles[i]);
        g.add(1);
        g.sfx('move');
        if (render() === N * N) g.win(`Every pipe is flowing after ${g.score} turns.`);
      },
    });
    function render() {
      const wet = wetPipes(tiles, N);
      const ends = [[1, 50, 0], [2, 100, 50], [4, 50, 100], [8, 0, 50]];
      cells.forEach((cell, i) => {
        const color = wet.has(i) ? '#38bdf8' : '#64748b';
        const arms = ends
          .filter(([bit]) => tiles[i] & bit)
          .map(([, x, y]) => `<line x1="50" y1="50" x2="${x}" y2="${y}"/>`)
          .join('');
        const single = [1, 2, 4, 8].includes(tiles[i]);
        const hub = i === middle ? '<rect x="30" y="30" width="40" height="40" rx="8" fill="#facc15" stroke="none"/>' : '';
        cell.innerHTML = `<svg viewBox="0 0 100 100" stroke="${color}" stroke-width="18" stroke-linecap="round">${arms}${
          single ? `<circle cx="50" cy="50" r="17" fill="${color}" stroke="none"/>` : ''
        }${hub}</svg>`;
      });
      g.status(`${wet.size} of ${N * N} pipes have water.`);
      return wet.size;
    }
    g.set(0);
    render();
  },
};

const watersort = {
  lowerBetter: true,
  label: 'Pours',
  dom(g) {
    let tubes = makeWater(5);
    const initial = tubes;
    let history = [];
    let held = null;
    let pours = 0;
    const wrap = g.el('div', 'tubes');
    const buttons = tubes.map((_, i) => {
      const b = g.el('button', 'tube', wrap);
      b.setAttribute('aria-label', `Tube ${i + 1}`);
      g.on(b, 'click', () => {
        if (g.isOver) return;
        if (held === null) {
          if (tubes[i].length) held = i;
        } else if (canPour(tubes, held, i)) {
          history.push(tubes);
          tubes = pour(tubes, held, i);
          held = null;
          g.set(++pours);
          g.sfx('pop');
        } else {
          held = i !== held && tubes[i].length ? i : null;
        }
        render();
        if (sorted(tubes)) g.win(`Sorted in ${pours} pours.`);
      });
      return b;
    });
    const row = g.el('div', 'row');
    g.btn('Undo', () => {
      tubes = history.pop() || tubes;
      held = null;
      render();
    }, row);
    g.btn('Start over', () => {
      tubes = initial;
      history = [];
      held = null;
      render();
    }, row);
    function render() {
      buttons.forEach((b, i) => {
        b.innerHTML = '';
        b.classList.toggle('sel', held === i);
        for (const color of tubes[i]) g.el('span', 'liquid', b).style.background = PAL[color];
      });
    }
    g.status('Pour onto the same colour or into an empty tube.');
    g.set(0);
    render();
  },
};

const pegs = {
  dom(g) {
    const valid = (x, y) => x >= 0 && y >= 0 && x < 7 && y < 7 && ((x >= 2 && x <= 4) || (y >= 2 && y <= 4));
    const board = range(49).map((i) => (valid(i % 7, Math.floor(i / 7)) ? i !== 24 : null));
    let selected = null;
    const jumps = (i) =>
      [[2, 0], [-2, 0], [0, 2], [0, -2]]
        .map(([dx, dy]) => ({ x: (i % 7) + dx, y: Math.floor(i / 7) + dy, mid: i + (dx + dy * 7) / 2 }))
        .filter((j) => valid(j.x, j.y) && board[j.mid] && board[j.y * 7 + j.x] === false)
        .map((j) => ({ to: j.y * 7 + j.x, mid: j.mid }));
    const { cells } = g.grid(7, 7, {
      size: 48,
      gap: 4,
      cls: 'round',
      click: (i) => {
        const move = selected !== null && jumps(selected).find((j) => j.to === i);
        if (move) {
          board[selected] = false;
          board[move.mid] = false;
          board[i] = true;
          selected = null;
          g.add(1);
          g.sfx('pop');
        } else {
          selected = board[i] ? i : null;
        }
        render();
        const count = board.filter(Boolean).length;
        if (count === 1) g.win('One peg left. Brilliant!');
        else if (!board.some((v, k) => v && jumps(k).length)) g.over(`No jumps left. ${count} pegs remain.`);
      },
    });
    function render() {
      const targets = selected === null ? [] : jumps(selected).map((j) => j.to);
      cells.forEach((cell, i) => {
        cell.style.visibility = board[i] === null ? 'hidden' : 'visible';
        cell.style.background = board[i] ? (i === selected ? '#facc15' : '#38bdf8') : '';
        cell.classList.toggle('hint', targets.includes(i));
      });
    }
    g.status('Jump a peg over its neighbour to remove it.');
    g.set(0);
    render();
  },
};

const maze = {
  pad: 'dpad',
  start: 'now',
  label: 'Mazes',
  canvas(g) {
    let level = 0;
    let time = 90 * 60;
    let cols;
    let rows;
    let walls; // per cell: 1 up, 2 right, 4 down, 8 left
    let me;
    let target = null;
    let cool = 0;
    const STEPS = [
      ['up', 0, -1, 1, 4],
      ['right', 1, 0, 2, 8],
      ['down', 0, 1, 4, 1],
      ['left', -1, 0, 8, 2],
    ];
    const build = () => {
      level++;
      cols = 6 + level * 2;
      rows = 4 + level * 2;
      walls = Array(cols * rows).fill(15);
      const seen = new Set([0]);
      const stack = [0];
      while (stack.length) {
        const i = stack[stack.length - 1];
        const x = i % cols;
        const y = Math.floor(i / cols);
        const options = STEPS.filter(([, dx, dy]) => {
          const nx = x + dx;
          const ny = y + dy;
          return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(ny * cols + nx);
        });
        if (!options.length) {
          stack.pop();
          continue;
        }
        const [, dx, dy, mine, theirs] = pick(options);
        const j = i + dx + dy * cols;
        walls[i] &= ~mine;
        walls[j] &= ~theirs;
        seen.add(j);
        stack.push(j);
      }
      me = 0;
      target = null;
    };
    const walk = (dir) => {
      const step = STEPS.find(([name]) => name === dir);
      if (!step || walls[me] & step[3]) return;
      me += step[1] + step[2] * cols;
      g.sfx('move');
      if (me === cols * rows - 1) {
        g.add(1);
        g.sfx('win');
        build();
      }
    };
    const size = () => Math.min(460 / cols, 340 / rows);
    const origin = () => [(480 - cols * size()) / 2, (360 - rows * size()) / 2];
    build();
    g.set(0);
    return {
      key: walk,
      down(x, y) {
        target = [x, y];
      },
      move(x, y) {
        if (g.ptr.down) target = [x, y];
      },
      up() {
        target = null;
      },
      update() {
        time--;
        g.info(`Time ${Math.max(0, Math.ceil(time / 60))}s`);
        if (target && --cool <= 0) {
          const [ox, oy] = origin();
          const dx = target[0] - (ox + ((me % cols) + 0.5) * size());
          const dy = target[1] - (oy + (Math.floor(me / cols) + 0.5) * size());
          if (Math.hypot(dx, dy) > size() / 2) {
            walk(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
            cool = 6;
          }
        }
        if (time <= 0) g.win(`You solved ${g.score} maze(s).`, { title: "Time's up!" });
      },
      draw(c) {
        rect(c, 0, 0, 480, 360, '#052e16');
        const s = size();
        const [ox, oy] = origin();
        rect(c, ox, oy, cols * s, rows * s, '#14532d');
        walls.forEach((w, i) => {
          const x = ox + (i % cols) * s;
          const y = oy + Math.floor(i / cols) * s;
          if (w & 1) line(c, x, y, x + s, y, '#86efac', 3);
          if (w & 2) line(c, x + s, y, x + s, y + s, '#86efac', 3);
          if (w & 4) line(c, x, y + s, x + s, y + s, '#86efac', 3);
          if (w & 8) line(c, x, y, x, y + s, '#86efac', 3);
        });
        emoji(c, '🏁', ox + (cols - 0.5) * s, oy + (rows - 0.5) * s, s * 0.65);
        circle(c, ox + ((me % cols) + 0.5) * s, oy + (Math.floor(me / cols) + 0.5) * s, s * 0.3, '#facc15');
      },
    };
  },
};

const takuzu = {
  lowerBetter: true,
  label: 'Time',
  format: (v) => `${v}s`,
  dom(g) {
    const N = 6;
    const { puzzle } = makeTakuzu(N);
    const values = puzzle.slice();
    let seconds = 0;
    g.every(1000, () => g.set(++seconds));
    const { cells } = g.grid(N, N, {
      size: 50,
      gap: 4,
      click: (i) => {
        if (puzzle[i] !== null) return;
        values[i] = values[i] === null ? 0 : values[i] === 0 ? 1 : null;
        g.sfx('move');
        render();
        if (!values.includes(null) && takuzuValid(values, N)) g.win(`Balanced in ${seconds} seconds.`, { score: seconds });
      },
    });
    function render() {
      cells.forEach((cell, i) => {
        cell.textContent = values[i] === null ? '' : ['☀️', '🌙'][values[i]];
        cell.classList.toggle('given', puzzle[i] !== null);
      });
      g.status(takuzuValid(values, N) ? 'Fill every square with a sun or a moon.' : '⚠️ A rule is broken somewhere.');
    }
    g.set(0);
    render();
  },
};

const wordsearch = {
  lowerBetter: true,
  label: 'Time',
  format: (v) => `${v}s`,
  dom(g) {
    const N = 11;
    const letters = Array(N * N).fill('');
    const words = [];
    const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1]];
    for (const word of shuffle(WORDS.filter((w) => w.length >= 4 && w.length <= 8))) {
      if (words.length === 8) break;
      for (let t = 0; t < 60; t++) {
        const [dx, dy] = pick(DIRS);
        const x = randInt(0, N - 1);
        const y = randInt(0, N - 1);
        const spots = range(word.length).map((k) => [x + dx * k, y + dy * k]);
        const fits = spots.every(([a, b], k) => a >= 0 && b >= 0 && a < N && b < N && (!letters[b * N + a] || letters[b * N + a] === word[k]));
        if (!fits) continue;
        spots.forEach(([a, b], k) => (letters[b * N + a] = word[k]));
        words.push(word);
        break;
      }
    }
    for (let i = 0; i < N * N; i++) letters[i] ||= pick('abcdefghijklmnopqrstuvwxyz'.split(''));
    const found = new Set();
    const marked = new Set();
    let start = null;
    let seconds = 0;
    g.every(1000, () => g.set(++seconds));
    const { cells } = g.grid(N, N, {
      size: 34,
      gap: 2,
      cls: 'letters',
      click: (i, x, y) => {
        if (start === null) {
          start = i;
          render();
          return;
        }
        const sx = start % N;
        const sy = Math.floor(start / N);
        const len = Math.max(Math.abs(x - sx), Math.abs(y - sy));
        const straight = x === sx || y === sy || Math.abs(x - sx) === Math.abs(y - sy);
        start = null;
        if (straight && len) {
          const path = range(len + 1).map((k) => (sy + Math.sign(y - sy) * k) * N + sx + Math.sign(x - sx) * k);
          const picked = path.map((p) => letters[p]).join('');
          const word = words.find((w) => w === picked || w === [...picked].reverse().join(''));
          if (word && !found.has(word)) {
            found.add(word);
            path.forEach((p) => marked.add(p));
            g.sfx('score');
          }
        }
        render();
        if (found.size === words.length) g.win(`All words found in ${seconds} seconds.`, { score: seconds });
      },
    });
    const list = g.el('div', 'chips-list');
    const chips = words.map((w) => g.el('span', 'word', list, w.toUpperCase()));
    function render() {
      cells.forEach((cell, i) => {
        cell.textContent = letters[i].toUpperCase();
        cell.classList.toggle('sel', i === start);
        cell.classList.toggle('found', marked.has(i));
      });
      chips.forEach((chip, k) => chip.classList.toggle('done', found.has(words[k])));
      g.status(`Found ${found.size} of ${words.length}`);
    }
    g.set(0);
    render();
  },
};

const unblock = {
  w: 400,
  h: 360,
  start: 'now',
  label: 'Level',
  canvas(g) {
    const S = 52;
    const OX = 20;
    const OY = 24;
    let level = 0;
    let cars;
    let best;
    let moves = 0;
    let drag = null;
    let done = 0;
    const build = () => {
      level++;
      const puzzle = makeUnblock(Math.min(9, 3 + level));
      cars = puzzle.cars.map((c, i) => ({ ...c, color: i ? PAL[1 + (i % 7)] : '#ef4444' }));
      best = puzzle.moves;
      moves = 0;
    };
    const boxOf = (c) => [OX + c.x * S, OY + c.y * S, (c.horizontal ? c.len : 1) * S, (c.horizontal ? 1 : c.len) * S];
    build();
    g.set(1);
    return {
      down(x, y) {
        const k = cars.findIndex((c) => {
          const [bx, by, w, h] = boxOf(c);
          return x >= bx && x <= bx + w && y >= by && y <= by + h;
        });
        if (k < 0 || done) return;
        const car = cars[k];
        const [min, max] = carRange(cars, k);
        drag = { k, min, max, from: car.horizontal ? car.x : car.y, at: car.horizontal ? x : y };
      },
      move(x, y) {
        if (!drag) return;
        const car = cars[drag.k];
        const p = clamp(drag.from + ((car.horizontal ? x : y) - drag.at) / S, drag.min, drag.max);
        car[car.horizontal ? 'x' : 'y'] = p;
      },
      up() {
        if (!drag) return;
        const car = cars[drag.k];
        const axis = car.horizontal ? 'x' : 'y';
        car[axis] = Math.round(car[axis]);
        if (car[axis] !== drag.from) {
          moves++;
          g.sfx('move');
        }
        drag = null;
        if (cars[0].x === 4) {
          done = 70;
          g.sfx('win');
        }
      },
      update() {
        if (done) {
          cars[0].x += 0.06;
          if (--done === 0) {
            g.set(level + 1);
            build();
          }
        }
        g.info(`Moves ${moves} · best ${best}`);
      },
      draw(c) {
        rect(c, 0, 0, 400, 360, '#1e293b');
        rect(c, OX - 8, OY - 8, S * 6 + 16, S * 6 + 16, '#94a3b8', 14);
        rect(c, OX, OY, S * 6, S * 6, '#334155');
        for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) rect(c, OX + x * S + 24, OY + y * S + 24, 4, 4, '#64748b');
        rect(c, OX + S * 6, OY + S * 2, 60, S, '#334155');
        text(c, '➜', 372, OY + S * 2.5, 28, '#4ade80');
        for (const car of cars) {
          const [x, y, w, h] = boxOf(car);
          rect(c, x + 3, y + 3, w - 6, h - 6, car.color, 13);
          rect(c, x + 12, y + 12, w - 24, h - 24, '#ffffff44', 8);
        }
      },
    };
  },
};

// Draws a random landscape to use as the picture puzzle.
function paintScene() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 320;
  const c = canvas.getContext('2d');
  const hue = randInt(0, 359);
  bg(c, 320, 320, `hsl(${hue} 80% 55%)`, `hsl(${(hue + 60) % 360} 85% 80%)`);
  circle(c, rand(60, 260), rand(50, 100), 38, '#fef08a');
  for (let k = 0; k < 3; k++) {
    c.fillStyle = `hsl(${(hue + 150 + k * 25) % 360} 45% ${45 - k * 11}%)`;
    c.beginPath();
    c.moveTo(0, 320);
    for (let x = 0; x <= 320; x += 40) c.lineTo(x, 160 + k * 45 + rand(-45, 30));
    c.lineTo(320, 320);
    c.fill();
  }
  for (let i = 0; i < 9; i++) emoji(c, pick(['🌲', '🌳', '🏠', '🌷', '🐑', '🦆']), rand(20, 300), rand(225, 300), rand(26, 44));
  emoji(c, pick(['🎈', '🦋', '🪁', '🚁']), rand(40, 280), rand(60, 150), 52);
  return canvas.toDataURL();
}

const jigsaw = {
  lowerBetter: true,
  label: 'Swaps',
  dom(g) {
    const N = 4;
    const url = paintScene();
    const order = range(N * N);
    while (order.some((v, i) => v === i)) shuffle(order);
    let selected = null;
    const { cells } = g.grid(N, N, {
      size: 80,
      gap: 2,
      cls: 'flat',
      click: (i) => {
        if (selected === null) {
          selected = i;
        } else {
          if (selected !== i) {
            [order[selected], order[i]] = [order[i], order[selected]];
            g.add(1);
            g.sfx('move');
          }
          selected = null;
        }
        render();
        if (order.every((v, k) => v === k)) g.win(`Picture restored in ${g.score} swaps.`);
      },
    });
    const preview = g.el('img', 'preview');
    preview.src = url;
    preview.alt = 'The finished picture';
    function render() {
      cells.forEach((cell, i) => {
        const v = order[i];
        cell.style.backgroundImage = `url(${url})`;
        cell.style.backgroundSize = `${N * 100}%`;
        cell.style.backgroundPosition = `${((v % N) / (N - 1)) * 100}% ${(Math.floor(v / N) / (N - 1)) * 100}%`;
        cell.classList.toggle('sel', i === selected);
      });
    }
    g.status('Swap pieces until it matches the small picture.');
    g.set(0);
    render();
  },
};

const blockfit = {
  dom(g) {
    const N = 8;
    const SHAPES = [
      ['X'], ['XX'], ['X', 'X'], ['XXX'], ['X', 'X', 'X'], ['XXXX'], ['X', 'X', 'X', 'X'], ['XXXXX'],
      ['XX', 'XX'], ['XXX', 'XXX', 'XXX'], ['XX', 'X.'], ['XX', '.X'], ['X.', 'XX'], ['.X', 'XX'],
      ['XXX', '.X.'], ['.X.', 'XXX'], ['X..', 'X..', 'XXX'], ['..X', '..X', 'XXX'],
    ].map((rows) => rows.flatMap((row, y) => [...row].map((ch, x) => (ch === 'X' ? [x, y] : null))).filter(Boolean));
    const board = Array(N * N).fill(null);
    let offer = [];
    let chosen = 0;
    const deal = () => {
      offer = range(3).map(() => ({ shape: pick(SHAPES), color: pick(PAL) }));
    };
    // The clicked square holds the shape's first block.
    const spots = (shape, i) => {
      const x0 = (i % N) - shape[0][0];
      const y0 = Math.floor(i / N) - shape[0][1];
      const out = shape.map(([x, y]) => [x0 + x, y0 + y]);
      return out.every(([x, y]) => x >= 0 && y >= 0 && x < N && y < N && board[y * N + x] === null)
        ? out.map(([x, y]) => y * N + x)
        : null;
    };
    const fits = (shape) => range(N * N).some((i) => spots(shape, i));
    const { cells } = g.grid(N, N, {
      size: 40,
      gap: 3,
      click: (i) => {
        const piece = offer[chosen];
        const place = piece && spots(piece.shape, i);
        if (!place) return g.sfx('hit');
        for (const p of place) board[p] = piece.color;
        offer[chosen] = null;
        g.add(place.length);
        const full = [];
        for (let k = 0; k < N; k++) {
          const row = range(N).map((x) => k * N + x);
          const col = range(N).map((y) => y * N + k);
          for (const l of [row, col]) if (l.every((p) => board[p] !== null)) full.push(l);
        }
        for (const l of full) for (const p of l) board[p] = null;
        if (full.length) g.add(full.length * full.length * 20);
        g.sfx(full.length ? 'score' : 'pop');
        if (offer.every((o) => !o)) deal();
        chosen = offer.findIndex((o) => o && fits(o.shape));
        render();
        if (chosen < 0) g.over(`No room left. You scored ${g.score}.`);
      },
    });
    const tray = g.el('div', 'tray');
    const slots = range(3).map((k) => {
      const b = g.el('button', 'slot', tray);
      g.on(b, 'click', () => {
        if (offer[k]) chosen = k;
        render();
      });
      return b;
    });
    function render() {
      cells.forEach((cell, i) => (cell.style.background = board[i] || ''));
      slots.forEach((slot, k) => {
        const piece = offer[k];
        slot.innerHTML = '';
        slot.classList.toggle('sel', k === chosen);
        slot.setAttribute('aria-label', `Shape ${k + 1}`);
        if (!piece) return;
        for (const [x, y] of piece.shape) {
          const bit = g.el('span', 'bit', slot);
          bit.style.gridColumn = x + 1;
          bit.style.gridRow = y + 1;
          bit.style.background = piece.color;
        }
      });
    }
    g.status('Pick a shape, then click where its first block should go.');
    g.set(0);
    deal();
    render();
  },
};

const dropmerge = {
  dom(g) {
    const W = 5;
    const H = 7;
    const columns = range(W).map(() => []);
    const roll = () => 2 ** randInt(1, 5);
    let current = roll();
    let next = roll();
    // Merge equal neighbours (below first, then sideways) until nothing changes.
    const settle = (x) => {
      let y = columns[x].length - 1;
      let chain = 0;
      for (;;) {
        const col = columns[x];
        const v = col[y];
        if (v === undefined) return;
        const side = [x - 1, x + 1].find((n) => columns[n]?.[y] === v);
        if (col[y - 1] === v) {
          col.splice(y, 1);
          y--;
        } else if (side !== undefined) {
          columns[side].splice(y, 1);
        } else {
          return;
        }
        col[y] = v * 2;
        chain++;
        g.add(v * 2 * chain);
        g.sfx('score');
      }
    };
    const { cells } = g.grid(W, H, {
      size: 56,
      gap: 5,
      cls: 'tiles',
      click: (i, x) => {
        if (columns[x].length >= H && columns[x].at(-1) !== current) return g.sfx('hit');
        columns[x].push(current);
        settle(x);
        current = next;
        next = roll();
        render();
        if (columns.every((c) => c.length >= H && c.at(-1) !== current)) g.over(`Highest tile: ${Math.max(...columns.flat())}.`);
      },
    });
    function render() {
      cells.forEach((cell, i) => {
        const v = columns[i % W][H - 1 - Math.floor(i / W)];
        cell.textContent = v || '';
        cell.style.background = v ? `hsl(${(Math.log2(v) * 37) % 360} 70% 55%)` : '';
        cell.style.color = '#fff';
      });
      g.status(`Drop: ${current}   ·   Next: ${next}`);
    }
    g.set(0);
    render();
  },
};

const flow = {
  w: 360,
  h: 360,
  start: 'now',
  label: 'Level',
  canvas(g) {
    const N = 6;
    const S = 60;
    let level = 0;
    let ends;
    let lines;
    let drawing = null;
    let done = 0;
    const build = () => {
      level++;
      ends = makeFlow(N).paths.map((p) => [p[0], p[p.length - 1]]);
      lines = ends.map(() => []);
      drawing = null;
    };
    const cellAt = (x, y) => clamp(Math.floor(y / S), 0, N - 1) * N + clamp(Math.floor(x / S), 0, N - 1);
    const near = (a, b) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;
    const complete = (k) => {
      const l = lines[k];
      return l.length > 1 && ends[k].includes(l[0]) && ends[k].includes(l[l.length - 1]) && l[0] !== l[l.length - 1];
    };
    const extend = (cell) => {
      const l = lines[drawing];
      const back = l.indexOf(cell);
      if (back >= 0) {
        l.length = back + 1;
        return;
      }
      const last = l[l.length - 1];
      if (!near(last, cell) || complete(drawing)) return;
      if (ends.some((e, k) => k !== drawing && e.includes(cell))) return;
      // Crossing another line cuts it.
      lines.forEach((other, k) => {
        const at = other.indexOf(cell);
        if (k !== drawing && at >= 0) other.length = at;
      });
      l.push(cell);
      g.sfx('move');
    };
    build();
    g.set(1);
    return {
      down(x, y) {
        const cell = cellAt(x, y);
        const dot = ends.findIndex((e) => e.includes(cell));
        if (dot >= 0) {
          drawing = dot;
          lines[dot] = [cell];
          return;
        }
        const k = lines.findIndex((l) => l.includes(cell));
        if (k >= 0) {
          drawing = k;
          extend(cell);
        }
      },
      move(x, y) {
        if (drawing !== null && g.ptr.down && !done) extend(cellAt(x, y));
      },
      up() {
        drawing = null;
        const filled = lines.reduce((sum, l) => sum + l.length, 0);
        if (!done && lines.every((_, k) => complete(k)) && filled === N * N) {
          done = 60;
          g.sfx('win');
        }
      },
      update() {
        const count = lines.filter((_, k) => complete(k)).length;
        const filled = lines.reduce((sum, l) => sum + l.length, 0);
        g.info(`Pairs ${count}/${ends.length} · Filled ${Math.round((filled / (N * N)) * 100)}%`);
        if (done && --done === 0) {
          g.set(level + 1);
          build();
        }
      },
      draw(c) {
        rect(c, 0, 0, 360, 360, '#0f172a');
        for (let i = 1; i < N; i++) {
          rect(c, i * S, 0, 1, 360, '#334155');
          rect(c, 0, i * S, 360, 1, '#334155');
        }
        const at = (i) => [(i % N) * S + S / 2, Math.floor(i / N) * S + S / 2];
        lines.forEach((l, k) => {
          for (const i of l) rect(c, (i % N) * S + 1, Math.floor(i / N) * S + 1, S - 2, S - 2, `${PAL[k % 8]}22`);
          for (let i = 1; i < l.length; i++) line(c, ...at(l[i - 1]), ...at(l[i]), PAL[k % 8], 18);
        });
        ends.forEach((e, k) => {
          for (const i of e) {
            circle(c, ...at(i), 19, PAL[k % 8]);
            text(c, k + 1, ...at(i), 16, '#0f172a');
          }
        });
        if (done) text(c, 'Complete!', 180, 180, 40);
      },
    };
  },
};

const mirrors = {
  label: 'Level',
  dom(g) {
    const N = 7;
    let level = 0;
    let puzzle;
    let locked = false;
    const { cells } = g.grid(N, N, {
      size: 46,
      gap: 3,
      click: (i) => {
        if (locked || !puzzle.mirrors.has(i)) return;
        puzzle.mirrors.set(i, puzzle.mirrors.get(i) === '/' ? '\\' : '/');
        g.sfx('move');
        if (render()) {
          locked = true;
          g.sfx('win');
          g.after(900, () => {
            g.set(level + 1);
            build();
          });
        }
      },
    });
    const build = () => {
      puzzle = makeMirrors(N, Math.min(8, 4 + Math.floor(level / 2)));
      level++;
      locked = false;
      render();
    };
    function render() {
      const beam = traceLaser(puzzle, puzzle.mirrors);
      const lit = new Set(beam.cells);
      const source = puzzle.source.y * N + puzzle.source.x;
      cells.forEach((cell, i) => {
        const mirror = puzzle.mirrors.get(i);
        cell.style.background = lit.has(i) ? '#7f1d1d' : '';
        cell.innerHTML = '';
        if (mirror) g.el('span', `mirror ${mirror === '/' ? 'fwd' : 'back'}`, cell);
        else if (i === puzzle.target) cell.textContent = beam.hit ? '🌟' : '🎯';
        else if (i === source) cell.textContent = '🔦';
      });
      g.status(beam.hit ? 'Lit!' : 'Turn the mirrors until the beam reaches the target.');
      return beam.hit;
    }
    g.set(1);
    build();
  },
};

export default { pipes, watersort, pegs, maze, takuzu, wordsearch, unblock, jigsaw, blockfit, dropmerge, flow, mirrors };
