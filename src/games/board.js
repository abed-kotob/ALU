import { rand, randInt, pick, range, shuffle, rect, circle, line, text, PAL, dist } from '../engine/util.js';
import { bestMove } from '../engine/ai.js';
import { chessStart, chessMoves, chessPlay, inCheck } from '../engine/rules.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winnerOf = (b) => {
  for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return b.every(Boolean) ? 'draw' : null;
};

const tictactoe = {
  dom(g) {
    let state = { b: Array(9).fill(''), turn: 'X' };
    const api = {
      moves: (s) => (winnerOf(s.b) ? [] : range(9).filter((i) => !s.b[i])),
      play: (s, i) => ({ b: s.b.map((v, k) => (k === i ? s.turn : v)), turn: s.turn === 'X' ? 'O' : 'X' }),
      max: (s) => s.turn === 'O',
      score: (s, d) => ({ O: 10 + d, X: -10 - d })[winnerOf(s.b)] || 0,
    };
    const apply = (i) => {
      state = api.play(state, i);
      g.sfx('move');
      render();
      const w = winnerOf(state.b);
      if (w === 'X') g.win('Three in a row!', { score: 1 });
      else if (w === 'O') g.over('The computer got three in a row.');
      else if (w) g.over('A draw. Against this computer, that is good!', { title: "It's a draw" });
      else if (state.turn === 'O') g.after(300, () => apply(bestMove(state, 9, api)));
    };
    const { cells } = g.grid(3, 3, {
      size: 92,
      gap: 8,
      click: (i) => {
        if (state.turn === 'X' && !state.b[i]) apply(i);
      },
    });
    function render() {
      cells.forEach((cell, i) => {
        cell.textContent = state.b[i];
        cell.style.color = state.b[i] === 'X' ? '#38bdf8' : '#f472b6';
      });
      g.status(state.turn === 'X' ? 'Your turn (X)' : 'Computer is thinking…');
    }
    render();
  },
};

// All runs of four squares on a 7×6 board.
const FOURS = [];
for (let y = 0; y < 6; y++) {
  for (let x = 0; x < 7; x++) {
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      if (x + 3 * dx < 7 && y + 3 * dy >= 0 && y + 3 * dy < 6) FOURS.push(range(4).map((k) => (y + dy * k) * 7 + x + dx * k));
    }
  }
}

const connect4 = {
  dom(g) {
    let state = { b: Array(42).fill(0), turn: 1, winner: 0 };
    const drop = (b, col) => {
      for (let y = 5; y >= 0; y--) if (!b[y * 7 + col]) return y * 7 + col;
      return -1;
    };
    const api = {
      moves: (s) => (s.winner ? [] : [3, 2, 4, 1, 5, 0, 6].filter((c) => !s.b[c])),
      play(s, c) {
        const b = s.b.slice();
        const at = drop(b, c);
        b[at] = s.turn;
        const won = FOURS.some((f) => f.includes(at) && f.every((i) => b[i] === s.turn));
        return { b, turn: 3 - s.turn, winner: won ? s.turn : 0 };
      },
      max: (s) => s.turn === 2,
      score(s, d) {
        if (s.winner) return (s.winner === 2 ? 1 : -1) * (100000 + d);
        let total = 0;
        for (const f of FOURS) {
          let mine = 0;
          let theirs = 0;
          for (const i of f) {
            if (s.b[i] === 2) mine++;
            else if (s.b[i] === 1) theirs++;
          }
          if (!theirs) total += [0, 1, 8, 50][mine] || 0;
          if (!mine) total -= [0, 1, 8, 50][theirs] || 0;
        }
        return total;
      },
    };
    const apply = (c) => {
      state = api.play(state, c);
      g.sfx('pop');
      render();
      if (state.winner === 1) g.win('Four in a row!', { score: state.b.filter((v) => !v).length * 10 });
      else if (state.winner === 2) g.over('The computer lined up four.');
      else if (!api.moves(state).length) g.over('The board is full.', { title: "It's a draw" });
      else if (state.turn === 2) g.after(350, () => apply(bestMove(state, 5, api)));
    };
    const { cells } = g.grid(7, 6, {
      size: 52,
      gap: 6,
      cls: 'round frame',
      click: (i, x) => {
        if (state.turn === 1 && !state.b[x]) apply(x);
      },
    });
    function render() {
      cells.forEach((cell, i) => (cell.style.background = ['#0f172a', '#ef4444', '#facc15'][state.b[i]]));
      g.status(state.turn === 1 ? 'Your turn (red)' : 'Computer is thinking…');
    }
    render();
  },
};

const flips = (b, i, p) => {
  if (b[i]) return [];
  const out = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const run = [];
    let x = (i % 8) + dx;
    let y = Math.floor(i / 8) + dy;
    while (x >= 0 && y >= 0 && x < 8 && y < 8 && b[y * 8 + x] === -p) {
      run.push(y * 8 + x);
      x += dx;
      y += dy;
    }
    if (run.length && x >= 0 && y >= 0 && x < 8 && y < 8 && b[y * 8 + x] === p) out.push(...run);
  }
  return out;
};

const reversi = {
  dom(g) {
    const W = [100, -20, 10, 5, 5, 10, -20, 100];
    const E = [-20, -50, -2, -2, -2, -2, -50, -20];
    const M = [10, -2, 5, 1, 1, 5, -2, 10];
    const C = [5, -2, 1, 1, 1, 1, -2, 5];
    const WEIGHT = [W, E, M, C, C, M, E, W].flat();
    const start = Array(64).fill(0);
    start[27] = start[36] = -1;
    start[28] = start[35] = 1;
    let state = { b: start, turn: 1 };
    const spots = (b, p) => range(64).filter((i) => flips(b, i, p).length);
    const api = {
      moves(s) {
        const own = spots(s.b, s.turn);
        if (own.length) return own;
        return spots(s.b, -s.turn).length ? [-1] : [];
      },
      play(s, m) {
        const b = s.b.slice();
        if (m >= 0) for (const i of [m, ...flips(s.b, m, s.turn)]) b[i] = s.turn;
        return { b, turn: -s.turn };
      },
      max: (s) => s.turn === -1,
      score(s) {
        const over = !spots(s.b, 1).length && !spots(s.b, -1).length;
        let total = 0;
        for (let i = 0; i < 64; i++) total -= s.b[i] * (over ? 1000 : WEIGHT[i]);
        return total;
      },
    };
    const count = (p) => state.b.filter((v) => v === p).length;
    const advance = () => {
      const moves = api.moves(state);
      render();
      if (!moves.length) {
        const msg = `${count(1)} – ${count(-1)}`;
        if (count(1) > count(-1)) g.win(msg, { score: count(1) });
        else g.over(msg, { title: count(1) === count(-1) ? "It's a draw" : 'Game over' });
      } else if (moves[0] === -1) {
        state = api.play(state, -1);
        g.sfx('hit');
        advance();
      } else if (state.turn === -1) {
        g.after(450, () => {
          state = api.play(state, bestMove(state, 4, api));
          g.sfx('pop');
          advance();
        });
      }
    };
    const { cells } = g.grid(8, 8, {
      size: 44,
      gap: 3,
      cls: 'reversi',
      click: (i) => {
        if (state.turn !== 1 || !flips(state.b, i, 1).length) return;
        state = api.play(state, i);
        g.sfx('move');
        advance();
      },
    });
    function render() {
      const legal = state.turn === 1 ? spots(state.b, 1) : [];
      cells.forEach((cell, i) => {
        cell.innerHTML = '';
        if (state.b[i]) g.el('span', `disc-piece ${state.b[i] === 1 ? 'dark' : 'light'}`, cell);
        cell.classList.toggle('hint', legal.includes(i));
      });
      g.status(`You (black) ${count(1)} · Computer (white) ${count(-1)}`);
    }
    advance();
  },
};

// Checkers: 1 man, 2 king; positive pieces are yours, negative the computer's.
function checkerMoves(b, side) {
  const dirs = (p) => (Math.abs(p) === 2 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[-1, -p], [1, -p]]);
  const on = (x, y) => x >= 0 && y >= 0 && x < 8 && y < 8;
  const jumps = [];
  const steps = [];
  const chase = (board, at, p, from, path, taken) => {
    let extended = false;
    for (const [dx, dy] of dirs(p)) {
      const x = (at % 8) + dx * 2;
      const y = Math.floor(at / 8) + dy * 2;
      const mid = at + dx + dy * 8;
      const to = y * 8 + x;
      if (!on(x, y) || board[to] || board[mid] * p >= 0) continue;
      extended = true;
      const next = board.slice();
      next[at] = 0;
      next[mid] = 0;
      next[to] = p;
      const crowned = Math.abs(p) === 1 && (y === 0 || y === 7);
      if (crowned) jumps.push({ from, path: [...path, to], taken: [...taken, mid] });
      else chase(next, to, p, from, [...path, to], [...taken, mid]);
    }
    if (!extended && taken.length) jumps.push({ from, path, taken });
  };
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (p * side <= 0) continue;
    chase(b, i, p, i, [], []);
    for (const [dx, dy] of dirs(p)) {
      const x = (i % 8) + dx;
      const y = Math.floor(i / 8) + dy;
      if (on(x, y) && !b[y * 8 + x]) steps.push({ from: i, path: [y * 8 + x], taken: [] });
    }
  }
  return jumps.length ? jumps : steps;
}

function checkerPlay(s, m) {
  const b = s.b.slice();
  const to = m.path[m.path.length - 1];
  let p = b[m.from];
  b[m.from] = 0;
  for (const i of m.taken) b[i] = 0;
  if (Math.abs(p) === 1 && (to < 8 || to >= 56)) p *= 2;
  b[to] = p;
  return { b, side: -s.side };
}

const checkers = {
  dom(g) {
    let state = {
      b: range(64).map((i) => {
        const y = Math.floor(i / 8);
        return (y + (i % 8)) % 2 ? (y < 3 ? -1 : y > 4 ? 1 : 0) : 0;
      }),
      side: 1,
    };
    let selected = null;
    let quiet = 0;
    const api = {
      moves: (s) => checkerMoves(s.b, s.side),
      play: checkerPlay,
      max: (s) => s.side === -1,
      score(s, d) {
        if (d > 0) return s.side === -1 ? -100000 - d : 100000 + d;
        return s.b.reduce((sum, p, i) => {
          if (!p) return sum;
          const advance = p < 0 ? Math.floor(i / 8) : 7 - Math.floor(i / 8);
          return sum - Math.sign(p) * (Math.abs(p) === 2 ? 175 : 100 + advance * 4);
        }, 0);
      },
    };
    const apply = (move) => {
      quiet = move.taken.length || Math.abs(state.b[move.from]) === 1 ? 0 : quiet + 1;
      state = api.play(state, move);
      g.sfx(move.taken.length ? 'score' : 'move');
      selected = null;
      render();
      if (!api.moves(state).length) {
        if (state.side === -1) g.win('The computer has no moves left.', { score: state.b.filter((p) => p > 0).length });
        else g.over('You have no moves left.');
      } else if (quiet >= 60) {
        g.over('No progress for 30 turns each.', { title: "It's a draw" });
      } else if (state.side === -1) {
        g.after(500, () => apply(bestMove(state, 6, api)));
      }
    };
    const { cells } = g.grid(8, 8, {
      size: 46,
      gap: 0,
      cls: 'checkerboard',
      click: (i) => {
        if (state.side !== 1) return;
        const moves = api.moves(state);
        const move = moves.find((m) => m.from === selected && m.path.at(-1) === i);
        if (move) return apply(move);
        selected = moves.some((m) => m.from === i) ? i : null;
        render();
      },
    });
    function render() {
      const moves = state.side === 1 ? api.moves(state) : [];
      const targets = moves.filter((m) => m.from === selected).map((m) => m.path.at(-1));
      cells.forEach((cell, i) => {
        const p = state.b[i];
        cell.innerHTML = '';
        if (p) g.el('span', `disc-piece ${p > 0 ? 'red' : 'light'}`, cell, Math.abs(p) === 2 ? '♛' : '');
        cell.classList.toggle('dark-square', (Math.floor(i / 8) + i) % 2 === 1);
        cell.classList.toggle('sel', i === selected);
        cell.classList.toggle('hint', targets.includes(i));
      });
      g.status(state.side === 1 ? (moves[0]?.taken.length ? 'You must capture!' : 'Your turn (red)') : 'Computer is thinking…');
    }
    render();
  },
};

const gomoku = {
  dom(g) {
    const N = 13;
    const board = Array(N * N).fill(0);
    let turn = 1;
    // Length and open ends of the line through i if p plays there.
    const lineInfo = (i, p, dx, dy) => {
      let count = 1;
      let open = 0;
      for (const sign of [1, -1]) {
        let x = (i % N) + dx * sign;
        let y = Math.floor(i / N) + dy * sign;
        while (x >= 0 && y >= 0 && x < N && y < N && board[y * N + x] === p) {
          count++;
          x += dx * sign;
          y += dy * sign;
        }
        if (x >= 0 && y >= 0 && x < N && y < N && !board[y * N + x]) open++;
      }
      return [count, open];
    };
    const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
    const worth = (i, p) =>
      DIRS.reduce((sum, [dx, dy]) => {
        const [n, open] = lineInfo(i, p, dx, dy);
        if (n >= 5) return sum + 1e6;
        if (!open) return sum;
        return sum + [0, 1, 10, 100, 2000][n] * (open === 2 ? 5 : 1);
      }, 0);
    const think = () => {
      const scored = range(N * N)
        .filter((i) => !board[i])
        .map((i) => ({
          i,
          v: worth(i, 2) * 1.1 + worth(i, 1) - (Math.abs((i % N) - 6) + Math.abs(Math.floor(i / N) - 6)) * 0.4 + Math.random(),
        }))
        .sort((a, b) => b.v - a.v);
      place(scored[0].i);
    };
    const place = (i) => {
      const p = turn;
      const won = DIRS.some(([dx, dy]) => lineInfo(i, p, dx, dy)[0] >= 5);
      board[i] = p;
      turn = 3 - p;
      g.sfx('pop');
      render(i);
      if (won) {
        if (p === 1) g.win('Five in a row!', { score: board.filter((v) => !v).length });
        else g.over('The computer got five in a row.');
      } else if (board.every(Boolean)) {
        g.over('The board is full.', { title: "It's a draw" });
      } else if (turn === 2) {
        g.after(300, think);
      }
    };
    const { cells } = g.grid(N, N, {
      size: 30,
      gap: 0,
      cls: 'goban',
      click: (i) => {
        if (turn === 1 && !board[i]) place(i);
      },
    });
    function render(last) {
      cells.forEach((cell, i) => {
        cell.innerHTML = '';
        if (board[i]) g.el('span', `disc-piece ${board[i] === 1 ? 'dark' : 'light'}${i === last ? ' last' : ''}`, cell);
      });
      g.status(turn === 1 ? 'Your turn (black)' : 'Computer is thinking…');
    }
    render();
  },
};

const chess = {
  dom(g) {
    const GLYPH = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
    const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    let position = chessStart();
    let selected = null;
    let lastMove = null;
    let quiet = 0;
    const api = {
      moves: (pos) =>
        chessMoves(pos).sort(
          (a, b) => (VALUE[pos.b[b.to].toLowerCase()] || 0) - (VALUE[pos.b[a.to].toLowerCase()] || 0),
        ),
      play: chessPlay,
      // The computer plays black and wants a high score.
      max: (pos) => !pos.white,
      score(pos, depthLeft) {
        if (depthLeft > 0) {
          if (!inCheck(pos)) return 0;
          return (pos.white ? 1 : -1) * (100000 + depthLeft);
        }
        let total = 0;
        for (let i = 0; i < 64; i++) {
          const p = pos.b[i];
          if (p === '.') continue;
          const white = p === p.toUpperCase();
          const kind = p.toLowerCase();
          const centre = 3.5 - Math.max(Math.abs((i % 8) - 3.5), Math.abs((i >> 3) - 3.5));
          let v = VALUE[kind];
          if (kind === 'n' || kind === 'b') v += centre * 10;
          if (kind === 'p') v += (white ? 6 - (i >> 3) : (i >> 3) - 1) * 6 + centre * 4;
          if (kind === 'k') v -= centre * 8;
          total += white ? -v : v;
        }
        return total;
      },
    };
    const apply = (move) => {
      quiet = position.b[move.to] !== '.' || position.b[move.from].toLowerCase() === 'p' ? 0 : quiet + 1;
      position = chessPlay(position, move);
      lastMove = move;
      selected = null;
      g.sfx('pop');
      render();
      const replies = chessMoves(position);
      if (!replies.length) {
        if (!inCheck(position)) g.over('Stalemate.', { title: "It's a draw" });
        else if (position.white) g.over('Checkmate. The computer wins.');
        else g.win('Checkmate! You win.', { score: 1 });
      } else if (quiet >= 100 || position.b.every((p) => p === '.' || p.toLowerCase() === 'k')) {
        g.over('Neither side can make progress.', { title: "It's a draw" });
      } else if (!position.white) {
        g.after(250, () => apply(bestMove(position, 3, api)));
      }
    };
    const { cells } = g.grid(8, 8, {
      size: 48,
      gap: 0,
      cls: 'checkerboard chessboard',
      click: (i) => {
        if (!position.white) return;
        const moves = chessMoves(position);
        const move = moves.find((m) => m.from === selected && m.to === i);
        if (move) return apply(move);
        selected = moves.some((m) => m.from === i) ? i : null;
        render();
      },
    });
    function render() {
      const targets = selected === null ? [] : chessMoves(position).filter((m) => m.from === selected).map((m) => m.to);
      cells.forEach((cell, i) => {
        const p = position.b[i];
        cell.innerHTML = '';
        if (p !== '.') g.el('span', `piece ${p === p.toUpperCase() ? 'white' : 'black'}`, cell, `${GLYPH[p.toLowerCase()]}\uFE0E`);
        cell.classList.toggle('dark-square', ((i >> 3) + i) % 2 === 1);
        cell.classList.toggle('sel', i === selected);
        cell.classList.toggle('last', Boolean(lastMove) && (i === lastMove.from || i === lastMove.to));
        cell.classList.toggle('hint', targets.includes(i));
      });
      const check = inCheck(position) ? ' Check!' : '';
      g.status((position.white ? 'Your turn (white).' : 'Computer is thinking…') + check);
    }
    render();
  },
};

const dotsboxes = {
  w: 360,
  h: 400,
  start: 'now',
  canvas(g) {
    const N = 4;
    const S = 76;
    const OX = 28;
    const OY = 68;
    const edges = [];
    for (let y = 0; y <= N; y++) for (let x = 0; x < N; x++) edges.push({ a: [x, y], b: [x + 1, y], owner: 0 });
    for (let y = 0; y < N; y++) for (let x = 0; x <= N; x++) edges.push({ a: [x, y], b: [x, y + 1], owner: 0 });
    const boxes = [];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        boxes.push({ x, y, owner: 0, edges: [y * N + x, (y + 1) * N + x, N * (N + 1) + y * (N + 1) + x, N * (N + 1) + y * (N + 1) + x + 1] });
      }
    }
    let turn = 1;
    let wait = 0;
    let hover = -1;
    const sides = (box) => box.edges.filter((e) => edges[e].owner).length;
    const owned = (p) => boxes.filter((b) => b.owner === p).length;
    const take = (i) => {
      edges[i].owner = turn;
      let claimed = 0;
      for (const b of boxes) {
        if (!b.owner && sides(b) === 4) {
          b.owner = turn;
          claimed++;
        }
      }
      g.sfx(claimed ? 'score' : 'move');
      if (turn === 1 && claimed) g.set(owned(1));
      if (!claimed) turn = 3 - turn;
      wait = 30;
      if (boxes.every((b) => b.owner)) {
        const msg = `${owned(1)} – ${owned(2)}`;
        if (owned(1) > owned(2)) g.win(msg);
        else g.over(msg, { title: owned(1) === owned(2) ? "It's a draw" : 'Game over' });
      }
    };
    const think = () => {
      const free = range(edges.length).filter((i) => !edges[i].owner);
      const completes = (i) => boxes.some((b) => b.edges.includes(i) && sides(b) === 3);
      const gifts = (i) => boxes.filter((b) => b.edges.includes(i) && sides(b) === 2).length;
      const safe = free.filter((i) => !gifts(i));
      take(free.find(completes) ?? pick(safe.length ? safe : free.filter((i) => gifts(i) === Math.min(...free.map(gifts)))));
    };
    const nearest = (x, y) => {
      let best = -1;
      let d = 26;
      edges.forEach((e, i) => {
        const mx = OX + ((e.a[0] + e.b[0]) / 2) * S;
        const my = OY + ((e.a[1] + e.b[1]) / 2) * S;
        const here = dist(x, y, mx, my) + (e.owner ? 100 : 0);
        if (here < d + 12) {
          d = here;
          best = i;
        }
      });
      return best;
    };
    g.set(0);
    return {
      move(x, y) {
        hover = nearest(x, y);
      },
      down(x, y) {
        const i = nearest(x, y);
        if (turn === 1 && i >= 0 && !edges[i].owner) take(i);
      },
      update() {
        if (turn === 2 && --wait <= 0) think();
      },
      draw(c) {
        rect(c, 0, 0, 360, 400, '#fefce8');
        text(c, `You ${owned(1)}`, 90, 30, 22, '#2563eb');
        text(c, `CPU ${owned(2)}`, 270, 30, 22, '#dc2626');
        for (const b of boxes) {
          if (b.owner) rect(c, OX + b.x * S + 5, OY + b.y * S + 5, S - 10, S - 10, b.owner === 1 ? '#93c5fd' : '#fca5a5', 8);
        }
        edges.forEach((e, i) => {
          const color = e.owner === 1 ? '#2563eb' : e.owner === 2 ? '#dc2626' : i === hover && turn === 1 ? '#94a3b8' : '#e7e5e4';
          line(c, OX + e.a[0] * S, OY + e.a[1] * S, OX + e.b[0] * S, OY + e.b[1] * S, color, 7);
        });
        for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) circle(c, OX + x * S, OY + y * S, 7, '#1c1917');
      },
    };
  },
};

const nim = {
  dom(g) {
    const rows = [1, 3, 5, 7];
    let mine = true;
    const wrap = g.el('div', 'nim');
    // The player forced to take the last stick loses.
    const think = () => {
      const sum = rows.reduce((a, n) => a ^ n, 0);
      const moves = rows.flatMap((n, r) => range(n).map((left) => ({ r, left })));
      const good = moves.find(({ r, left }) => {
        const after = rows.map((n, k) => (k === r ? left : n));
        const x = after.reduce((a, n) => a ^ n, 0);
        return after.every((n) => n <= 1) ? after.filter(Boolean).length % 2 === 1 : x === 0;
      });
      const move = good && (sum || rows.every((n) => n <= 1)) && Math.random() < 0.8 ? good : pick(moves);
      take(move.r, move.left);
    };
    const take = (r, left) => {
      const taken = rows[r] - left;
      rows[r] = left;
      g.sfx('pop');
      const mover = mine;
      mine = !mine;
      render(mover ? '' : `Computer took ${taken} from row ${r + 1}. `);
      if (rows.every((n) => !n)) {
        if (mover) g.over('You had to take the last stick.');
        else g.win('The computer took the last stick!', { score: 1 });
      } else if (!mine) {
        g.after(700, think);
      }
    };
    function render(note = '') {
      wrap.innerHTML = '';
      rows.forEach((n, r) => {
        const row = g.el('div', 'nim-row', wrap);
        for (let i = 0; i < n; i++) {
          const stick = g.el('button', 'stick', row);
          stick.setAttribute('aria-label', `Row ${r + 1}, stick ${i + 1}`);
          stick.addEventListener('click', () => {
            if (mine && !g.isOver) take(r, i);
          });
        }
      });
      g.status(note + (mine ? 'Your turn. Do not take the last stick!' : 'Computer is thinking…'));
    }
    render();
  },
};

function mancalaPlay(s, pit) {
  const b = s.b.slice();
  const store = s.turn ? 13 : 6;
  const skip = s.turn ? 6 : 13;
  let seeds = b[pit];
  b[pit] = 0;
  let i = pit;
  while (seeds) {
    i = (i + 1) % 14;
    if (i === skip) continue;
    b[i]++;
    seeds--;
  }
  const own = s.turn ? i >= 7 && i <= 12 : i >= 0 && i <= 5;
  if (own && b[i] === 1 && b[12 - i]) {
    b[store] += b[12 - i] + 1;
    b[i] = 0;
    b[12 - i] = 0;
  }
  const sideEmpty = (from) => range(6).every((k) => !b[from + k]);
  if (sideEmpty(0) || sideEmpty(7)) {
    for (const [from, to] of [[0, 6], [7, 13]]) {
      for (let k = from; k < from + 6; k++) {
        b[to] += b[k];
        b[k] = 0;
      }
    }
  }
  return { b, turn: i === store ? s.turn : 1 - s.turn };
}

const mancala = {
  dom(g) {
    let state = { b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], turn: 0 };
    const api = {
      moves: (s) => range(6).map((k) => (s.turn ? 7 : 0) + k).filter((i) => s.b[i]),
      play: mancalaPlay,
      max: (s) => s.turn === 1,
      score: (s) => (s.b[13] - s.b[6]) * 10 + range(6).reduce((sum, k) => sum + s.b[7 + k] - s.b[k], 0),
    };
    const board = g.el('div', 'mancala');
    const buttons = range(14).map((i) => {
      const b = g.el('button', i === 6 || i === 13 ? 'pit store' : 'pit', board);
      const column = i < 6 ? i + 2 : i === 6 ? 8 : i === 13 ? 1 : 14 - i;
      b.style.gridColumn = column;
      b.style.gridRow = i === 6 || i === 13 ? '1 / 3' : i < 6 ? 2 : 1;
      g.on(b, 'click', () => {
        if (!g.isOver && state.turn === 0 && i < 6 && state.b[i]) apply(i);
      });
      return b;
    });
    const apply = (pit) => {
      state = mancalaPlay(state, pit);
      g.sfx('pop');
      render();
      if (!api.moves(state).length) {
        const msg = `${state.b[6]} – ${state.b[13]}`;
        if (state.b[6] > state.b[13]) g.win(msg, { score: state.b[6] });
        else g.over(msg, { title: state.b[6] === state.b[13] ? "It's a draw" : 'Game over' });
      } else if (state.turn === 1) {
        g.after(800, () => apply(bestMove(state, 7, api)));
      }
    };
    function render() {
      buttons.forEach((b, i) => {
        b.textContent = state.b[i];
        b.setAttribute('aria-label', `Pit ${i + 1}: ${state.b[i]} seeds`);
      });
      g.status(state.turn === 0 ? 'Your turn: bottom row, your store is on the right.' : 'Computer is playing…');
    }
    render();
  },
};

const battleship = {
  lowerBetter: true,
  label: 'Shots',
  dom(g) {
    const fleet = () => {
      const ships = [];
      const taken = new Set();
      for (const len of [5, 4, 3, 3, 2]) {
        for (;;) {
          const across = Math.random() < 0.5;
          const x = randInt(0, across ? 10 - len : 9);
          const y = randInt(0, across ? 9 : 10 - len);
          const cells = range(len).map((i) => (across ? y * 10 + x + i : (y + i) * 10 + x));
          if (cells.some((c) => taken.has(c))) continue;
          cells.forEach((c) => taken.add(c));
          ships.push(cells);
          break;
        }
      }
      return { ships, shots: new Set() };
    };
    const enemy = fleet();
    const mine = fleet();
    let myTurn = true;
    let shots = 0;
    const occupied = (f, i) => f.ships.some((s) => s.includes(i));
    const sunk = (f, s) => s.every((c) => f.shots.has(c));
    const beaten = (f) => f.ships.every((s) => sunk(f, s));
    g.el('h3', 'board-title', g.root, 'Enemy waters');
    const top = g.grid(10, 10, {
      size: 28,
      gap: 2,
      click: (i) => {
        if (!myTurn || enemy.shots.has(i)) return;
        enemy.shots.add(i);
        g.set(++shots);
        g.sfx(occupied(enemy, i) ? 'score' : 'pop');
        myTurn = false;
        render();
        if (beaten(enemy)) g.win(`You sank the fleet in ${shots} shots.`);
        else g.after(500, reply);
      },
    });
    g.el('h3', 'board-title', g.root, 'Your fleet');
    const bottom = g.grid(10, 10, { size: 18, gap: 1 });
    // Chase the neighbours of hits on ships still afloat, otherwise hunt.
    const reply = () => {
      const afloat = mine.ships.filter((s) => !sunk(mine, s));
      const hits = [...mine.shots].filter((i) => afloat.some((s) => s.includes(i)));
      const beside = (i) =>
        [i - 10, i + 10, i % 10 ? i - 1 : -1, i % 10 < 9 ? i + 1 : -1].filter((j) => j >= 0 && j < 100 && !mine.shots.has(j));
      let targets = hits.flatMap(beside);
      const lined = targets.filter((t) =>
        hits.some((h) => [1, 10].includes(Math.abs(t - h)) && hits.includes(2 * h - t)),
      );
      if (lined.length) targets = lined;
      if (!targets.length) targets = range(100).filter((i) => !mine.shots.has(i) && (i + Math.floor(i / 10)) % 2 === 0);
      if (!targets.length) targets = range(100).filter((i) => !mine.shots.has(i));
      mine.shots.add(pick(targets));
      myTurn = true;
      render();
      if (beaten(mine)) g.over('Your fleet was sunk.');
    };
    function paint(cells, f, show) {
      cells.forEach((cell, i) => {
        const shot = f.shots.has(i);
        const ship = occupied(f, i);
        const down = ship && f.ships.some((s) => s.includes(i) && sunk(f, s));
        cell.style.background = down ? '#7f1d1d' : shot && ship ? '#f97316' : shot ? '#475569' : show && ship ? '#94a3b8' : '#0c4a6e';
        cell.textContent = shot ? (ship ? '✕' : '•') : '';
      });
    }
    function render() {
      paint(top.cells, enemy, false);
      paint(bottom.cells, mine, true);
      g.status(`Enemy ships afloat: ${enemy.ships.filter((s) => !sunk(enemy, s)).length} · Yours: ${mine.ships.filter((s) => !sunk(mine, s)).length}`);
    }
    render();
  },
};

const memory = {
  lowerBetter: true,
  label: 'Moves',
  dom(g) {
    const SYMBOLS = ['🍎', '🍌', '🍇', '🍓', '🍒', '🥝', '🍍', '🥥', '🥕', '🌽', '🍋', '🍑'];
    const cards = shuffle([...SYMBOLS, ...SYMBOLS]).map((symbol) => ({ symbol, open: false, done: false }));
    let first = null;
    let locked = false;
    let moves = 0;
    const { cells } = g.grid(6, 4, {
      size: 62,
      gap: 8,
      click: (i) => {
        const card = cards[i];
        if (locked || card.open || card.done) return;
        card.open = true;
        g.sfx('move');
        if (first === null) {
          first = card;
        } else {
          const other = first;
          first = null;
          g.set(++moves);
          if (other.symbol === card.symbol) {
            other.done = card.done = true;
            g.sfx('score');
          } else {
            locked = true;
            g.after(800, () => {
              other.open = card.open = false;
              locked = false;
              render();
            });
          }
        }
        render();
        if (cards.every((c) => c.done)) g.win(`All pairs found in ${moves} moves.`);
      },
    });
    function render() {
      cells.forEach((cell, i) => {
        const card = cards[i];
        cell.textContent = card.open || card.done ? card.symbol : '❔';
        cell.classList.toggle('found', card.done);
        cell.setAttribute('aria-label', card.open || card.done ? card.symbol : 'Hidden tile');
      });
      g.status(`Pairs ${cards.filter((c) => c.done).length / 2} of ${SYMBOLS.length}`);
    }
    g.set(0);
    render();
  },
};

const ultimate = {
  dom(g) {
    const boards = range(9).map(() => Array(9).fill(''));
    const owner = Array(9).fill('');
    let active = -1; // which small board must be played, -1 = any
    let turn = 'X';
    const playable = (b) => !owner[b] && boards[b].includes('');
    const moves = () =>
      range(81).filter((m) => {
        const b = Math.floor(m / 9);
        return playable(b) && !boards[b][m % 9] && (active < 0 || active === b);
      });
    const wins = (cells, i, p) => winnerOf(cells.map((v, k) => (k === i ? p : v))) === p;
    const think = () => {
      const scored = moves().map((m) => {
        const b = Math.floor(m / 9);
        const c = m % 9;
        let v = Math.random() * 2 + (c === 4 ? 2 : 0) + (b === 4 ? 1 : 0);
        if (wins(boards[b], c, 'O')) v += wins(owner, b, 'O') ? 1000 : 30;
        if (wins(boards[b], c, 'X')) v += wins(owner, b, 'X') ? 200 : 12;
        // Where would this send you?
        if (!playable(c)) v -= 8;
        else if (range(9).some((k) => !boards[c][k] && wins(boards[c], k, 'X'))) v -= wins(owner, c, 'X') ? 100 : 9;
        return { m, v };
      });
      play(scored.sort((a, b) => b.v - a.v)[0].m);
    };
    const play = (m) => {
      const b = Math.floor(m / 9);
      const c = m % 9;
      boards[b][c] = turn;
      const small = winnerOf(boards[b]);
      if (small && !owner[b]) owner[b] = small;
      active = playable(c) ? c : -1;
      g.sfx('move');
      const total = winnerOf(owner);
      const mover = turn;
      turn = turn === 'X' ? 'O' : 'X';
      render();
      if (total === 'X' || total === 'O') {
        if (mover === 'X') g.win('You took three boards in a row!', { score: 1 });
        else g.over('The computer took three boards in a row.');
      } else if (!moves().length) {
        const mine = owner.filter((v) => v === 'X').length;
        const theirs = owner.filter((v) => v === 'O').length;
        g.over(`Boards ${mine} – ${theirs}`, { title: "It's a draw" });
      } else if (turn === 'O') {
        g.after(450, think);
      }
    };
    // Cells are laid out row by row on screen; map each to (board, cell).
    const idOf = (x, y) => (Math.floor(y / 3) * 3 + Math.floor(x / 3)) * 9 + (y % 3) * 3 + (x % 3);
    const { cells } = g.grid(9, 9, {
      size: 36,
      gap: 2,
      cls: 'ultimate',
      click: (i, x, y) => {
        const m = idOf(x, y);
        if (turn === 'X' && moves().includes(m)) play(m);
      },
    });
    function render() {
      const legal = turn === 'X' ? moves() : [];
      cells.forEach((cell, i) => {
        const m = idOf(i % 9, Math.floor(i / 9));
        const b = Math.floor(m / 9);
        const v = boards[b][m % 9];
        cell.textContent = v;
        cell.style.color = v === 'X' ? '#38bdf8' : '#f472b6';
        cell.style.background = owner[b] === 'X' ? '#0c4a6e' : owner[b] === 'O' ? '#831843' : '';
        cell.classList.toggle('hint-soft', legal.includes(m));
        cell.classList.toggle('edge-right', i % 9 === 2 || i % 9 === 5);
        cell.classList.toggle('edge-bottom', Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5);
      });
      g.status(turn === 'X' ? 'Your turn (X): play in a highlighted square.' : 'Computer is thinking…');
    }
    render();
  },
};

export default { tictactoe, connect4, reversi, checkers, gomoku, chess, dotsboxes, nim, mancala, battleship, memory, ultimate };
