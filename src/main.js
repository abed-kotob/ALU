import './style.css';
import * as snake from './games/snake.js';
import * as memory from './games/memory.js';
import * as tictactoe from './games/tictactoe.js';
import * as breakout from './games/breakout.js';

// Each game exports: title, description, and mount(container).
// mount() builds the game inside `container` and returns a cleanup function.
const games = { snake, memory, tictactoe, breakout };

const app = document.querySelector('#app');
let cleanup = null;

function renderHub() {
  const cards = Object.entries(games)
    .map(
      ([id, game]) => `
        <a class="card" href="#/${id}">
          <h2>${game.title}</h2>
          <p>${game.description}</p>
        </a>`,
    )
    .join('');

  app.innerHTML = `
    <section>
      <h1>Pick a game</h1>
      <div class="grid">${cards}</div>
    </section>`;
}

function renderGame(id) {
  const game = games[id];
  app.innerHTML = `
    <section class="game">
      <a class="back" href="#/">← All games</a>
      <h1>${game.title}</h1>
      <div class="stage"></div>
    </section>`;
  cleanup = game.mount(app.querySelector('.stage'));
}

function route() {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
  const id = location.hash.replace(/^#\/?/, '');
  if (games[id]) {
    renderGame(id);
  } else {
    renderHub();
  }
}

window.addEventListener('hashchange', route);
route();
