// Pure game rules, kept free of the DOM so they can be unit tested.

export function bowlingScore(rolls) {
  let total = 0;
  let i = 0;
  const at = (k) => rolls[k] || 0;
  for (let frame = 0; frame < 10 && i < rolls.length; frame++) {
    if (at(i) === 10) {
      total += 10 + at(i + 1) + at(i + 2);
      i += 1;
    } else if (at(i) + at(i + 1) === 10) {
      total += 10 + at(i + 2);
      i += 2;
    } else {
      total += at(i) + at(i + 1);
      i += 2;
    }
  }
  return total;
}

// ---- Chess -----------------------------------------------------------
// A position is { b: 64 chars, white: boolean, castle: 'KQkq', ep: index }.
// Index 0 is a8. Upper case is white, '.' is empty. Promotions are queens.

export function chessStart() {
  return {
    b: 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'.split(''),
    white: true,
    castle: 'KQkq',
    ep: -1,
  };
}

const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAGONAL = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const STRAIGHT = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const isWhite = (p) => p !== '.' && p === p.toUpperCase();
const onBoard = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

// Is square `sq` attacked by the side `byWhite`?
function attacked(b, sq, byWhite) {
  const r = sq >> 3;
  const c = sq & 7;
  const own = (p, kind) => p === (byWhite ? kind.toUpperCase() : kind);
  const pawnRow = byWhite ? r + 1 : r - 1;
  for (const dc of [-1, 1]) {
    if (onBoard(pawnRow, c + dc) && own(b[pawnRow * 8 + c + dc], 'p')) return true;
  }
  for (const [dr, dc] of KNIGHT) {
    if (onBoard(r + dr, c + dc) && own(b[(r + dr) * 8 + c + dc], 'n')) return true;
  }
  for (const [dr, dc] of KING) {
    if (onBoard(r + dr, c + dc) && own(b[(r + dr) * 8 + c + dc], 'k')) return true;
  }
  for (const [dirs, kind] of [[DIAGONAL, 'b'], [STRAIGHT, 'r']]) {
    for (const [dr, dc] of dirs) {
      for (let y = r + dr, x = c + dc; onBoard(y, x); y += dr, x += dc) {
        const p = b[y * 8 + x];
        if (p === '.') continue;
        if (own(p, kind) || own(p, 'q')) return true;
        break;
      }
    }
  }
  return false;
}

export function inCheck(pos, white = pos.white) {
  return attacked(pos.b, pos.b.indexOf(white ? 'K' : 'k'), !white);
}

function pseudoMoves(pos) {
  const { b, white } = pos;
  const moves = [];
  for (let from = 0; from < 64; from++) {
    const p = b[from];
    if (p === '.' || isWhite(p) !== white) continue;
    const r = from >> 3;
    const c = from & 7;
    const kind = p.toLowerCase();
    const free = (y, x) => onBoard(y, x) && (b[y * 8 + x] === '.' || isWhite(b[y * 8 + x]) !== white);
    if (kind === 'p') {
      const d = white ? -1 : 1;
      const y = r + d;
      if (!onBoard(y, c)) continue;
      if (b[y * 8 + c] === '.') {
        moves.push({ from, to: y * 8 + c });
        if (r === (white ? 6 : 1) && b[(y + d) * 8 + c] === '.') moves.push({ from, to: (y + d) * 8 + c, double: true });
      }
      for (const x of [c - 1, c + 1]) {
        if (!onBoard(y, x)) continue;
        const to = y * 8 + x;
        if (b[to] !== '.' && isWhite(b[to]) !== white) moves.push({ from, to });
        else if (to === pos.ep) moves.push({ from, to, enPassant: true });
      }
    } else if (kind === 'n' || kind === 'k') {
      for (const [dr, dc] of kind === 'n' ? KNIGHT : KING) {
        if (free(r + dr, c + dc)) moves.push({ from, to: (r + dr) * 8 + c + dc });
      }
      if (kind === 'k') {
        const home = white ? 60 : 4;
        if (from !== home || attacked(b, home, !white)) continue;
        const rook = white ? 'R' : 'r';
        const [k, q] = white ? ['K', 'Q'] : ['k', 'q'];
        if (pos.castle.includes(k) && b[home + 3] === rook && b[home + 1] === '.' && b[home + 2] === '.' && !attacked(b, home + 1, !white)) {
          moves.push({ from, to: home + 2, rookFrom: home + 3, rookTo: home + 1 });
        }
        if (pos.castle.includes(q) && b[home - 4] === rook && b[home - 1] === '.' && b[home - 2] === '.' && b[home - 3] === '.' && !attacked(b, home - 1, !white)) {
          moves.push({ from, to: home - 2, rookFrom: home - 4, rookTo: home - 1 });
        }
      }
    } else {
      const dirs = kind === 'b' ? DIAGONAL : kind === 'r' ? STRAIGHT : KING;
      for (const [dr, dc] of dirs) {
        for (let y = r + dr, x = c + dc; free(y, x); y += dr, x += dc) {
          moves.push({ from, to: y * 8 + x });
          if (b[y * 8 + x] !== '.') break;
        }
      }
    }
  }
  return moves;
}

export function chessPlay(pos, m) {
  const b = pos.b.slice();
  let p = b[m.from];
  if (p === 'P' && m.to < 8) p = 'Q';
  if (p === 'p' && m.to >= 56) p = 'q';
  b[m.to] = p;
  b[m.from] = '.';
  if (m.enPassant) b[m.to + (pos.white ? 8 : -8)] = '.';
  if (m.rookFrom !== undefined) {
    b[m.rookTo] = b[m.rookFrom];
    b[m.rookFrom] = '.';
  }
  // Moving a king or rook, or capturing a rook, removes castling rights.
  let castle = pos.castle;
  const lose = { 60: 'KQ', 4: 'kq', 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  for (const sq of [m.from, m.to]) {
    for (const flag of lose[sq] || '') castle = castle.replace(flag, '');
  }
  return { b, white: !pos.white, castle, ep: m.double ? (m.from + m.to) / 2 : -1 };
}

export function chessMoves(pos) {
  return pseudoMoves(pos).filter((m) => !inCheck(chessPlay(pos, m), pos.white));
}
