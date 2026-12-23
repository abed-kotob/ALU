import { button } from '../ui.js';

export const title = 'Snake';
export const description = 'Eat the food, grow longer, and avoid the walls and yourself.';

const GRID = 20; // cells per side
const CELL = 20; // pixels per cell
const TICK_MS = 110; // time between moves

const KEY_DIRS = {
  arrowup: { x: 0, y: -1 },
  w: { x: 0, y: -1 },
  arrowdown: { x: 0, y: 1 },
  s: { x: 0, y: 1 },
  arrowleft: { x: -1, y: 0 },
  a: { x: -1, y: 0 },
  arrowright: { x: 1, y: 0 },
  d: { x: 1, y: 0 },
};

export function mount(container) {
  const canvas = document.createElement('canvas');
  canvas.className = 'canvas';
  canvas.width = GRID * CELL;
  canvas.height = GRID * CELL;
  const ctx = canvas.getContext('2d');

  const info = document.createElement('p');
  info.className = 'info';

  container.append(canvas, info, button('Restart', start));

  let snake;
  let dir;
  let nextDir;
  let food;
  let score;
  let over;
  let timer;

  function start() {
    clearInterval(timer);
    const mid = Math.floor(GRID / 2);
    snake = [
      { x: mid, y: mid },
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
    ];
    dir = { x: 1, y: 0 };
    nextDir = dir;
    score = 0;
    over = false;
    food = randomFood();
    draw();
    timer = setInterval(step, TICK_MS);
  }

  function randomFood() {
    let f;
    do {
      f = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    } while (snake.some((s) => s.x === f.x && s.y === f.y));
    return f;
  }

  function step() {
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const hitWall = head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID;
    const hitSelf = snake.some((s) => s.x === head.x && s.y === head.y);

    if (hitWall || hitSelf) {
      over = true;
      clearInterval(timer);
    } else {
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 1;
        food = randomFood();
      } else {
        snake.pop();
      }
    }
    draw();
  }

  function onKey(e) {
    const key = e.key.toLowerCase();
    if (key === ' ' && over) {
      e.preventDefault();
      start();
      return;
    }
    const d = KEY_DIRS[key];
    if (!d) return;
    e.preventDefault();
    // Ignore a move that would reverse the snake into its own body.
    if (d.x === -dir.x && d.y === -dir.y) return;
    nextDir = d;
  }

  function draw() {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#f87171';
    ctx.fillRect(food.x * CELL + 3, food.y * CELL + 3, CELL - 6, CELL - 6);

    snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? '#86efac' : '#22c55e';
      ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
    });

    info.textContent = over
      ? `Game over! Score: ${score}. Press Space or Restart to play again.`
      : `Score: ${score}`;
  }

  window.addEventListener('keydown', onKey);
  start();

  return () => {
    clearInterval(timer);
    window.removeEventListener('keydown', onKey);
  };
}
