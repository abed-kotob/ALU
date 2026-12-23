import { button } from '../ui.js';

export const title = 'Tic-Tac-Toe';
export const description = 'Play X against an unbeatable computer, or switch to two players.';

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function winnerOf(b) {
  for (const [a, c, d] of LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  }
  return b.every(Boolean) ? 'draw' : null;
}

// Minimax: O (the computer) maximises the score, X (the human) minimises it.
function bestMove(b, player) {
  let best = null;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = player;
    const score = scoreOf(b, player === 'O' ? 'X' : 'O');
    b[i] = '';
    if (best === null || (player === 'O' ? score > best.score : score < best.score)) {
      best = { index: i, score };
    }
  }
  return best;
}

function scoreOf(b, player) {
  const w = winnerOf(b);
  if (w === 'O') return 10;
  if (w === 'X') return -10;
  if (w === 'draw') return 0;
  return bestMove(b, player).score;
}

export function mount(container) {
  const grid = document.createElement('div');
  grid.className = 'ttt-grid';

  const status = document.createElement('p');
  status.className = 'info';

  const modeButton = button('', toggleMode);
  const row = document.createElement('div');
  row.className = 'row';
  row.append(modeButton, button('New game', start));

  container.append(grid, status, row);

  let board = [];
  let turn = 'X';
  let over = false;
  let mode = 'ai'; // 'ai' = vs computer, 'two' = two players
  let timers = [];

  function start() {
    timers.forEach(clearTimeout);
    timers = [];
    board = Array(9).fill('');
    turn = 'X';
    over = false;
    render();
  }

  function toggleMode() {
    mode = mode === 'ai' ? 'two' : 'ai';
    start();
  }

  function play(i) {
    if (over || board[i] || (mode === 'ai' && turn === 'O')) return;
    board[i] = turn;
    afterMove();
  }

  function afterMove() {
    if (winnerOf(board)) {
      over = true;
    } else {
      turn = turn === 'X' ? 'O' : 'X';
    }
    render();

    if (!over && mode === 'ai' && turn === 'O') {
      timers.push(
        setTimeout(() => {
          board[bestMove(board, 'O').index] = 'O';
          afterMove();
        }, 350),
      );
    }
  }

  function render() {
    grid.innerHTML = '';
    board.forEach((cell, i) => {
      const el = button(cell, () => play(i));
      el.className = 'ttt-cell' + (cell ? ` ${cell.toLowerCase()}` : '');
      el.disabled = over || cell !== '';
      grid.append(el);
    });

    const w = winnerOf(board);
    if (w === 'draw') {
      status.textContent = "It's a draw!";
    } else if (w && mode === 'ai') {
      status.textContent = w === 'X' ? 'You win!' : 'The computer wins.';
    } else if (w) {
      status.textContent = `Player ${w} wins!`;
    } else if (mode === 'ai') {
      status.textContent = turn === 'X' ? 'Your turn (X)' : 'Computer is thinking…';
    } else {
      status.textContent = `Player ${turn}'s turn`;
    }

    modeButton.textContent = mode === 'ai' ? 'Mode: vs computer' : 'Mode: two players';
  }

  start();

  return () => {
    timers.forEach(clearTimeout);
  };
}
