import { rand, randInt, pick, clamp, dist, shuffle, rect, circle, line, text, emoji, bg, PAL } from '../engine/util.js';

const DIR = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

// Turns a swipe on the canvas into a direction.
function swipe(turn) {
  let start = null;
  return {
    down(x, y) {
      start = [x, y];
    },
    up(x, y) {
      if (!start) return;
      const dx = x - start[0];
      const dy = y - start[1];
      start = null;
      if (Math.hypot(dx, dy) < 15) return;
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    },
  };
}

const snake = {
  w: 400,
  h: 400,
  pad: 'dpad',
  canvas(g) {
    const N = 20;
    const S = 20;
    let body = [[10, 10], [9, 10], [8, 10]];
    let dir = [1, 0];
    const queue = [];
    let food;
    let t = 0;
    const place = () => {
      do food = [randInt(0, N - 1), randInt(0, N - 1)];
      while (body.some(([x, y]) => x === food[0] && y === food[1]));
    };
    const turn = (k) => {
      const d = DIR[k];
      const last = queue[queue.length - 1] || dir;
      if (d && d[0] !== -last[0] && d[1] !== -last[1] && queue.length < 3) queue.push(d);
    };
    place();
    g.set(0);
    return {
      key: turn,
      ...swipe(turn),
      update() {
        if (++t < Math.max(4, 8 - Math.floor(g.score / 6))) return;
        t = 0;
        if (queue.length) dir = queue.shift();
        const head = [body[0][0] + dir[0], body[0][1] + dir[1]];
        const eat = head[0] === food[0] && head[1] === food[1];
        const rest = eat ? body : body.slice(0, -1);
        const wall = head[0] < 0 || head[1] < 0 || head[0] >= N || head[1] >= N;
        if (wall || rest.some(([x, y]) => x === head[0] && y === head[1])) {
          g.shake(8);
          g.over(`You ate ${g.score} apples.`);
          return;
        }
        body = [head, ...rest];
        if (eat) {
          g.add(1);
          g.sfx('score');
          g.burst(head[0] * S + 10, head[1] * S + 10, '#f87171');
          place();
        }
      },
      draw(c) {
        for (let x = 0; x < N; x++) {
          for (let y = 0; y < N; y++) rect(c, x * S, y * S, S, S, (x + y) % 2 ? '#14213a' : '#111c33');
        }
        circle(c, food[0] * S + 10, food[1] * S + 11, 8, '#f87171');
        rect(c, food[0] * S + 9, food[1] * S, 3, 6, '#4ade80');
        body.forEach(([x, y], i) => {
          rect(c, x * S + 1, y * S + 1, S - 2, S - 2, i ? `hsl(${140 - Math.min(i, 40)} 70% 48%)` : '#bef264', 6);
        });
        const [hx, hy] = body[0];
        circle(c, hx * S + 10 + dir[0] * 4 - dir[1] * 4, hy * S + 10 + dir[1] * 4 - dir[0] * 4, 2.5, '#0f172a');
        circle(c, hx * S + 10 + dir[0] * 4 + dir[1] * 4, hy * S + 10 + dir[1] * 4 + dir[0] * 4, 2.5, '#0f172a');
      },
    };
  },
};

const breakout = {
  pad: 'lrfire',
  canvas(g) {
    let pw = 90;
    let px = 240 - pw / 2;
    let lives = 3;
    let level = 1;
    let wide = 0;
    let bricks = [];
    let balls = [];
    let drops = [];
    const serve = () => {
      balls = [{ x: px + pw / 2, y: 327, vx: 0, vy: 0, stuck: true }];
    };
    const build = () => {
      bricks = [];
      for (let r = 0; r < Math.min(8, 4 + level); r++) {
        for (let i = 0; i < 10; i++) {
          bricks.push({ x: 11 + i * 46, y: 36 + r * 18, hp: r < level - 1 ? 2 : 1, c: PAL[r % PAL.length] });
        }
      }
    };
    const launch = () => {
      for (const b of balls) {
        if (b.stuck) Object.assign(b, { stuck: false, vx: rand(-2.5, 2.5), vy: -4.5 });
      }
    };
    build();
    serve();
    g.set(0);
    return {
      key(k) {
        if (k === 'space') launch();
      },
      down: launch,
      move(x) {
        px = clamp(x - pw / 2, 0, 480 - pw);
      },
      update() {
        if (g.held('left')) px -= 7;
        if (g.held('right')) px += 7;
        px = clamp(px, 0, 480 - pw);
        if (wide && !--wide) pw = 90;
        for (const b of balls) {
          if (b.stuck) {
            b.x = px + pw / 2;
            continue;
          }
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < 6 || b.x > 474) {
            b.vx = -b.vx;
            b.x = clamp(b.x, 6, 474);
          }
          if (b.y < 6) b.vy = Math.abs(b.vy);
          if (b.vy > 0 && b.y >= 328 && b.y <= 342 && b.x >= px - 6 && b.x <= px + pw + 6) {
            b.vx = ((b.x - px - pw / 2) / (pw / 2)) * 4.5;
            b.vy = -Math.sqrt(Math.max(14, 34 - b.vx * b.vx));
            g.sfx('move');
          }
          const k = bricks.find(
            (q) => q.hp && b.x > q.x - 6 && b.x < q.x + 48 && b.y > q.y - 6 && b.y < q.y + 20,
          );
          if (k) {
            const ox = Math.min(b.x + 6 - k.x, k.x + 48 - b.x);
            const oy = Math.min(b.y + 6 - k.y, k.y + 20 - b.y);
            if (ox < oy) b.vx = -b.vx;
            else b.vy = -b.vy;
            k.hp--;
            g.add(10);
            g.sfx('pop');
            if (!k.hp) {
              g.burst(k.x + 21, k.y + 7, k.c);
              if (Math.random() < 0.15) drops.push({ x: k.x + 21, y: k.y, type: pick(['wide', 'multi']) });
            }
          }
        }
        for (const d of drops) {
          d.y += 2;
          if (d.y > 326 && d.y < 344 && d.x > px && d.x < px + pw) {
            d.got = true;
            g.sfx('score');
            if (d.type === 'wide') {
              pw = 140;
              wide = 600;
            } else if (balls.length < 8) {
              balls.push(...[-3, 3].map((vx) => ({ x: d.x, y: 320, vx, vy: -4 })));
            }
          }
        }
        drops = drops.filter((d) => !d.got && d.y < 370);
        balls = balls.filter((b) => b.y < 370);
        if (!balls.length) {
          if (--lives <= 0) {
            g.over(`You reached level ${level}.`);
            return;
          }
          g.shake(6);
          serve();
        }
        if (bricks.every((k) => !k.hp)) {
          level++;
          build();
          serve();
          g.sfx('win');
        }
        g.info(`Level ${level} · Lives ${lives}`);
      },
      draw(c) {
        bg(c, 480, 360, '#0f172a', '#1e1b4b');
        for (const k of bricks) {
          if (!k.hp) continue;
          rect(c, k.x, k.y, 42, 14, k.c, 3);
          if (k.hp > 1) rect(c, k.x + 3, k.y + 3, 36, 3, '#ffffffaa');
        }
        rect(c, px, 334, pw, 10, '#e2e8f0', 5);
        for (const b of balls) circle(c, b.x, b.y, 6, '#fff');
        for (const d of drops) {
          circle(c, d.x, d.y, 9, d.type === 'wide' ? '#38bdf8' : '#f472b6');
          text(c, d.type === 'wide' ? '↔' : '×3', d.x, d.y, 11, '#0f172a');
        }
      },
    };
  },
};

const pong = {
  pad: 'ud',
  canvas(g) {
    let py = 145;
    let cy = 145;
    let me = 0;
    let cpu = 0;
    let aim = 0;
    let b;
    const serve = (d) => {
      b = { x: 240, y: 180, vx: 4.5 * d, vy: rand(-3, 3), wait: 40 };
    };
    const bounce = (py0) => {
      b.vx = clamp(-b.vx * 1.06, -11, 11);
      b.vy = ((b.y - py0 - 35) / 35) * 5.5;
      aim = rand(-30, 30);
      g.sfx('move');
    };
    serve(pick([-1, 1]));
    g.set(0);
    return {
      move(x, y) {
        py = clamp(y - 35, 0, 290);
      },
      update() {
        if (g.held('up')) py -= 6;
        if (g.held('down')) py += 6;
        py = clamp(py, 0, 290);
        const target = b.vx > 0 ? b.y - 35 + aim : 145;
        cy = clamp(cy + clamp(target - cy, -3.8, 3.8), 0, 290);
        if (b.wait) {
          b.wait--;
          return;
        }
        b.x += b.vx;
        b.y += b.vy;
        if (b.y < 7 || b.y > 353) {
          b.vy = -b.vy;
          b.y = clamp(b.y, 7, 353);
        }
        if (b.vx < 0 && b.x <= 34 && b.x >= 20 && b.y > py - 7 && b.y < py + 77) bounce(py);
        if (b.vx > 0 && b.x >= 446 && b.x <= 460 && b.y > cy - 7 && b.y < cy + 77) bounce(cy);
        if (b.x < -10) {
          cpu++;
          g.sfx('hit');
          serve(1);
        } else if (b.x > 490) {
          g.set(++me);
          g.sfx('score');
          serve(-1);
        }
        if (me >= 7) g.win(`${me} – ${cpu}`);
        else if (cpu >= 7) g.over(`${me} – ${cpu}`);
      },
      draw(c) {
        rect(c, 0, 0, 480, 360, '#0b1020');
        for (let y = 8; y < 360; y += 24) rect(c, 238, y, 4, 12, '#334155');
        text(c, me, 180, 44, 44, '#38bdf8');
        text(c, cpu, 300, 44, 44, '#f472b6');
        rect(c, 18, py, 10, 70, '#38bdf8', 4);
        rect(c, 452, cy, 10, 70, '#f472b6', 4);
        circle(c, b.x, b.y, 7, '#fff');
      },
    };
  },
};

const invaders = {
  pad: 'lrfire',
  canvas(g) {
    let x = 240;
    let lives = 3;
    let wave = 1;
    let aliens = [];
    let shots = [];
    let bombs = [];
    let dx = 0;
    let cool = 0;
    const stars = Array.from({ length: 40 }, () => [rand(0, 480), rand(0, 360)]);
    const build = () => {
      aliens = [];
      for (let r = 0; r < 4; r++) {
        for (let i = 0; i < 9; i++) aliens.push({ x: 50 + i * 42, y: 36 + r * 32, r });
      }
      dx = 0.4 + wave * 0.2;
    };
    const fire = () => {
      if (cool > 0) return;
      shots.push({ x, y: 318 });
      cool = 16;
      g.sfx('move');
    };
    build();
    g.set(0);
    return {
      move(mx) {
        x = clamp(mx, 20, 460);
      },
      down: fire,
      key(k) {
        if (k === 'space') fire();
      },
      update() {
        cool--;
        if (g.held('left')) x -= 5;
        if (g.held('right')) x += 5;
        x = clamp(x, 20, 460);
        if (g.held('space') || g.ptr.down) fire();
        let edge = false;
        for (const a of aliens) {
          a.x += dx;
          if ((a.x < 18 && dx < 0) || (a.x > 462 && dx > 0)) edge = true;
        }
        if (edge) {
          dx = -dx * 1.05;
          for (const a of aliens) a.y += 12;
        }
        if (aliens.length && Math.random() < 0.012 + wave * 0.004) {
          const a = pick(aliens);
          bombs.push({ x: a.x, y: a.y });
        }
        for (const s of shots) s.y -= 8;
        for (const b of bombs) b.y += 3 + wave * 0.25;
        for (const s of shots) {
          const i = aliens.findIndex((a) => Math.abs(a.x - s.x) < 15 && Math.abs(a.y - s.y) < 13);
          if (i >= 0) {
            const [a] = aliens.splice(i, 1);
            s.y = -99;
            g.add(10 * (4 - a.r));
            g.burst(a.x, a.y, PAL[a.r]);
            g.sfx('pop');
          }
        }
        for (const b of bombs) {
          if (b.y > 316 && b.y < 345 && Math.abs(b.x - x) < 18) {
            b.y = 999;
            lives--;
            g.shake(8);
            g.sfx('hit');
          }
        }
        shots = shots.filter((s) => s.y > -10);
        bombs = bombs.filter((b) => b.y < 370);
        g.info(`Wave ${wave} · Lives ${lives}`);
        if (lives <= 0 || aliens.some((a) => a.y > 300)) {
          g.over(`You held out until wave ${wave}.`);
          return;
        }
        if (!aliens.length) {
          wave++;
          build();
          g.sfx('win');
        }
      },
      draw(c) {
        bg(c, 480, 360, '#020617', '#172554');
        for (const [sx, sy] of stars) rect(c, sx, sy, 2, 2, '#64748b');
        for (const a of aliens) emoji(c, ['👾', '👽', '🛸', '👾'][a.r], a.x, a.y, 24);
        rect(c, x - 18, 326, 36, 12, '#4ade80', 4);
        rect(c, x - 3, 314, 6, 14, '#4ade80');
        for (const s of shots) rect(c, s.x - 2, s.y, 4, 10, '#fde047');
        for (const b of bombs) circle(c, b.x, b.y, 4, '#f87171');
      },
    };
  },
};

const asteroids = {
  pad: 'dpadfire',
  canvas(g) {
    const ship = { x: 240, y: 180, a: -Math.PI / 2, vx: 0, vy: 0, inv: 120 };
    let rocks = [];
    let shots = [];
    let lives = 3;
    let wave = 0;
    let cool = 0;
    const rock = (x, y, r) => ({
      x,
      y,
      r,
      vx: rand(-1.4, 1.4),
      vy: rand(-1.4, 1.4),
      shape: Array.from({ length: 10 }, () => rand(0.75, 1.15)),
    });
    const nextWave = () => {
      wave++;
      for (let i = 0; i < 3 + wave; i++) rocks.push(rock(pick([0, 480]) + rand(-40, 40), rand(0, 360), 34));
      ship.inv = 120;
    };
    const fire = () => {
      if (cool > 0) return;
      shots.push({ x: ship.x, y: ship.y, vx: Math.cos(ship.a) * 7, vy: Math.sin(ship.a) * 7, life: 55 });
      cool = 12;
      g.sfx('move');
    };
    const drift = (o) => {
      o.x = (o.x + o.vx + 480) % 480;
      o.y = (o.y + o.vy + 360) % 360;
    };
    nextWave();
    g.set(0);
    return {
      down(x, y) {
        ship.a = Math.atan2(y - ship.y, x - ship.x);
        fire();
      },
      key(k) {
        if (k === 'space') fire();
      },
      update() {
        cool--;
        ship.inv--;
        if (g.held('left')) ship.a -= 0.08;
        if (g.held('right')) ship.a += 0.08;
        if (g.held('up')) {
          ship.vx += Math.cos(ship.a) * 0.12;
          ship.vy += Math.sin(ship.a) * 0.12;
        }
        if (g.held('space')) fire();
        ship.vx *= 0.99;
        ship.vy *= 0.99;
        drift(ship);
        rocks.forEach(drift);
        for (const s of shots) {
          drift(s);
          s.life--;
        }
        for (const s of shots) {
          const i = rocks.findIndex((r) => dist(r.x, r.y, s.x, s.y) < r.r);
          if (i < 0 || s.life <= 0) continue;
          const [r] = rocks.splice(i, 1);
          s.life = 0;
          g.add(r.r > 25 ? 20 : r.r > 14 ? 50 : 100);
          g.burst(r.x, r.y, '#cbd5e1');
          g.sfx('pop');
          if (r.r > 14) rocks.push(rock(r.x, r.y, r.r * 0.6), rock(r.x, r.y, r.r * 0.6));
        }
        shots = shots.filter((s) => s.life > 0);
        if (ship.inv <= 0 && rocks.some((r) => dist(r.x, r.y, ship.x, ship.y) < r.r + 7)) {
          lives--;
          g.shake(10);
          g.sfx('hit');
          g.burst(ship.x, ship.y, '#38bdf8', 24);
          Object.assign(ship, { x: 240, y: 180, vx: 0, vy: 0, inv: 150 });
          if (lives <= 0) {
            g.over(`You reached wave ${wave}.`);
            return;
          }
        }
        if (!rocks.length) nextWave();
        g.info(`Wave ${wave} · Lives ${lives}`);
      },
      draw(c) {
        rect(c, 0, 0, 480, 360, '#030712');
        c.strokeStyle = '#94a3b8';
        c.lineWidth = 2;
        for (const r of rocks) {
          c.beginPath();
          r.shape.forEach((k, i) => {
            const a = (i / r.shape.length) * Math.PI * 2;
            const px = r.x + Math.cos(a) * r.r * k;
            const py = r.y + Math.sin(a) * r.r * k;
            if (i) c.lineTo(px, py);
            else c.moveTo(px, py);
          });
          c.closePath();
          c.fillStyle = '#1e293b';
          c.fill();
          c.stroke();
        }
        if (ship.inv <= 0 || Math.floor(ship.inv / 6) % 2) {
          const p = (a, d) => [ship.x + Math.cos(ship.a + a) * d, ship.y + Math.sin(ship.a + a) * d];
          c.fillStyle = '#38bdf8';
          c.beginPath();
          c.moveTo(...p(0, 14));
          c.lineTo(...p(2.5, 11));
          c.lineTo(...p(Math.PI, 5));
          c.lineTo(...p(-2.5, 11));
          c.fill();
        }
        for (const s of shots) circle(c, s.x, s.y, 2.5, '#fde047');
      },
    };
  },
};

const flappy = {
  w: 360,
  h: 480,
  pad: 'fire',
  canvas(g) {
    let y = 220;
    let vy = 0;
    let t = 0;
    let pipes = [];
    let started = false;
    const flap = () => {
      started = true;
      vy = -5.8;
      g.sfx('jump');
    };
    g.set(0);
    return {
      down: flap,
      key(k, repeat) {
        if ((k === 'space' || k === 'up') && !repeat) flap();
      },
      update() {
        if (!started) return;
        vy = Math.min(8, vy + 0.3);
        y += vy;
        if (t++ % 95 === 0) pipes.push({ x: 370, gap: rand(100, 340), done: false });
        for (const p of pipes) {
          p.x -= 2.5;
          if (!p.done && p.x + 56 < 80) {
            p.done = true;
            g.add(1);
            g.sfx('score');
          }
          if (p.x < 92 && p.x + 56 > 68 && (y - 11 < p.gap - 68 || y + 11 > p.gap + 68)) y = 999;
        }
        pipes = pipes.filter((p) => p.x > -60);
        if (y > 440 || y < -20) {
          g.shake(9);
          g.over(`You passed ${g.score} pipes.`);
        }
      },
      draw(c) {
        bg(c, 360, 480, '#38bdf8', '#bae6fd');
        for (const [cx, cy] of [[60, 90], [240, 60], [310, 160]]) {
          circle(c, cx, cy, 22, '#ffffffcc');
          circle(c, cx + 22, cy + 6, 17, '#ffffffcc');
          circle(c, cx - 22, cy + 7, 15, '#ffffffcc');
        }
        for (const p of pipes) {
          rect(c, p.x, 0, 56, p.gap - 68, '#16a34a');
          rect(c, p.x - 4, p.gap - 90, 64, 22, '#22c55e', 4);
          rect(c, p.x, p.gap + 68, 56, 480, '#16a34a');
          rect(c, p.x - 4, p.gap + 68, 64, 22, '#22c55e', 4);
        }
        rect(c, 0, 452, 360, 28, '#a16207');
        rect(c, 0, 452, 360, 8, '#84cc16');
        c.translate(80, Math.min(y, 440));
        c.rotate(clamp(vy * 0.07, -0.5, 1));
        circle(c, 0, 0, 14, '#facc15');
        circle(c, 6, -5, 4.5, '#fff');
        circle(c, 7, -5, 2, '#0f172a');
        rect(c, 9, 0, 12, 6, '#f97316', 3);
        circle(c, -6, 3, 7, '#fde68a');
        if (!started) text(c, 'Tap or press Space to flap', 100, -60, 20, '#0f172a');
      },
    };
  },
};

const dino = {
  w: 600,
  h: 250,
  pad: 'ud',
  canvas(g) {
    let y = 0;
    let vy = 0;
    let duck = false;
    let obs = [];
    let speed = 5;
    let run = 0;
    let next = 50;
    const jump = () => {
      if (y === 0) {
        vy = 11;
        g.sfx('jump');
      }
    };
    g.set(0);
    return {
      down: jump,
      key(k) {
        if (k === 'up' || k === 'space') jump();
      },
      update() {
        duck = g.held('down');
        vy -= duck && y > 0 ? 1.6 : 0.6;
        y = Math.max(0, y + vy);
        if (y === 0) vy = 0;
        speed += 0.0025;
        run += speed;
        g.set(Math.floor(run / 20));
        if (--next <= 0) {
          if (g.score > 90 && Math.random() < 0.3) obs.push({ x: 610, w: 30, h: 18, alt: pick([8, 32, 58]) });
          else obs.push({ x: 610, w: rand(16, 34), h: rand(24, 46), alt: 0 });
          next = (randInt(50, 100) * 5) / speed + 20;
        }
        const top = y + (duck && y === 0 ? 22 : 44);
        for (const o of obs) {
          o.x -= speed;
          if (o.x < 84 && o.x + o.w > 62 && y < o.alt + o.h - 4 && top > o.alt + 4) {
            g.shake(7);
            g.over(`You ran ${g.score} metres.`);
          }
        }
        obs = obs.filter((o) => o.x > -40);
      },
      draw(c) {
        bg(c, 600, 250, '#fef3c7', '#fde68a');
        circle(c, 520, 50, 24, '#fbbf24');
        rect(c, 0, 200, 600, 50, '#d97706');
        for (let i = 0; i < 14; i++) rect(c, ((i * 47 - run) % 640 + 640) % 640 - 20, 212 + (i % 3) * 9, 14, 3, '#92400e');
        const h = duck && y === 0 ? 22 : 44;
        const top = 200 - y - h;
        rect(c, 60, top + (h > 22 ? 14 : 4), 22, h - (h > 22 ? 22 : 8), '#166534', 5);
        rect(c, 70, top, 20, h > 22 ? 18 : 14, '#166534', 4);
        circle(c, 83, top + 6, 2.5, '#fff');
        const leg = y === 0 ? Math.floor(run / 30) % 2 : 0;
        rect(c, 63, 200 - y - 9, 6, leg ? 5 : 9, '#166534');
        rect(c, 74, 200 - y - 9, 6, leg ? 9 : 5, '#166534');
        for (const o of obs) {
          const oy = 200 - o.alt - o.h;
          if (o.alt) {
            emoji(c, '🦅', o.x + 15, oy + 9, 30);
          } else {
            rect(c, o.x + o.w / 2 - 5, oy, 10, o.h, '#4d7c0f', 4);
            rect(c, o.x, oy + 10, o.w, 7, '#4d7c0f', 3);
            rect(c, o.x, oy + 2, 6, 12, '#4d7c0f', 3);
          }
        }
      },
    };
  },
};

const frogger = {
  w: 468,
  h: 396,
  pad: 'dpad',
  canvas(g) {
    const S = 36;
    let fx = 6;
    let fy = 10;
    let best = 10;
    let lives = 3;
    let level = 1;
    let lanes = {};
    const build = () => {
      lanes = {};
      for (const r of [1, 2, 3, 4]) {
        lanes[r] = {
          river: true,
          v: (r % 2 ? 1 : -1) * (0.5 + r * 0.14 + level * 0.14),
          items: [0, 1, 2].map((i) => ({ x: i * 195 + rand(0, 30), w: r === 2 ? 90 : 120 })),
        };
      }
      for (const r of [6, 7, 8, 9]) {
        lanes[r] = {
          v: (r % 2 ? -1 : 1) * (0.5 + (r - 5) * 0.25 + level * 0.2),
          items: [0, 1, 2].map((i) => ({ x: i * 195 + rand(0, 50), w: r === 7 ? 68 : 40, c: pick(PAL) })),
        };
      }
    };
    const reset = () => {
      fx = 6;
      fy = 10;
      best = 10;
    };
    const hop = (k) => {
      const d = DIR[k];
      if (!d) return;
      fx = clamp(fx + d[0], 0, 12);
      fy = clamp(fy + d[1], 0, 10);
      if (fy < best) {
        best = fy;
        g.add(10);
      }
      g.sfx('move');
    };
    build();
    g.set(0);
    return {
      key: hop,
      ...swipe(hop),
      update() {
        for (const lane of Object.values(lanes)) {
          for (const it of lane.items) {
            it.x += lane.v;
            if (lane.v > 0 && it.x > 468) it.x -= 588;
            if (lane.v < 0 && it.x + it.w < 0) it.x += 588;
          }
        }
        const px = fx * S + 18;
        const lane = lanes[fy];
        let dead = false;
        if (lane?.river) {
          if (lane.items.some((l) => px > l.x - 4 && px < l.x + l.w + 4)) fx += lane.v / S;
          else dead = true;
          if (fx < -0.4 || fx > 12.4) dead = true;
        } else if (lane) {
          dead = lane.items.some((car) => px + 11 > car.x && px - 11 < car.x + car.w);
        }
        if (dead) {
          g.burst(px, fy * S + 18, '#4ade80', 18);
          g.shake(7);
          g.sfx('hit');
          reset();
          if (--lives <= 0) g.over(`You reached level ${level}.`);
        } else if (fy === 0) {
          g.add(100);
          g.sfx('win');
          level++;
          build();
          reset();
        }
        g.info(`Level ${level} · Lives ${lives}`);
      },
      draw(c) {
        rect(c, 0, 0, 468, 396, '#334155');
        rect(c, 0, 0, 468, S, '#15803d');
        rect(c, 0, S, 468, S * 4, '#0369a1');
        rect(c, 0, S * 5, 468, S, '#65a30d');
        rect(c, 0, S * 10, 468, S, '#65a30d');
        for (let r = 7; r < 10; r++) for (let x = 8; x < 468; x += 40) rect(c, x, r * S - 1, 18, 2, '#94a3b8');
        for (let x = 18; x < 468; x += 72) emoji(c, '🌸', x, 18, 22);
        for (const [r, lane] of Object.entries(lanes)) {
          for (const it of lane.items) {
            if (lane.river) {
              rect(c, it.x, r * S + 5, it.w, 26, '#92400e', 13);
              circle(c, it.x + it.w - 10, r * S + 18, 7, '#fcd34d');
            } else {
              rect(c, it.x, r * S + 6, it.w, 24, it.c, 7);
              rect(c, it.x + 9, r * S + 10, it.w - 18, 16, '#0f172a88', 4);
              circle(c, it.x + 9, r * S + 30, 4, '#020617');
              circle(c, it.x + it.w - 9, r * S + 30, 4, '#020617');
            }
          }
        }
        emoji(c, '🐸', fx * S + 18, fy * S + 19, 28);
      },
    };
  },
};

const muncher = {
  w: 456,
  h: 360,
  pad: 'dpad',
  canvas(g) {
    const W = 19;
    const H = 15;
    const S = 24;
    const DIRS = Object.values(DIR);
    let level = 1;
    let lives = 3;
    let fright = 0;
    let map;
    let dots;
    let power;
    let me;
    let ghosts;
    let want = [-1, 0];
    let mouth = 0;
    const open = (x, y) => map[y]?.[x] === 0;
    const key = (x, y) => y * W + x;
    const actors = () => {
      me = { x: 9, y: 13, d: null, t: 0 };
      ghosts = ['#f87171', '#f472b6', '#38bdf8', '#fb923c'].map((c, i) => ({
        x: 7 + i * 2 - (i > 1 ? 0 : 0),
        y: 1,
        d: null,
        t: -i * 1.5,
        c,
      }));
      fright = 0;
    };
    // Carve a maze, then open every dead end so there is always a way round.
    const build = () => {
      map = Array.from({ length: H }, () => Array(W).fill(1));
      const stack = [[1, 1]];
      map[1][1] = 0;
      while (stack.length) {
        const [x, y] = stack[stack.length - 1];
        const next = shuffle(DIRS.slice()).find(([dx, dy]) => {
          const nx = x + dx * 2;
          const ny = y + dy * 2;
          return nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1 && map[ny][nx] === 1;
        });
        if (!next) {
          stack.pop();
          continue;
        }
        map[y + next[1]][x + next[0]] = 0;
        map[y + next[1] * 2][x + next[0] * 2] = 0;
        stack.push([x + next[0] * 2, y + next[1] * 2]);
      }
      for (let y = 1; y < H - 1; y += 2) {
        for (let x = 1; x < W - 1; x += 2) {
          while (DIRS.filter(([dx, dy]) => open(x + dx, y + dy)).length < 2) {
            const [dx, dy] = pick(
              DIRS.filter(([ax, ay]) => {
                const nx = x + ax * 2;
                const ny = y + ay * 2;
                return nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1 && !open(x + ax, y + ay);
              }),
            );
            map[y + dy][x + dx] = 0;
          }
        }
      }
      dots = new Set();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open(x, y)) dots.add(key(x, y));
      power = new Set([key(1, 3), key(W - 2, 3), key(1, H - 2), key(W - 2, H - 2)]);
      dots.delete(key(9, 13));
      actors();
    };
    const step = (a, speed, choose) => {
      if (a.t < 0) {
        a.t += speed;
        return;
      }
      if (!a.d) a.d = choose(a);
      if (!a.d) return;
      a.t += speed;
      if (a.t >= 1) {
        a.x += a.d[0];
        a.y += a.d[1];
        a.t -= 1;
        a.d = choose(a);
        if (!a.d) a.t = 0;
      }
    };
    const at = (a) => [a.x + (a.d ? a.d[0] * Math.max(0, a.t) : 0), a.y + (a.d ? a.d[1] * Math.max(0, a.t) : 0)];
    const turn = (k) => {
      if (DIR[k]) want = DIR[k];
    };
    const chooseMe = (a) => {
      if (open(a.x + want[0], a.y + want[1])) return want;
      return a.d && open(a.x + a.d[0], a.y + a.d[1]) ? a.d : null;
    };
    const chooseGhost = (a) => {
      let opts = DIRS.filter(([dx, dy]) => open(a.x + dx, a.y + dy));
      if (a.d && opts.length > 1) opts = opts.filter(([dx, dy]) => dx !== -a.d[0] || dy !== -a.d[1]);
      if (Math.random() < 0.35) return pick(opts);
      const sign = fright ? -1 : 1;
      const score = ([dx, dy]) => sign * (Math.abs(a.x + dx - me.x) + Math.abs(a.y + dy - me.y));
      return opts.sort((p, q) => score(p) - score(q))[0] || null;
    };
    build();
    g.set(0);
    return {
      key: turn,
      ...swipe(turn),
      update() {
        mouth += 0.25;
        if (fright) fright--;
        if (me.d && want[0] === -me.d[0] && want[1] === -me.d[1]) {
          me.x += me.d[0];
          me.y += me.d[1];
          me.t = 1 - me.t;
          me.d = want;
        }
        step(me, 0.11, chooseMe);
        for (const gh of ghosts) step(gh, fright ? 0.05 : Math.min(0.1, 0.066 + level * 0.008), chooseGhost);
        const [mx, my] = at(me);
        const k = key(Math.round(mx), Math.round(my));
        if (dots.delete(k)) {
          if (power.delete(k)) {
            fright = 420;
            g.add(50);
            g.sfx('score');
          } else {
            g.add(10);
          }
        }
        for (const gh of ghosts) {
          const [x, y] = at(gh);
          if (gh.t < 0 || Math.hypot(x - mx, y - my) > 0.65) continue;
          if (fright) {
            g.add(200);
            g.sfx('pop');
            Object.assign(gh, { x: 9, y: 1, d: null, t: -3 });
          } else {
            g.shake(9);
            g.sfx('hit');
            if (--lives <= 0) g.over(`You reached level ${level}.`);
            else actors();
            break;
          }
        }
        if (!dots.size) {
          level++;
          g.sfx('win');
          build();
        }
        g.info(`Level ${level} · Lives ${lives}`);
      },
      draw(c) {
        rect(c, 0, 0, W * S, H * S, '#020617');
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (map[y][x]) rect(c, x * S + 2, y * S + 2, S - 4, S - 4, '#1d4ed8', 6);
          }
        }
        for (const d of dots) {
          const x = d % W;
          const y = Math.floor(d / W);
          circle(c, x * S + 12, y * S + 12, power.has(d) ? 6 : 2.5, '#fde68a');
        }
        const [mx, my] = at(me);
        const dir = me.d || want;
        const a = Math.atan2(dir[1], dir[0]);
        const gap = 0.1 + Math.abs(Math.sin(mouth)) * 0.6;
        c.fillStyle = '#facc15';
        c.beginPath();
        c.moveTo(mx * S + 12, my * S + 12);
        c.arc(mx * S + 12, my * S + 12, 10, a + gap, a - gap + Math.PI * 2);
        c.fill();
        for (const gh of ghosts) {
          const [x, y] = at(gh);
          const px = x * S + 12;
          const py = y * S + 12;
          const color = fright ? (fright < 100 && fright % 20 < 10 ? '#fff' : '#3730a3') : gh.c;
          circle(c, px, py - 2, 9, color);
          rect(c, px - 9, py - 2, 18, 11, color);
          circle(c, px - 3.5, py - 3, 2.8, '#fff');
          circle(c, px + 3.5, py - 3, 2.8, '#fff');
          circle(c, px - 3.5, py - 3, 1.3, '#0f172a');
          circle(c, px + 3.5, py - 3, 1.3, '#0f172a');
        }
      },
    };
  },
};

const citydefender = {
  canvas(g) {
    const cities = [50, 110, 170, 310, 370, 430].map((x) => ({ x, alive: true }));
    let foes = [];
    let shots = [];
    let booms = [];
    let t = 0;
    let level = 1;
    g.set(0);
    return {
      down(x, y) {
        if (shots.length >= 4 || y > 310) return;
        const d = dist(240, 330, x, y);
        shots.push({ x: 240, y: 330, tx: x, ty: y, vx: ((x - 240) / d) * 9, vy: ((y - 330) / d) * 9 });
        g.sfx('move');
      },
      update() {
        t++;
        level = 1 + Math.floor(t / 900);
        if (t % Math.max(30, 95 - level * 12) === 1) {
          const target = pick(cities.filter((city) => city.alive));
          const sx = rand(20, 460);
          if (target) {
            const d = dist(sx, 0, target.x, 335);
            const v = 0.6 + level * 0.12;
            foes.push({ sx, x: sx, y: 0, target, vx: ((target.x - sx) / d) * v, vy: (335 / d) * v });
          }
        }
        for (const s of shots) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.y <= s.ty) {
            booms.push({ x: s.tx, y: s.ty, r: 2, grow: 1.6 });
            s.done = true;
          }
        }
        shots = shots.filter((s) => !s.done);
        for (const b of booms) {
          b.r += b.grow;
          if (b.r > 42) b.grow = -1;
        }
        booms = booms.filter((b) => b.r > 0);
        for (const f of foes) {
          f.x += f.vx;
          f.y += f.vy;
          if (booms.some((b) => dist(b.x, b.y, f.x, f.y) < b.r)) {
            f.done = true;
            g.add(25);
            g.burst(f.x, f.y, '#fde047');
            g.sfx('pop');
          } else if (f.y >= 332) {
            f.done = true;
            f.target.alive = false;
            g.shake(10);
            g.sfx('hit');
            g.burst(f.target.x, 335, '#f87171', 24);
          }
        }
        foes = foes.filter((f) => !f.done);
        g.info(`Level ${level} · Cities ${cities.filter((city) => city.alive).length}`);
        if (cities.every((city) => !city.alive)) g.over('Every city has fallen.');
      },
      draw(c) {
        bg(c, 480, 360, '#020617', '#312e81');
        rect(c, 0, 340, 480, 20, '#3f6212');
        for (const city of cities) {
          if (!city.alive) {
            rect(c, city.x - 18, 336, 36, 5, '#52525b');
            continue;
          }
          [[-18, 16], [-8, 26], [2, 20], [10, 13]].forEach(([dx, h]) => {
            rect(c, city.x + dx, 340 - h, 9, h, '#38bdf8');
            rect(c, city.x + dx + 3, 344 - h, 3, 3, '#fde047');
          });
        }
        circle(c, 240, 340, 16, '#94a3b8');
        for (const f of foes) {
          line(c, f.sx, 0, f.x, f.y, '#f8717188', 2);
          circle(c, f.x, f.y, 3, '#fecaca');
        }
        for (const s of shots) {
          line(c, 240, 330, s.x, s.y, '#38bdf866', 2);
          line(c, s.tx - 4, s.ty - 4, s.tx + 4, s.ty + 4, '#fff', 1);
          line(c, s.tx + 4, s.ty - 4, s.tx - 4, s.ty + 4, '#fff', 1);
        }
        for (const b of booms) circle(c, b.x, b.y, b.r, `hsl(${(b.r * 8) % 60} 100% 60% / 0.8)`);
      },
    };
  },
};

const lander = {
  pad: 'dpad',
  canvas(g) {
    let level = 0;
    let ship;
    let ground;
    let pad;
    const stars = Array.from({ length: 50 }, () => [rand(0, 480), rand(0, 280)]);
    const build = () => {
      level++;
      const w = Math.max(44, 96 - level * 10);
      pad = { x: randInt(2, 10) * 40, w, y: rand(280, 330) };
      ground = [];
      for (let x = 0; x <= 480; x += 40) ground.push([x, rand(250, 345)]);
      ground = ground.filter(([x]) => x < pad.x - 20 || x > pad.x + pad.w + 20);
      ground.push([pad.x, pad.y], [pad.x + pad.w, pad.y]);
      ground.sort((a, b) => a[0] - b[0]);
      ship = { x: pad.x > 240 ? 60 : 420, y: 40, vx: pad.x > 240 ? 1 : -1, vy: 0, fuel: 600, fire: 0 };
    };
    const groundAt = (x) => {
      for (let i = 1; i < ground.length; i++) {
        const [x1, y1] = ground[i - 1];
        const [x2, y2] = ground[i];
        if (x >= x1 && x <= x2) return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1 || 1);
      }
      return 340;
    };
    build();
    g.set(0);
    return {
      update() {
        ship.fire = 0;
        ship.vy += 0.018;
        if (ship.fuel > 0) {
          if (g.held('up') || g.ptr.down) {
            ship.vy -= 0.05;
            ship.fire = 1;
            ship.fuel--;
          }
          if (g.held('left')) {
            ship.vx -= 0.025;
            ship.fuel -= 0.4;
          }
          if (g.held('right')) {
            ship.vx += 0.025;
            ship.fuel -= 0.4;
          }
        }
        ship.x = clamp(ship.x + ship.vx, 8, 472);
        ship.y = Math.max(8, ship.y + ship.vy);
        const soft = ship.vy < 1.1 && Math.abs(ship.vx) < 0.6;
        g.info(`Fuel ${Math.max(0, Math.round(ship.fuel))} · ↓${ship.vy.toFixed(1)} →${ship.vx.toFixed(1)} ${soft ? '✅' : '⚠️'}`);
        const onPad = ship.x - 8 >= pad.x && ship.x + 8 <= pad.x + pad.w;
        const bottom = ship.y + 11;
        const hit = [-9, 0, 9].some((dx) => bottom >= groundAt(ship.x + dx));
        if (!hit) return;
        if (onPad && soft) {
          g.add(100 + Math.round(ship.fuel / 5));
          g.sfx('win');
          build();
        } else {
          g.burst(ship.x, ship.y, '#fb923c', 40);
          g.shake(12);
          g.over(`You landed ${level - 1} time(s) before crashing.`);
        }
      },
      draw(c) {
        rect(c, 0, 0, 480, 360, '#030712');
        for (const [x, y] of stars) rect(c, x, y, 2, 2, '#475569');
        circle(c, 400, 60, 22, '#38bdf8');
        c.fillStyle = '#64748b';
        c.beginPath();
        c.moveTo(0, 360);
        for (const [x, y] of ground) c.lineTo(x, y);
        c.lineTo(480, 360);
        c.fill();
        rect(c, pad.x, pad.y - 3, pad.w, 5, '#4ade80');
        if (ship.fire) {
          c.fillStyle = '#fb923c';
          c.beginPath();
          c.moveTo(ship.x - 5, ship.y + 7);
          c.lineTo(ship.x, ship.y + rand(16, 26));
          c.lineTo(ship.x + 5, ship.y + 7);
          c.fill();
        }
        rect(c, ship.x - 8, ship.y - 8, 16, 14, '#e2e8f0', 6);
        circle(c, ship.x, ship.y - 2, 3.5, '#0ea5e9');
        line(c, ship.x - 6, ship.y + 4, ship.x - 10, ship.y + 11, '#e2e8f0');
        line(c, ship.x + 6, ship.y + 4, ship.x + 10, ship.y + 11, '#e2e8f0');
      },
    };
  },
};

const whack = {
  canvas(g) {
    const holes = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) holes.push({ x: 120 + i * 120, y: 100 + r * 100, t: 0 });
    let time = 30 * 60;
    let next = 20;
    g.set(0);
    return {
      down(x, y) {
        const h = holes.find((o) => o.t > 0 && dist(o.x, o.y - 15, x, y) < 42);
        if (!h) return;
        if (h.bomb) {
          g.set(Math.max(0, g.score - 5));
          g.shake(9);
          g.sfx('hit');
        } else {
          g.add(1);
          g.sfx('pop');
          g.burst(h.x, h.y - 18, '#fde047');
        }
        h.t = 0;
      },
      update() {
        time--;
        if (--next <= 0) {
          const h = pick(holes.filter((o) => o.t <= 0));
          if (h) {
            h.bomb = Math.random() < 0.18;
            h.t = Math.max(35, 75 - (1800 - time) / 40);
          }
          next = randInt(14, 34);
        }
        for (const h of holes) h.t--;
        g.info(`Time ${Math.ceil(time / 60)}s`);
        if (time <= 0) g.win(`You whacked ${g.score}.`, { title: "Time's up!" });
      },
      draw(c) {
        bg(c, 480, 360, '#65a30d', '#3f6212');
        for (const h of holes) {
          c.fillStyle = '#422006';
          c.beginPath();
          c.ellipse(h.x, h.y + 10, 40, 14, 0, 0, Math.PI * 2);
          c.fill();
          if (h.t > 0) emoji(c, h.bomb ? '💣' : '🐹', h.x, h.y - 12, 46);
        }
      },
    };
  },
};

export default { snake, breakout, pong, invaders, asteroids, flappy, dino, frogger, muncher, citydefender, lander, whack };
