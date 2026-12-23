import { randInt, pick, range, shuffle, PAL } from '../engine/util.js';
import { slideRow, makeSudoku, makeSokoban, clue } from '../engine/puzzles.js';

const time = (v) => `${v}s`;

function stopwatch(g, onTick) {
  let seconds = 0;
  const show = () => onTick?.(seconds);
  g.every(1000, () => {
    seconds++;
    show();
  });
  show();
  return () => seconds;
}

// Calls fn('left' | 'right' | 'up' | 'down') for arrow keys, WASD and swipes.
function directions(g, target, fn) {
  const keys = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' };
  g.onKey((k, e) => {
    const dir = keys[k.toLowerCase()];
    if (dir) {
      e.preventDefault();
      fn(dir);
    }
  });
  let start = null;
  target.style.touchAction = 'none';
  g.on(target, 'pointerdown', (e) => {
    start = [e.clientX, e.clientY];
  });
  g.on(window, 'pointerup', (e) => {
    if (!start || g.isOver) return;
    const dx = e.clientX - start[0];
    const dy = e.clientY - start[1];
    start = null;
    if (Math.hypot(dx, dy) < 25) return;
    fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  });
}

const game2048 = {
  dom(g) {
    const values = Array(16).fill(0);
    let won = false;
    const { el, cells } = g.grid(4, 4, { size: 78, gap: 8, cls: 'tiles' });
    const spawn = () => {
      const empty = range(16).filter((i) => !values[i]);
      if (empty.length) values[pick(empty)] = Math.random() < 0.9 ? 2 : 4;
    };
    const render = () => {
      cells.forEach((cell, i) => {
        const v = values[i];
        cell.textContent = v || '';
        cell.style.background = v ? `hsl(${48 - Math.log2(v) * 9} 85% ${68 - Math.log2(v) * 3}%)` : '';
        cell.style.color = '#1f2937';
      });
    };
    const lineAt = (dir, i) =>
      range(4).map((k) => {
        const j = dir === 'right' || dir === 'down' ? 3 - k : k;
        return dir === 'left' || dir === 'right' ? i * 4 + j : j * 4 + i;
      });
    const stuck = () =>
      !values.includes(0) &&
      values.every((v, i) => (i % 4 === 3 || values[i + 1] !== v) && (i > 11 || values[i + 4] !== v));
    const move = (dir) => {
      let changed = false;
      for (let i = 0; i < 4; i++) {
        const idx = lineAt(dir, i);
        const before = idx.map((j) => values[j]);
        const { row, gained } = slideRow(before);
        if (String(row) !== String(before)) changed = true;
        idx.forEach((j, k) => (values[j] = row[k]));
        if (gained) g.add(gained);
      }
      if (!changed) return;
      g.sfx('move');
      spawn();
      render();
      if (!won && values.includes(2048)) {
        won = true;
        g.status('You made 2048! Keep going.');
        g.sfx('win');
      } else if (stuck()) {
        g.over(`Highest tile: ${Math.max(...values)}.`);
      }
    };
    directions(g, el, move);
    g.status('Swipe or use the arrow keys.');
    g.set(0);
    spawn();
    spawn();
    render();
  },
};

const minesweeper = {
  lowerBetter: true,
  label: 'Time',
  format: time,
  dom(g) {
    const N = 10;
    const MINES = 15;
    let mines = null;
    let flagging = false;
    let seconds = 0;
    const open = new Set();
    const flags = new Set();
    const around = (i) => {
      const out = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = (i % N) + dx;
          const y = Math.floor(i / N) + dy;
          if ((dx || dy) && x >= 0 && y >= 0 && x < N && y < N) out.push(y * N + x);
        }
      }
      return out;
    };
    const flag = (i) => {
      if (open.has(i)) return;
      if (!flags.delete(i)) flags.add(i);
      render();
    };
    const reveal = (i) => {
      if (flagging) return flag(i);
      if (flags.has(i) || open.has(i)) return;
      if (!mines) {
        // The first click is always safe.
        const safe = new Set([i, ...around(i)]);
        mines = new Set(shuffle(range(N * N).filter((k) => !safe.has(k))).slice(0, MINES));
        g.every(1000, () => g.set(++seconds));
      }
      if (mines.has(i)) {
        for (const m of mines) open.add(m);
        render();
        g.over('You hit a mine.');
        return;
      }
      const todo = [i];
      while (todo.length) {
        const k = todo.pop();
        if (open.has(k)) continue;
        open.add(k);
        flags.delete(k);
        if (!around(k).some((n) => mines.has(n))) todo.push(...around(k).filter((n) => !open.has(n)));
      }
      g.sfx('pop');
      render();
      if (open.size === N * N - MINES) g.win(`Cleared in ${seconds} seconds.`, { score: seconds });
    };
    const { cells } = g.grid(N, N, { size: 36, gap: 3, click: reveal, alt: flag });
    const toggle = g.btn('⛏️ Digging', (b) => {
      flagging = !flagging;
      b.textContent = flagging ? '🚩 Flagging' : '⛏️ Digging';
    });
    toggle.title = 'Switch between digging and flagging';
    function render() {
      cells.forEach((cell, i) => {
        const isOpen = open.has(i);
        const n = isOpen && mines ? around(i).filter((k) => mines.has(k)).length : 0;
        cell.classList.toggle('open', isOpen);
        cell.textContent = !isOpen ? (flags.has(i) ? '🚩' : '') : mines.has(i) ? '💣' : n || '';
        cell.style.color = ['', '#60a5fa', '#4ade80', '#f87171', '#c084fc', '#fb923c', '#2dd4bf', '#fff', '#fff'][n];
      });
      g.status(`Mines ${MINES} · Flags ${flags.size}`);
    }
    render();
  },
};

const sudoku = {
  lowerBetter: true,
  label: 'Time',
  format: time,
  dom(g) {
    const { puzzle, solution } = makeSudoku(46);
    const values = puzzle.slice();
    let selected = values.indexOf(0);
    let mistakes = 0;
    const seconds = stopwatch(g, (s) => g.set(s));
    const { el, cells } = g.grid(9, 9, {
      size: 38,
      gap: 2,
      cls: 'sudoku',
      click: (i) => {
        selected = i;
        render();
      },
    });
    const pad = g.el('div', 'row wrap');
    const put = (n) => {
      if (puzzle[selected]) return;
      values[selected] = n;
      if (n && n !== solution[selected]) {
        mistakes++;
        g.sfx('hit');
      } else {
        g.sfx('move');
      }
      render();
      if (values.every((v, i) => v === solution[i])) {
        g.win(`Solved in ${seconds()} seconds with ${mistakes} mistake(s).`, { score: seconds() });
      }
    };
    for (let n = 1; n <= 9; n++) g.btn(String(n), () => put(n), pad, 'small');
    g.btn('⌫', () => put(0), pad, 'small');
    g.onKey((k, e) => {
      if (/^[1-9]$/.test(k)) put(Number(k));
      else if (k === 'Backspace' || k === 'Delete' || k === '0') put(0);
      else {
        const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[k];
        if (d) {
          e.preventDefault();
          selected = (selected + d + 81) % 81;
          render();
        }
      }
    });
    function render() {
      cells.forEach((cell, i) => {
        cell.textContent = values[i] || '';
        cell.classList.toggle('given', Boolean(puzzle[i]));
        cell.classList.toggle('sel', i === selected);
        cell.classList.toggle('bad', Boolean(values[i]) && values[i] !== solution[i]);
        cell.classList.toggle('same', Boolean(values[i]) && values[i] === values[selected] && i !== selected);
        cell.classList.toggle('alt', (Math.floor(i / 27) + Math.floor((i % 9) / 3)) % 2 === 1);
      });
      g.status(`Mistakes: ${mistakes}`);
    }
    el.setAttribute('aria-label', 'Sudoku board');
    render();
  },
};

const fifteen = {
  lowerBetter: true,
  label: 'Moves',
  dom(g) {
    const tiles = [...range(15).map((i) => i + 1), 0];
    const near = (a, b) => Math.abs((a % 4) - (b % 4)) + Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) === 1;
    const swap = (i) => {
      const gap = tiles.indexOf(0);
      if (!near(i, gap)) return false;
      [tiles[i], tiles[gap]] = [tiles[gap], tiles[i]];
      return true;
    };
    // Shuffle with legal moves so the puzzle stays solvable.
    for (let i = 0; i < 600; i++) swap(randInt(0, 15));
    const { cells } = g.grid(4, 4, {
      size: 74,
      gap: 6,
      click: (i) => {
        if (!swap(i)) return;
        g.add(1);
        g.sfx('move');
        render();
        if (tiles.every((v, k) => v === (k + 1) % 16)) g.win(`Solved in ${g.score} moves.`);
      },
    });
    function render() {
      cells.forEach((cell, i) => {
        cell.textContent = tiles[i] || '';
        cell.style.background = tiles[i] ? `hsl(${200 + tiles[i] * 9} 70% 42%)` : 'transparent';
        cell.style.color = '#fff';
      });
    }
    g.status('Put 1 to 15 in order.');
    g.set(0);
    render();
  },
};

const lightsout = {
  lowerBetter: true,
  label: 'Moves',
  dom(g) {
    const lit = Array(25).fill(false);
    const press = (i) => {
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = (i % 5) + dx;
        const y = Math.floor(i / 5) + dy;
        if (x >= 0 && y >= 0 && x < 5 && y < 5) lit[y * 5 + x] = !lit[y * 5 + x];
      }
    };
    while (!lit.some(Boolean)) for (const i of shuffle(range(25)).slice(0, 10)) press(i);
    const { cells } = g.grid(5, 5, {
      size: 62,
      gap: 8,
      click: (i) => {
        press(i);
        g.add(1);
        g.sfx('pop');
        render();
        if (!lit.some(Boolean)) g.win(`All dark in ${g.score} moves.`);
      },
    });
    function render() {
      cells.forEach((cell, i) => {
        cell.style.background = lit[i] ? '#fde047' : '';
        cell.style.boxShadow = lit[i] ? '0 0 14px #fde047aa' : 'none';
      });
    }
    g.status('Turn every light off.');
    g.set(0);
    render();
  },
};

const hanoi = {
  lowerBetter: true,
  label: 'Moves',
  dom(g) {
    const DISCS = 5;
    const pegs = [range(DISCS).map((i) => DISCS - i), [], []];
    let held = null;
    const wrap = g.el('div', 'hanoi');
    const buttons = range(3).map((i) => {
      const b = g.el('button', 'peg', wrap);
      g.on(b, 'click', () => {
        if (g.isOver) return;
        if (held === null) {
          if (pegs[i].length) held = i;
        } else if (held === i) {
          held = null;
        } else if (!pegs[i].length || pegs[i].at(-1) > pegs[held].at(-1)) {
          pegs[i].push(pegs[held].pop());
          held = null;
          g.add(1);
          g.sfx('move');
        } else {
          g.sfx('hit');
        }
        render();
        if (pegs[2].length === DISCS) g.win(`Done in ${g.score} moves. The best is ${2 ** DISCS - 1}.`);
      });
      return b;
    });
    function render() {
      buttons.forEach((b, i) => {
        b.innerHTML = '';
        b.classList.toggle('sel', held === i);
        b.setAttribute('aria-label', `Peg ${i + 1}`);
        for (const d of pegs[i]) {
          const disc = g.el('span', 'disc', b);
          disc.style.width = `${25 + d * 15}%`;
          disc.style.background = PAL[d % PAL.length];
        }
      });
    }
    g.status('Move every disc to the right-hand peg.');
    g.set(0);
    render();
  },
};

const codebreaker = {
  dom(g) {
    const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#e5e7eb'];
    const secret = range(4).map(() => randInt(0, 5));
    let guess = [];
    let tries = 0;
    const history = g.el('div', 'guesses');
    const current = g.el('div', 'row');
    const palette = g.el('div', 'row wrap');
    const controls = g.el('div', 'row');
    const dot = (parent, color, cls = 'dot') => {
      const d = g.el('span', cls, parent);
      d.style.background = color;
      return d;
    };
    const renderCurrent = () => {
      current.innerHTML = '';
      for (let i = 0; i < 4; i++) dot(current, guess[i] === undefined ? '#334155' : COLORS[guess[i]]);
    };
    const add = (n) => {
      if (guess.length < 4) guess.push(n);
      g.sfx('move');
      renderCurrent();
    };
    COLORS.forEach((color, n) => {
      const b = g.btn('', () => add(n), palette, 'swatch');
      b.style.background = color;
      b.setAttribute('aria-label', `Colour ${n + 1}`);
    });
    const undo = () => {
      guess.pop();
      renderCurrent();
    };
    const submit = () => {
      if (guess.length < 4) return;
      tries++;
      const exact = guess.filter((v, i) => v === secret[i]).length;
      const common = range(6).reduce(
        (sum, n) => sum + Math.min(guess.filter((v) => v === n).length, secret.filter((v) => v === n).length),
        0,
      );
      const row = g.el('div', 'row', history);
      for (const v of guess) dot(row, COLORS[v]);
      g.el('span', 'pegs', row, `⚫ ${exact}  ⚪ ${common - exact}`);
      guess = [];
      renderCurrent();
      if (exact === 4) {
        g.win(`Cracked in ${tries} guesses.`, { score: (11 - tries) * 100 });
      } else if (tries === 10) {
        for (const v of secret) dot(current, COLORS[v]);
        g.over('Out of guesses. The code is shown below the list.');
      } else {
        g.status(`${10 - tries} guesses left. ⚫ right place, ⚪ right colour only.`);
      }
    };
    g.btn('Undo', undo, controls);
    g.btn('Submit', submit, controls, 'primary');
    g.onKey((k, e) => {
      if (/^[1-6]$/.test(k)) add(Number(k) - 1);
      if (k === 'Backspace') undo();
      if (k === 'Enter') {
        e.preventDefault();
        submit();
      }
    });
    g.status('Find the 4-colour code. ⚫ right place, ⚪ right colour only.');
    renderCurrent();
  },
};

const sokoban = {
  label: 'Level',
  dom(g) {
    let level = 0;
    let data;
    let boxes;
    let player;
    let history;
    let moves = 0;
    let view = null;
    const holder = g.el('div', 'holder');
    const build = () => {
      level++;
      data = makeSokoban(Math.min(4, 1 + level));
      boxes = new Set(data.boxes);
      player = data.player;
      history = [];
      holder.innerHTML = '';
      view = g.grid(data.size, data.size, { size: 44, gap: 1 });
      holder.append(view.el);
      render();
    };
    const render = () => {
      view.cells.forEach((cell, i) => {
        const goal = data.targets.includes(i);
        cell.style.background = data.wall[i] ? '#64748b' : goal ? '#854d0e' : '#1e293b';
        cell.textContent = i === player ? '🧑‍🔧' : boxes.has(i) ? (goal ? '✅' : '📦') : goal ? '🎯' : '';
      });
      g.status(`Level ${level} · Moves ${moves}`);
    };
    const move = (dir) => {
      const d = { left: -1, right: 1, up: -data.size, down: data.size }[dir];
      const to = player + d;
      if (data.wall[to]) return;
      const before = { player, boxes: new Set(boxes) };
      if (boxes.has(to)) {
        if (data.wall[to + d] || boxes.has(to + d)) return;
        boxes.delete(to);
        boxes.add(to + d);
        g.sfx('pop');
      }
      history.push(before);
      player = to;
      moves++;
      render();
      if (data.targets.every((t) => boxes.has(t))) {
        g.set(level);
        g.sfx('win');
        if (level === 5) g.win(`All five levels solved in ${moves} moves.`);
        else build();
      }
    };
    const undo = () => {
      const last = history.pop();
      if (!last) return;
      ({ player, boxes } = last);
      render();
    };
    directions(g, holder, move);
    g.onKey((k) => {
      if (k === 'u') undo();
    });
    const row = g.el('div', 'row');
    for (const [label, dir] of [['◀', 'left'], ['▲', 'up'], ['▼', 'down'], ['▶', 'right']]) g.btn(label, () => move(dir), row);
    g.btn('Undo', undo, row);
    g.btn('Reset level', () => {
      boxes = new Set(data.boxes);
      player = data.player;
      history = [];
      render();
    }, row);
    build();
  },
};

const flood = {
  dom(g) {
    const N = 12;
    const LIMIT = 24;
    const COLORS = PAL.slice(0, 6);
    const board = range(N * N).map(() => randInt(0, 5));
    let turns = 0;
    const region = () => {
      const color = board[0];
      const seen = new Set([0]);
      const todo = [0];
      while (todo.length) {
        const i = todo.pop();
        for (const j of [i - N, i + N, i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1]) {
          if (j >= 0 && j < N * N && !seen.has(j) && board[j] === color) {
            seen.add(j);
            todo.push(j);
          }
        }
      }
      return seen;
    };
    const fill = (n) => {
      if (n === board[0]) return;
      for (const i of region()) board[i] = n;
      turns++;
      g.sfx('pop');
      render();
      if (board.every((v) => v === board[0])) {
        g.win(`Flooded in ${turns} moves.`, { score: (LIMIT - turns + 1) * 10 });
      } else if (turns >= LIMIT) {
        g.over('Out of moves.');
      }
    };
    const { cells } = g.grid(N, N, { size: 28, gap: 0, cls: 'flat', click: (i) => fill(board[i]) });
    const row = g.el('div', 'row');
    COLORS.forEach((color, n) => {
      const b = g.btn('', () => fill(n), row, 'swatch');
      b.style.background = color;
      b.setAttribute('aria-label', `Colour ${n + 1}`);
    });
    function render() {
      cells.forEach((cell, i) => (cell.style.background = COLORS[board[i]]));
      g.status(`Moves ${turns} / ${LIMIT}`);
    }
    render();
  },
};

const gems = {
  dom(g) {
    const N = 8;
    const KINDS = ['💎', '🍋', '🍇', '🍀', '🔶', '❤️'];
    const board = Array(N * N);
    let selected = null;
    let left = 25;
    const matches = () => {
      const hit = new Set();
      for (let i = 0; i < N * N; i++) {
        for (const [d, room] of [[1, (i % N) < N - 2], [N, i < N * (N - 2)]]) {
          if (room && board[i] === board[i + d] && board[i] === board[i + 2 * d]) {
            hit.add(i).add(i + d).add(i + 2 * d);
          }
        }
      }
      return hit;
    };
    const settle = () => {
      let chain = 1;
      for (let hit = matches(); hit.size; hit = matches(), chain++) {
        g.add(hit.size * 10 * chain);
        for (const i of hit) board[i] = null;
        for (let x = 0; x < N; x++) {
          const column = range(N).map((y) => board[y * N + x]).filter((v) => v !== null);
          while (column.length < N) column.unshift(pick(KINDS));
          column.forEach((v, y) => (board[y * N + x] = v));
        }
      }
      return chain - 1;
    };
    const click = (i) => {
      if (selected === null) {
        selected = i;
      } else {
        const d = Math.abs((i % N) - (selected % N)) + Math.abs(Math.floor(i / N) - Math.floor(selected / N));
        if (d !== 1) {
          selected = i === selected ? null : i;
        } else {
          const a = selected;
          selected = null;
          [board[a], board[i]] = [board[i], board[a]];
          if (!matches().size) {
            [board[a], board[i]] = [board[i], board[a]];
            g.sfx('hit');
          } else {
            left--;
            g.sfx(settle() > 1 ? 'win' : 'score');
          }
        }
      }
      render();
      if (!left) g.win(`You scored ${g.score}.`, { title: 'Out of moves' });
    };
    do for (let i = 0; i < N * N; i++) board[i] = pick(KINDS);
    while (matches().size);
    const { cells } = g.grid(N, N, { size: 44, gap: 3, click });
    function render() {
      cells.forEach((cell, i) => {
        cell.textContent = board[i];
        cell.classList.toggle('sel', i === selected);
      });
      g.status(`Moves left: ${left}`);
    }
    g.set(0);
    render();
  },
};

const samegame = {
  dom(g) {
    const N = 10;
    const COLORS = PAL.slice(0, 4);
    let columns = range(N).map(() => range(N).map(() => randInt(0, 3)));
    const at = (x, y) => columns[x]?.[y];
    const group = (x, y) => {
      const color = at(x, y);
      if (color === undefined) return [];
      const seen = new Map([[`${x},${y}`, [x, y]]]);
      const todo = [[x, y]];
      while (todo.length) {
        const [cx, cy] = todo.pop();
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
          if (at(nx, ny) === color && !seen.has(`${nx},${ny}`)) {
            seen.set(`${nx},${ny}`, [nx, ny]);
            todo.push([nx, ny]);
          }
        }
      }
      return [...seen.values()];
    };
    const { cells } = g.grid(N, N, {
      size: 36,
      gap: 2,
      click: (i, x, row) => {
        const found = group(x, N - 1 - row);
        if (found.length < 2) return;
        const gone = new Set(found.map(([a, b]) => `${a},${b}`));
        columns = columns
          .map((col, cx) => col.filter((_, cy) => !gone.has(`${cx},${cy}`)))
          .filter((col) => col.length);
        g.add(found.length * (found.length - 1) * 5);
        g.sfx('pop');
        render();
        if (!columns.length) {
          g.add(1000);
          g.win('You cleared the whole board!');
        } else if (!columns.some((col, cx) => col.some((_, cy) => group(cx, cy).length > 1))) {
          g.over(`No groups left. ${columns.flat().length} blocks remained.`);
        }
      },
    });
    function render() {
      cells.forEach((cell, i) => {
        const color = at(i % N, N - 1 - Math.floor(i / N));
        cell.style.background = color === undefined ? 'transparent' : COLORS[color];
      });
    }
    g.status('Click groups of two or more. Bigger groups score far more.');
    g.set(0);
    render();
  },
};

const nonogram = {
  lowerBetter: true,
  label: 'Time',
  format: time,
  dom(g) {
    const N = 8;
    let picture;
    do picture = range(N * N).map(() => Math.random() < 0.58);
    while (range(N).some((y) => !picture.slice(y * N, y * N + N).some(Boolean)));
    const marks = Array(N * N).fill(0);
    const rowOf = (data, y) => data.slice(y * N, y * N + N);
    const colOf = (data, x) => range(N).map((y) => data[y * N + x]);
    const seconds = stopwatch(g, (s) => g.set(s));
    const size = N + 1;
    const { cells } = g.grid(size, size, {
      size: 40,
      gap: 2,
      cls: 'nonogram',
      click: (i, x, y) => {
        if (!x || !y) return;
        const k = (y - 1) * N + x - 1;
        marks[k] = (marks[k] + 1) % 3;
        g.sfx('move');
        render();
        const filled = marks.map((m) => m === 1);
        const solved = range(N).every(
          (j) =>
            String(clue(rowOf(filled, j))) === String(clue(rowOf(picture, j))) &&
            String(clue(colOf(filled, j))) === String(clue(colOf(picture, j))),
        );
        if (solved) g.win(`Picture complete in ${seconds()} seconds.`, { score: seconds() });
      },
    });
    function render() {
      cells.forEach((cell, i) => {
        const x = i % size;
        const y = Math.floor(i / size);
        if (!x || !y) {
          cell.classList.add('clue');
          if (x) cell.textContent = clue(colOf(picture, x - 1)).join('\n');
          else if (y) cell.textContent = clue(rowOf(picture, y - 1)).join(' ');
          return;
        }
        const m = marks[(y - 1) * N + x - 1];
        cell.style.background = m === 1 ? '#38bdf8' : '';
        cell.textContent = m === 2 ? '✕' : '';
      });
    }
    g.status('Numbers show the runs of filled squares in each line.');
    render();
  },
};

export default { 2048: game2048, minesweeper, sudoku, fifteen, lightsout, hanoi, codebreaker, sokoban, flood, gems, samegame, nonogram };
