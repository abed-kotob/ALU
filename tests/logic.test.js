import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, CATEGORIES } from '../src/catalog.js';
import { bowlingScore, chessStart, chessMoves, chessPlay } from '../src/engine/rules.js';
import {
  slideRow, makeSudoku, solveSudoku, makeSokoban, makeTakuzu, solveTakuzu, takuzuValid, makeFlow,
  makeUnblock, solveUnblock, makeWater, solveWater, makePipes, wetPipes, makeMirrors, traceLaser,
} from '../src/engine/puzzles.js';

const times = (n, fn) => {
  for (let i = 0; i < n; i++) fn(i);
};

test('the catalog has 100 games, each with one category', () => {
  assert.equal(GAMES.length, 100);
  assert.equal(new Set(GAMES.map((g) => g.id)).size, 100);
  for (const game of GAMES) assert.ok(CATEGORIES.includes(game.category), game.id);
});

// Published move counts for chess move generators.
function perft(position, depth) {
  if (!depth) return 1;
  return chessMoves(position).reduce((sum, move) => sum + perft(chessPlay(position, move), depth - 1), 0);
}

test('chess move generation from the opening position', () => {
  assert.deepEqual([1, 2, 3, 4].map((d) => perft(chessStart(), d)), [20, 400, 8902, 197281]);
});

test('chess castling, pins and en passant', () => {
  const rows = 'r...k..r/p.ppqpb./bn..pnp./...PN.../.p..P.../..N..Q.p/PPPBBPPP/R...K..R';
  const position = { b: rows.replaceAll('/', '').split(''), white: true, castle: 'KQkq', ep: -1 };
  assert.deepEqual([1, 2, 3].map((d) => perft(position, d)), [48, 2039, 97862]);
});

test('bowling scores', () => {
  assert.equal(bowlingScore(Array(12).fill(10)), 300);
  assert.equal(bowlingScore(Array(21).fill(5)), 150);
  assert.equal(bowlingScore(Array(20).fill(0)), 0);
  assert.equal(bowlingScore([10, 3, 4]), 24);
});

test('2048 merges each tile once per move', () => {
  assert.deepEqual(slideRow([2, 2, 2, 2]), { row: [4, 4, 0, 0], gained: 8 });
  assert.deepEqual(slideRow([4, 0, 4, 8]), { row: [8, 8, 0, 0], gained: 8 });
});

test('sudoku puzzles have exactly one solution', () => {
  times(5, () => {
    const { puzzle, solution } = makeSudoku(46);
    assert.equal(solveSudoku(puzzle.slice(), 2), 1);
    puzzle.forEach((v, i) => v && assert.equal(v, solution[i]));
  });
});

test('binary puzzles have exactly one solution', () => {
  times(10, () => {
    const { puzzle, solution } = makeTakuzu(6);
    assert.ok(takuzuValid(solution, 6));
    assert.equal(solveTakuzu(puzzle.slice(), 6, 2), 1);
  });
});

test('dot connect paths cover every square without jumps', () => {
  times(30, () => {
    const { n, paths } = makeFlow(6);
    assert.equal(new Set(paths.flat()).size, 36);
    for (const path of paths) {
      assert.ok(path.length >= 3);
      for (let i = 1; i < path.length; i++) {
        const dx = Math.abs((path[i] % n) - (path[i - 1] % n));
        const dy = Math.abs(Math.floor(path[i] / n) - Math.floor(path[i - 1] / n));
        assert.equal(dx + dy, 1);
      }
    }
  });
});

test('unblock boards can be solved', () => {
  times(6, (level) => {
    const { cars, moves } = makeUnblock(4 + level);
    assert.ok(moves > 0);
    assert.equal(solveUnblock(cars), moves);
  });
});

test('colour sort deals can be solved', () => {
  times(10, () => assert.ok(solveWater(makeWater(5))));
});

test('pipe layouts connect every tile', () => {
  times(30, () => assert.equal(wetPipes(makePipes(6), 6).size, 36));
});

test('laser levels start unsolved and have a solution', () => {
  times(30, (i) => {
    const level = makeMirrors(7, 4 + (i % 5));
    assert.equal(traceLaser(level, level.mirrors).hit, false);
    assert.equal(traceLaser(level, level.solution).hit, true);
  });
});

// Breadth-first search over (player, crates) proves a level is solvable.
function pushSolvable({ size, wall, targets, boxes, player }, cap = 400000) {
  const goal = targets.slice().sort((a, b) => a - b).join();
  const key = (p, b) => `${p}:${b.join()}`;
  const start = [player, boxes.slice().sort((a, b) => a - b)];
  const seen = new Set([key(...start)]);
  const queue = [start];
  for (let head = 0; head < queue.length && seen.size < cap; head++) {
    const [p, b] = queue[head];
    if (b.join() === goal) return true;
    for (const d of [-1, 1, -size, size]) {
      const to = p + d;
      if (wall[to]) continue;
      let next = b;
      if (b.includes(to)) {
        if (wall[to + d] || b.includes(to + d)) continue;
        next = b.map((x) => (x === to ? to + d : x)).sort((x, y) => x - y);
      }
      const id = key(to, next);
      if (!seen.has(id)) {
        seen.add(id);
        queue.push([to, next]);
      }
    }
  }
  return false;
}

test('box pusher levels can be solved', () => {
  times(4, () => assert.ok(pushSolvable(makeSokoban(2))));
  times(2, () => assert.ok(pushSolvable(makeSokoban(3))));
});
