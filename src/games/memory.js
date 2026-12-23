import { button } from '../ui.js';

export const title = 'Memory Match';
export const description = 'Flip two cards at a time and find all eight matching pairs.';

const SYMBOLS = ['🍎', '🍌', '🍇', '🍓', '🍒', '🥝', '🍍', '🥥'];
const FLIP_BACK_MS = 800;

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function mount(container) {
  const board = document.createElement('div');
  board.className = 'memory-board';

  const info = document.createElement('p');
  info.className = 'info';

  container.append(board, info, button('New game', start));

  let cards = [];
  let firstIndex = null;
  let locked = false;
  let moves = 0;
  let timers = [];

  function start() {
    timers.forEach(clearTimeout);
    timers = [];
    cards = shuffle([...SYMBOLS, ...SYMBOLS]).map((symbol) => ({
      symbol,
      open: false,
      matched: false,
    }));
    firstIndex = null;
    locked = false;
    moves = 0;
    render();
  }

  function flip(i) {
    const card = cards[i];
    if (locked || card.open || card.matched) return;

    card.open = true;
    if (firstIndex === null) {
      firstIndex = i;
      render();
      return;
    }

    const first = cards[firstIndex];
    firstIndex = null;
    moves += 1;

    if (first.symbol === card.symbol) {
      first.matched = true;
      card.matched = true;
      first.open = false;
      card.open = false;
      render();
    } else {
      locked = true;
      render();
      timers.push(
        setTimeout(() => {
          first.open = false;
          card.open = false;
          locked = false;
          render();
        }, FLIP_BACK_MS),
      );
    }
  }

  function render() {
    board.innerHTML = '';
    cards.forEach((card, i) => {
      const showing = card.open || card.matched;
      const el = document.createElement('button');
      el.type = 'button';
      el.className =
        'mem-card' + (card.open ? ' open' : '') + (card.matched ? ' matched' : '');
      el.textContent = showing ? card.symbol : '?';
      el.setAttribute('aria-label', showing ? card.symbol : 'Hidden card');
      el.addEventListener('click', () => flip(i));
      board.append(el);
    });

    const pairsFound = cards.filter((c) => c.matched).length / 2;
    info.textContent =
      pairsFound === SYMBOLS.length
        ? `You matched every pair in ${moves} moves!`
        : `Moves: ${moves} · Pairs found: ${pairsFound}/${SYMBOLS.length}`;
  }

  start();

  return () => {
    timers.forEach(clearTimeout);
  };
}
