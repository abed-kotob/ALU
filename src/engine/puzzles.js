// Puzzle generators and solvers, free of the DOM so they can be tested.
// Every generator here produces a puzzle that can be solved.

import { rand, randInt, pick, range, shuffle } from './util.js';

// ---- 2048 ------------------------------------------------------------
export function slideRow(row) {
  const tiles = row.filter(Boolean);
  const out = [];
  let gained = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === tiles[i + 1]) {
      out.push(tiles[i] * 2);
      gained += tiles[i] * 2;
      i++;
    } else {
      out.push(tiles[i]);
    }
  }
  while (out.length < row.length) out.push(0);
  return { row: out, gained };
}

// ---- Sudoku ----------------------------------------------------------
function candidates(g, i) {
  const r = Math.floor(i / 9);
  const c = i % 9;
  const used = new Set();
  for (let k = 0; k < 9; k++) {
    used.add(g[r * 9 + k]);
    used.add(g[k * 9 + c]);
    used.add(g[(r - (r % 3) + Math.floor(k / 3)) * 9 + c - (c % 3) + (k % 3)]);
  }
  return range(9).map((n) => n + 1).filter((n) => !used.has(n));
}

// Counts solutions up to `limit`; optionally fills `g` with the first one.
export function solveSudoku(g, limit = 2, random = false) {
  let best = -1;
  let options = null;
  for (let i = 0; i < 81; i++) {
    if (g[i]) continue;
    const c = candidates(g, i);
    if (!options || c.length < options.length) {
      best = i;
      options = c;
      if (c.length < 2) break;
    }
  }
  if (best < 0) return 1;
  let found = 0;
  for (const n of random ? shuffle(options) : options) {
    g[best] = n;
    found += solveSudoku(g, limit - found, random);
    if (found >= limit) {
      if (!random) g[best] = 0;
      return found;
    }
    g[best] = 0;
  }
  return found;
}

export function makeSudoku(holes = 46) {
  const solution = Array(81).fill(0);
  solveSudoku(solution, 1, true);
  const puzzle = solution.slice();
  let removed = 0;
  for (const i of shuffle(range(81))) {
    if (removed >= holes) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (solveSudoku(puzzle.slice(), 2) === 1) removed++;
    else puzzle[i] = keep;
  }
  return { puzzle, solution };
}

// ---- Box pusher (Sokoban) --------------------------------------------
// Built backwards from the solved state by pulling crates, so always solvable.
export function makeSokoban(boxCount = 3, size = 8) {
  const DIRS = [-1, 1, -size, size];
  for (;;) {
    const wall = range(size * size).map((i) => {
      const x = i % size;
      const y = Math.floor(i / size);
      return x === 0 || y === 0 || x === size - 1 || y === size - 1 || Math.random() < 0.12;
    });
    const floor = range(size * size).filter((i) => !wall[i]);
    if (floor.length < boxCount * 5) continue;
    const seen = new Set([floor[0]]);
    const todo = [floor[0]];
    while (todo.length) {
      const i = todo.pop();
      for (const d of DIRS) {
        if (!wall[i + d] && !seen.has(i + d)) {
          seen.add(i + d);
          todo.push(i + d);
        }
      }
    }
    if (seen.size !== floor.length) continue;

    const targets = shuffle(floor.slice()).slice(0, boxCount);
    const boxes = new Set(targets);
    let player = pick(floor.filter((i) => !boxes.has(i)));
    let last = 0;
    for (let step = 0; step < 900; step++) {
      // Prefer pulling when a crate is next to the player.
      const pulls = DIRS.filter(
        (d) => boxes.has(player + d) && !wall[player - d] && !boxes.has(player - d),
      );
      if (pulls.length && Math.random() < 0.6 && !(pulls.length === 1 && pulls[0] === -last)) {
        const d = pick(pulls);
        boxes.delete(player + d);
        boxes.add(player);
        player -= d;
        last = d;
      } else {
        const moves = DIRS.filter((d) => !wall[player + d] && !boxes.has(player + d));
        if (moves.length) player += pick(moves);
        last = 0;
      }
    }
    const distance = [...boxes].reduce((sum, b) => {
      const near = Math.min(
        ...targets.map(
          (t) => Math.abs((b % size) - (t % size)) + Math.abs(Math.floor(b / size) - Math.floor(t / size)),
        ),
      );
      return sum + near;
    }, 0);
    const onTarget = targets.filter((t) => boxes.has(t)).length;
    if (distance >= boxCount * 2 && onTarget === 0) {
      return { size, wall, targets, boxes: [...boxes], player };
    }
  }
}

// ---- Binary puzzle (Takuzu) ------------------------------------------
export function takuzuValid(g, n) {
  const lines = [];
  for (let i = 0; i < n; i++) {
    lines.push(range(n).map((k) => g[i * n + k]));
    lines.push(range(n).map((k) => g[k * n + i]));
  }
  for (const l of lines) {
    for (let k = 0; k + 2 < n; k++) {
      if (l[k] !== null && l[k] === l[k + 1] && l[k] === l[k + 2]) return false;
    }
    for (const v of [0, 1]) if (l.filter((x) => x === v).length > n / 2) return false;
  }
  // Complete rows must differ from each other, and so must columns.
  for (const parity of [0, 1]) {
    const full = lines.filter((l, i) => i % 2 === parity && !l.includes(null)).map(String);
    if (new Set(full).size !== full.length) return false;
  }
  return true;
}

export function solveTakuzu(g, n, limit = 2, random = false) {
  const i = g.indexOf(null);
  if (i < 0) return 1;
  let found = 0;
  for (const v of random && Math.random() < 0.5 ? [1, 0] : [0, 1]) {
    g[i] = v;
    if (takuzuValid(g, n)) found += solveTakuzu(g, n, limit - found, random);
    if (found >= limit) {
      if (!random) g[i] = null;
      return found;
    }
    g[i] = null;
  }
  return found;
}

export function makeTakuzu(n = 6) {
  const solution = Array(n * n).fill(null);
  solveTakuzu(solution, n, 1, true);
  const puzzle = solution.slice();
  for (const i of shuffle(range(n * n))) {
    const keep = puzzle[i];
    puzzle[i] = null;
    if (solveTakuzu(puzzle.slice(), n, 2) !== 1) puzzle[i] = keep;
  }
  return { puzzle, solution };
}

// ---- Dot connect -----------------------------------------------------
// Cut one snake-like path that covers the grid into coloured segments.
export function makeFlow(n = 6) {
  const path = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) path.push(y * n + (y % 2 ? n - 1 - x : x));
  const near = (a, b) => Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1;
  // "Backbite" moves turn the snake into a random path that still covers everything.
  for (let k = 0; k < n * n * 40; k++) {
    if (Math.random() < 0.5) path.reverse();
    const end = path[0];
    const options = path.map((v, i) => i).filter((i) => i > 1 && near(path[i], end));
    if (!options.length) continue;
    const j = pick(options);
    path.splice(0, j, ...path.slice(0, j).reverse());
  }
  const paths = [];
  let at = 0;
  while (at < path.length) {
    let len = randInt(3, n + 2);
    if (path.length - at - len < 3) len = path.length - at;
    paths.push(path.slice(at, at + len));
    at += len;
  }
  return { n, paths };
}

// ---- Unblock (sliding cars) ------------------------------------------
// A car is { x, y, len, horizontal }. Car 0 is red, in row 2, exiting right.
export function carCells(car) {
  return range(car.len).map((i) => (car.horizontal ? car.y * 6 + car.x + i : (car.y + i) * 6 + car.x));
}

export function carRange(cars, k) {
  const taken = new Set(cars.flatMap((c, i) => (i === k ? [] : carCells(c))));
  const car = cars[k];
  const at = car.horizontal ? car.x : car.y;
  const free = (p) => (car.horizontal ? !taken.has(car.y * 6 + p) : !taken.has(p * 6 + car.x));
  let min = at;
  let max = at;
  while (min > 0 && free(min - 1)) min--;
  while (max + car.len < 6 && free(max + car.len)) max++;
  return [min, max];
}

// Breadth-first search; returns the fewest slides needed, or -1.
export function solveUnblock(start, cap = 6000) {
  const key = (cars) => cars.map((c) => (c.horizontal ? c.x : c.y)).join('');
  const seen = new Set([key(start)]);
  let layer = [start];
  for (let depth = 0; layer.length && seen.size < cap; depth++) {
    const next = [];
    for (const cars of layer) {
      if (cars[0].x === 4) return depth;
      cars.forEach((car, k) => {
        const [min, max] = carRange(cars, k);
        for (let p = min; p <= max; p++) {
          const moved = cars.slice();
          moved[k] = car.horizontal ? { ...car, x: p } : { ...car, y: p };
          const id = key(moved);
          if (!seen.has(id)) {
            seen.add(id);
            next.push(moved);
          }
        }
      });
    }
    layer = next;
  }
  return -1;
}

export function makeUnblock(minMoves = 5, tries = 250) {
  let best = null;
  // Settle for the hardest board found so far rather than freeze the page.
  const until = performance.now() + 350;
  for (let t = 0; t < tries && !(best && performance.now() > until); t++) {
    const cars = [{ x: randInt(0, 1), y: 2, len: 2, horizontal: true }];
    const taken = new Set(carCells(cars[0]));
    const count = randInt(8, 11);
    for (let i = 0; i < 60 && cars.length < count; i++) {
      const horizontal = Math.random() < 0.45;
      const len = Math.random() < 0.3 ? 3 : 2;
      const car = { x: randInt(0, horizontal ? 6 - len : 5), y: randInt(0, horizontal ? 5 : 6 - len), len, horizontal };
      // Another flat car in the exit row could never get out of the way.
      if (horizontal && car.y === 2) continue;
      if (carCells(car).some((c) => taken.has(c))) continue;
      for (const c of carCells(car)) taken.add(c);
      cars.push(car);
    }
    const moves = solveUnblock(cars);
    if (moves > (best?.moves ?? 0)) best = { cars, moves };
    if (moves >= minMoves) break;
  }
  return best;
}

// ---- Colour sort -----------------------------------------------------
export function canPour(tubes, from, to) {
  const a = tubes[from];
  const b = tubes[to];
  if (from === to || !a.length || b.length >= 4) return false;
  return !b.length || b[b.length - 1] === a[a.length - 1];
}

export function pour(tubes, from, to) {
  const next = tubes.map((t) => t.slice());
  const color = next[from][next[from].length - 1];
  while (next[from].length && next[from][next[from].length - 1] === color && next[to].length < 4) {
    next[to].push(next[from].pop());
  }
  return next;
}

export const sorted = (tubes) =>
  tubes.every((t) => !t.length || (t.length === 4 && t.every((c) => c === t[0])));

export function solveWater(tubes, budget = { n: 4000 }, seen = new Set()) {
  if (sorted(tubes)) return true;
  const key = tubes.map((t) => t.join('')).sort().join('|');
  if (seen.has(key) || budget.n-- <= 0) return false;
  seen.add(key);
  for (let a = 0; a < tubes.length; a++) {
    for (let b = 0; b < tubes.length; b++) {
      if (!canPour(tubes, a, b)) continue;
      if (!tubes[b].length && tubes[a].every((c) => c === tubes[a][0])) continue;
      if (solveWater(pour(tubes, a, b), budget, seen)) return true;
    }
  }
  return false;
}

export function makeWater(colors = 5) {
  for (;;) {
    const units = shuffle(range(colors).flatMap((c) => [c, c, c, c]));
    const tubes = range(colors).map((i) => units.slice(i * 4, i * 4 + 4));
    tubes.push([], []);
    if (!sorted(tubes) && solveWater(tubes)) return tubes;
  }
}

// ---- Pipes -----------------------------------------------------------
// Each tile is a bit mask of openings: 1 up, 2 right, 4 down, 8 left.
export const rotatePipe = (m) => ((m << 1) | (m >> 3)) & 15;

export function makePipes(n = 6) {
  const tiles = Array(n * n).fill(0);
  const seen = new Set([0]);
  const todo = [0];
  // Grow a random spanning tree over the grid.
  while (todo.length) {
    const at = Math.random() < 0.6 ? todo.length - 1 : randInt(0, todo.length - 1);
    const i = todo[at];
    const x = i % n;
    const y = Math.floor(i / n);
    const options = [
      [y > 0, i - n, 1, 4],
      [x < n - 1, i + 1, 2, 8],
      [y < n - 1, i + n, 4, 1],
      [x > 0, i - 1, 8, 2],
    ].filter(([ok, j]) => ok && !seen.has(j));
    if (!options.length) {
      todo.splice(at, 1);
      continue;
    }
    const [, j, mine, theirs] = pick(options);
    tiles[i] |= mine;
    tiles[j] |= theirs;
    seen.add(j);
    todo.push(j);
  }
  return tiles;
}

// Tiles reachable by water from the middle of the grid.
export function wetPipes(tiles, n) {
  const start = Math.floor(n / 2) * n + Math.floor(n / 2);
  const wet = new Set([start]);
  const todo = [start];
  while (todo.length) {
    const i = todo.pop();
    const x = i % n;
    const y = Math.floor(i / n);
    for (const [ok, j, mine, theirs] of [
      [y > 0, i - n, 1, 4],
      [x < n - 1, i + 1, 2, 8],
      [y < n - 1, i + n, 4, 1],
      [x > 0, i - 1, 8, 2],
    ]) {
      if (ok && tiles[i] & mine && tiles[j] & theirs && !wet.has(j)) {
        wet.add(j);
        todo.push(j);
      }
    }
  }
  return wet;
}

// ---- Laser mirrors ---------------------------------------------------
// Mirrors are '/' or '\'. Directions: 0 up, 1 right, 2 down, 3 left.
const BOUNCE = { '/': [1, 0, 3, 2], '\\': [3, 2, 1, 0] };
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function traceLaser(level, mirrors) {
  let { x, y } = level.source;
  let dir = 1;
  const cells = [];
  for (let i = 0; i < 200; i++) {
    if (x < 0 || y < 0 || x >= level.n || y >= level.n) break;
    const id = y * level.n + x;
    cells.push(id);
    if (id === level.target) return { cells, hit: true };
    if (mirrors.has(id)) dir = BOUNCE[mirrors.get(id)][dir];
    x += STEP[dir][0];
    y += STEP[dir][1];
  }
  return { cells, hit: false };
}

export function makeMirrors(n = 7, turns = 5) {
  for (;;) {
    let x = 0;
    let y = randInt(0, n - 1);
    const source = { x, y };
    let dir = 1;
    const used = new Set([y * n + x]);
    const solution = new Map();
    let ok = true;
    for (let t = 0; t <= turns && ok; t++) {
      const len = randInt(1, n - 2);
      for (let s = 0; s < len; s++) {
        const nx = x + STEP[dir][0];
        const ny = y + STEP[dir][1];
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) break;
        x = nx;
        y = ny;
        const id = y * n + x;
        // The path may cross itself, but never through a mirror.
        if (solution.has(id)) ok = false;
        used.add(id);
      }
      const id = y * n + x;
      if (t === turns || !ok) break;
      if (solution.has(id) || (x === source.x && y === source.y)) {
        ok = false;
        break;
      }
      const newDir = (dir + (Math.random() < 0.5 ? 1 : 3)) % 4;
      const kind = BOUNCE['/'][dir] === newDir ? '/' : '\\';
      solution.set(id, kind);
      dir = newDir;
    }
    const target = y * n + x;
    const level = { n, source, target };
    if (!ok || solution.size < turns - 1 || solution.has(target) || !traceLaser(level, solution).hit) continue;
    // Decoy mirrors off the path, then scramble every mirror.
    for (const id of shuffle(range(n * n)).filter((i) => !used.has(i)).slice(0, 4)) {
      solution.set(id, Math.random() < 0.5 ? '/' : '\\');
    }
    const mirrors = new Map([...solution].map(([id]) => [id, rand(0, 1) < 0.5 ? '/' : '\\']));
    if (traceLaser(level, mirrors).hit) continue;
    return { ...level, mirrors, solution };
  }
}

// ---- Nonogram --------------------------------------------------------
export function clue(line) {
  const out = [];
  let run = 0;
  for (const v of line) {
    if (v) run++;
    else if (run) {
      out.push(run);
      run = 0;
    }
  }
  if (run) out.push(run);
  return out.length ? out : [0];
}
