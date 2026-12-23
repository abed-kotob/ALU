import { button, clamp } from '../ui.js';

export const title = 'Breakout';
export const description =
  'Bounce the ball off your paddle and break every brick. Move with the mouse or arrow keys.';

const W = 480;
const H = 360;
const PADDLE_W = 90;
const PADDLE_H = 10;
const PADDLE_Y = H - 24;
const PADDLE_SPEED = 7;
const BALL_R = 6;

const ROWS = 5;
const COLS = 8;
const BRICK_W = 52;
const BRICK_H = 18;
const GAP = 6;
const BRICK_TOP = 40;
const BRICK_LEFT = (W - (COLS * BRICK_W + (COLS - 1) * GAP)) / 2;
const COLORS = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#60a5fa'];

export function mount(container) {
  const canvas = document.createElement('canvas');
  canvas.className = 'canvas';
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const info = document.createElement('p');
  info.className = 'info';

  container.append(canvas, info, button('Restart', reset));

  const keys = {};
  let paddleX;
  let ball;
  let vel;
  let bricks;
  let lives;
  let score;
  let stuck; // ball is resting on the paddle, waiting to launch
  let over; // game finished (lost or won)
  let won;
  let raf;

  function reset() {
    paddleX = (W - PADDLE_W) / 2;
    lives = 3;
    score = 0;
    over = false;
    won = false;
    bricks = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        bricks.push({
          x: BRICK_LEFT + c * (BRICK_W + GAP),
          y: BRICK_TOP + r * (BRICK_H + GAP),
          color: COLORS[r],
          alive: true,
        });
      }
    }
    serveBall();
  }

  function serveBall() {
    stuck = true;
    vel = { x: 0, y: 0 };
    ball = { x: paddleX + PADDLE_W / 2, y: PADDLE_Y - BALL_R - 1 };
  }

  function launch() {
    if (!stuck || over) return;
    stuck = false;
    const dir = Math.random() < 0.5 ? -1 : 1;
    vel = { x: dir * 2.5, y: -3.5 };
  }

  function update() {
    if (keys.ArrowLeft) paddleX -= PADDLE_SPEED;
    if (keys.ArrowRight) paddleX += PADDLE_SPEED;
    paddleX = clamp(paddleX, 0, W - PADDLE_W);

    if (stuck) {
      ball.x = paddleX + PADDLE_W / 2;
      return;
    }

    ball.x += vel.x;
    ball.y += vel.y;

    // Walls
    if (ball.x - BALL_R < 0) {
      ball.x = BALL_R;
      vel.x = Math.abs(vel.x);
    }
    if (ball.x + BALL_R > W) {
      ball.x = W - BALL_R;
      vel.x = -Math.abs(vel.x);
    }
    if (ball.y - BALL_R < 0) {
      ball.y = BALL_R;
      vel.y = Math.abs(vel.y);
    }

    // Paddle: the angle depends on where the ball hits it.
    const hitsPaddle =
      vel.y > 0 &&
      ball.y + BALL_R >= PADDLE_Y &&
      ball.y - BALL_R < PADDLE_Y + PADDLE_H &&
      ball.x >= paddleX &&
      ball.x <= paddleX + PADDLE_W;
    if (hitsPaddle) {
      ball.y = PADDLE_Y - BALL_R;
      vel.y = -Math.abs(vel.y);
      vel.x = ((ball.x - (paddleX + PADDLE_W / 2)) / (PADDLE_W / 2)) * 4;
    }

    // Bricks: bounce off the side that was penetrated the least.
    for (const b of bricks) {
      if (!b.alive) continue;
      const hit =
        ball.x + BALL_R > b.x &&
        ball.x - BALL_R < b.x + BRICK_W &&
        ball.y + BALL_R > b.y &&
        ball.y - BALL_R < b.y + BRICK_H;
      if (hit) {
        b.alive = false;
        score += 10;
        const overlapX = Math.min(ball.x + BALL_R - b.x, b.x + BRICK_W - (ball.x - BALL_R));
        const overlapY = Math.min(ball.y + BALL_R - b.y, b.y + BRICK_H - (ball.y - BALL_R));
        if (overlapX < overlapY) vel.x = -vel.x;
        else vel.y = -vel.y;
        break;
      }
    }

    if (bricks.every((b) => !b.alive)) {
      won = true;
      over = true;
      return;
    }

    // Ball fell past the paddle
    if (ball.y - BALL_R > H) {
      lives -= 1;
      if (lives <= 0) {
        over = true;
      } else {
        serveBall();
      }
    }
  }

  function draw() {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);

    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, BRICK_W, BRICK_H);
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(paddleX, PADDLE_Y, PADDLE_W, PADDLE_H);

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();

    if (won) {
      info.textContent = `You cleared the wall! Score: ${score}. Press Space or Restart to play again.`;
    } else if (over) {
      info.textContent = `Game over. Score: ${score}. Press Space or Restart to play again.`;
    } else if (stuck) {
      info.textContent = `Lives: ${lives} · Click or press Space to launch.`;
    } else {
      info.textContent = `Lives: ${lives} · Score: ${score}`;
    }
  }

  function frame() {
    if (!over) update();
    draw();
    raf = requestAnimationFrame(frame);
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (W / rect.width);
    paddleX = clamp(x - PADDLE_W / 2, 0, W - PADDLE_W);
  }

  function onKeyDown(e) {
    keys[e.key] = true;
    if (e.key.startsWith('Arrow')) e.preventDefault();
    if (e.key === ' ') {
      e.preventDefault();
      if (over) reset();
      else launch();
    }
  }

  function onKeyUp(e) {
    keys[e.key] = false;
  }

  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', launch);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  reset();
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}
