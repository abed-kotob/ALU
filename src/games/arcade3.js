import { rand, randInt, pick, clamp, dist, range, shuffle, rect, circle, line, text, emoji, bg, PAL } from '../engine/util.js';

const DIR = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

const lightcycles = {
  pad: 'dpad',
  canvas(g) {
    const W = 60;
    const H = 45;
    const S = 8;
    let grid;
    let me;
    let cpu;
    let wins = 0;
    let losses = 0;
    let pause = 0;
    let t = 0;
    let start = null;
    const reset = () => {
      grid = range(H).map(() => Array(W).fill(0));
      me = { x: 12, y: 22, d: [1, 0], next: [1, 0], id: 1 };
      cpu = { x: 47, y: 22, d: [-1, 0], id: 2 };
      grid[me.y][me.x] = 1;
      grid[cpu.y][cpu.x] = 2;
      pause = 50;
    };
    const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !grid[y][x];
    // How much open space a move leads to, up to a limit.
    const room = (x, y) => {
      if (!free(x, y)) return 0;
      const seen = new Set([y * W + x]);
      const todo = [[x, y]];
      while (todo.length && seen.size < 300) {
        const [cx, cy] = todo.pop();
        for (const [dx, dy] of Object.values(DIR)) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (free(nx, ny) && !seen.has(ny * W + nx)) {
            seen.add(ny * W + nx);
            todo.push([nx, ny]);
          }
        }
      }
      return seen.size;
    };
    const turn = (k) => {
      const d = DIR[k];
      if (d && d[0] !== -me.d[0] && d[1] !== -me.d[1]) me.next = d;
    };
    reset();
    g.set(0);
    return {
      key: turn,
      down(x, y) {
        start = [x, y];
      },
      up(x, y) {
        if (!start) return;
        const dx = x - start[0];
        const dy = y - start[1];
        if (Math.hypot(dx, dy) > 15) turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
        start = null;
      },
      update() {
        g.info(`You ${wins} – ${losses} CPU`);
        if (pause) {
          pause--;
          return;
        }
        if (++t % 4) return;
        me.d = me.next;
        const options = Object.values(DIR)
          .filter(([dx, dy]) => dx !== -cpu.d[0] || dy !== -cpu.d[1])
          .map((d) => ({
            d,
            v: room(cpu.x + d[0], cpu.y + d[1]) + (d === cpu.d || (d[0] === cpu.d[0] && d[1] === cpu.d[1]) ? 3 : 0) + Math.random() * 2,
          }))
          .sort((a, b) => b.v - a.v);
        cpu.d = options[0].d;
        const meNext = [me.x + me.d[0], me.y + me.d[1]];
        const cpuNext = [cpu.x + cpu.d[0], cpu.y + cpu.d[1]];
        const head = meNext[0] === cpuNext[0] && meNext[1] === cpuNext[1];
        const meDead = !free(...meNext) || head;
        const cpuDead = !free(...cpuNext) || head;
        if (meDead || cpuDead) {
          g.shake(10);
          const dead = meDead ? me : cpu;
          g.burst(dead.x * S, dead.y * S, meDead ? '#38bdf8' : '#fb923c', 30);
          if (meDead && !cpuDead) losses++;
          if (cpuDead && !meDead) {
            g.set(++wins);
            g.sfx('score');
          } else {
            g.sfx('hit');
          }
          if (wins >= 5) g.win(`${wins} – ${losses}`);
          else if (losses >= 5) g.over(`${wins} – ${losses}`);
          else reset();
          return;
        }
        [me.x, me.y] = meNext;
        [cpu.x, cpu.y] = cpuNext;
        grid[me.y][me.x] = 1;
        grid[cpu.y][cpu.x] = 2;
      },
      draw(c) {
        rect(c, 0, 0, 480, 360, '#020617');
        for (let x = 0; x < 480; x += 40) rect(c, x, 0, 1, 360, '#1e293b');
        for (let y = 0; y < 360; y += 40) rect(c, 0, y, 480, 1, '#1e293b');
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (grid[y][x]) rect(c, x * S, y * S, S, S, grid[y][x] === 1 ? '#22d3ee' : '#fb923c');
          }
        }
        circle(c, me.x * S + 4, me.y * S + 4, 6, '#ecfeff');
        circle(c, cpu.x * S + 4, cpu.y * S + 4, 6, '#fff7ed');
      },
    };
  },
};

const skyace = {
  w: 360,
  h: 480,
  pad: 'dpad',
  canvas(g) {
    let x = 180;
    let y = 420;
    let t = 0;
    let hp = 4;
    let gun = 1;
    let target = null;
    let shots = [];
    let foes = [];
    let bolts = [];
    let gifts = [];
    g.set(0);
    return {
      down(mx, my) {
        target = [mx, my - 40];
      },
      move(mx, my) {
        if (g.ptr.down) target = [mx, my - 40];
      },
      up() {
        target = null;
      },
      update() {
        t++;
        if (g.held('left')) x -= 5;
        if (g.held('right')) x += 5;
        if (g.held('up')) y -= 5;
        if (g.held('down')) y += 5;
        if (target) {
          x += clamp(target[0] - x, -7, 7);
          y += clamp(target[1] - y, -7, 7);
        }
        x = clamp(x, 18, 342);
        y = clamp(y, 40, 460);
        if (t % 10 === 0) {
          for (const vx of [[0], [-1, 1], [-1.6, 0, 1.6]][gun - 1]) shots.push({ x: x + vx * 6, y: y - 18, vx });
        }
        if (t % Math.max(18, 55 - Math.floor(t / 180)) === 0) {
          const big = Math.random() < 0.12 && t > 600;
          foes.push({ x: rand(30, 330), y: -30, vx: rand(-1, 1), vy: big ? 0.9 : rand(1.6, 3), hp: big ? 8 : 1, big });
        }
        for (const s of shots) {
          s.y -= 10;
          s.x += s.vx;
        }
        for (const f of foes) {
          f.x += f.vx;
          f.y += f.vy;
          if (f.x < 20 || f.x > 340) f.vx = -f.vx;
          if (Math.random() < (f.big ? 0.02 : 0.004) && f.y < 300) {
            const d = dist(f.x, f.y, x, y) || 1;
            bolts.push({ x: f.x, y: f.y, vx: ((x - f.x) / d) * 3.5, vy: ((y - f.y) / d) * 3.5 });
          }
          const size = f.big ? 30 : 16;
          for (const s of shots) {
            if (f.hp > 0 && dist(s.x, s.y, f.x, f.y) < size) {
              s.y = -99;
              if (--f.hp === 0) {
                g.add(f.big ? 200 : 20);
                g.burst(f.x, f.y, '#fb923c', f.big ? 40 : 14);
                g.sfx('pop');
                if (f.big || Math.random() < 0.05) gifts.push({ x: f.x, y: f.y });
              }
            }
          }
          if (f.hp > 0 && dist(f.x, f.y, x, y) < size + 8) {
            f.hp = 0;
            hp--;
            g.shake(9);
            g.sfx('hit');
          }
        }
        for (const b of bolts) {
          b.x += b.vx;
          b.y += b.vy;
          if (dist(b.x, b.y, x, y) < 11) {
            b.done = true;
            hp--;
            g.shake(8);
            g.sfx('hit');
          }
        }
        for (const p of gifts) {
          p.y += 1.6;
          if (dist(p.x, p.y, x, y) < 24) {
            p.done = true;
            gun = Math.min(3, gun + 1);
            hp = Math.min(4, hp + 1);
            g.sfx('score');
          }
        }
        shots = shots.filter((s) => s.y > -20);
        foes = foes.filter((f) => f.hp > 0 && f.y < 520);
        bolts = bolts.filter((b) => !b.done && b.y < 500 && b.y > -20 && b.x > -20 && b.x < 380);
        gifts = gifts.filter((p) => !p.done && p.y < 500);
        g.info(`Armour ${Math.max(0, hp)}`);
        if (hp <= 0) g.over('Shot down!');
      },
      draw(c) {
        bg(c, 360, 480, '#0369a1', '#7dd3fc');
        for (let i = 0; i < 7; i++) {
          const cy = ((i * 130 + t * 1.2) % 560) - 40;
          circle(c, (i * 101) % 360, cy, 26, '#ffffff55');
          circle(c, ((i * 101) % 360) + 24, cy + 8, 18, '#ffffff55');
        }
        const plane = (px, py, flip, body, wing, size) => {
          c.save();
          c.translate(px, py);
          c.scale(size, size * flip);
          rect(c, -18, -2, 36, 7, wing, 3);
          rect(c, -5, -18, 10, 34, body, 5);
          rect(c, -9, 11, 18, 4, wing, 2);
          circle(c, 0, -8, 3, '#e0f2fe');
          c.restore();
        };
        for (const f of foes) plane(f.x, f.y, -1, '#b91c1c', '#7f1d1d', f.big ? 1.8 : 0.9);
        plane(x, y, 1, '#f8fafc', '#2563eb', 1);
        for (const s of shots) rect(c, s.x - 2, s.y, 4, 9, '#fef08a', 2);
        for (const b of bolts) circle(c, b.x, b.y, 4, '#7f1d1d');
        for (const p of gifts) emoji(c, '🎁', p.x, p.y, 24);
      },
    };
  },
};

const balloons = {
  canvas(g) {
    let t = 0;
    let lives = 5;
    let list = [];
    g.set(0);
    return {
      down(x, y) {
        for (let i = list.length - 1; i >= 0; i--) {
          const b = list[i];
          if (dist(b.x, b.y, x, y) > b.r + 6) continue;
          list.splice(i, 1);
          if (b.bomb) {
            lives--;
            g.shake(12);
            g.sfx('hit');
          } else {
            g.add(b.r < 22 ? 3 : 1);
            g.burst(b.x, b.y, b.color, 16);
            g.sfx('pop');
          }
          return;
        }
      },
      update() {
        if (++t % Math.max(16, 48 - Math.floor(t / 240)) === 0) {
          list.push({ x: rand(30, 450), y: 400, r: rand(17, 30), v: rand(1.1, 2.2) + t / 3600, color: pick(PAL), bomb: Math.random() < 0.12 });
        }
        for (const b of list) {
          b.y -= b.v;
          if (b.y < -b.r && !b.bomb) {
            lives--;
            g.sfx('hit');
          }
        }
        list = list.filter((b) => b.y >= -b.r);
        g.info(`Lives ${Math.max(0, lives)}`);
        if (lives <= 0) g.over(`Score ${g.score}.`);
      },
      draw(c) {
        bg(c, 480, 360, '#a5b4fc', '#fbcfe8');
        for (const b of list) {
          line(c, b.x, b.y + b.r, b.x + Math.sin((b.y + b.x) / 20) * 5, b.y + b.r + 26, '#475569', 1);
          c.fillStyle = b.bomb ? '#1f2937' : b.color;
          c.beginPath();
          c.ellipse(b.x, b.y, b.r * 0.85, b.r, 0, 0, Math.PI * 2);
          c.fill();
          circle(c, b.x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.18, '#ffffffaa');
          if (b.bomb) emoji(c, '💣', b.x, b.y, b.r);
        }
      },
    };
  },
};

const slicer = {
  canvas(g) {
    let t = 0;
    let lives = 3;
    let fruit = [];
    let halves = [];
    let trail = [];
    let last = null;
    const KINDS = [['🍉', '#f87171'], ['🍊', '#fb923c'], ['🍋', '#facc15'], ['🍏', '#a3e635'], ['🍑', '#f9a8d4'], ['🥥', '#e7e5e4']];
    const cut = (x1, y1, x2, y2) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 3) return;
      for (const f of fruit) {
        const u = clamp(((f.x - x1) * (x2 - x1) + (f.y - y1) * (y2 - y1)) / (len * len), 0, 1);
        if (f.done || dist(f.x, f.y, x1 + (x2 - x1) * u, y1 + (y2 - y1) * u) > 24) continue;
        f.done = true;
        if (f.bomb) {
          g.burst(f.x, f.y, '#fb923c', 50);
          g.shake(16);
          g.over('You sliced a bomb!');
          return;
        }
        g.add(1);
        g.burst(f.x, f.y, f.color, 18);
        g.sfx('pop');
        halves.push({ ...f, vx: -2.5, side: -1 }, { ...f, vx: 2.5, side: 1 });
      }
    };
    g.set(0);
    return {
      down(x, y) {
        last = [x, y];
      },
      move(x, y) {
        if (!g.ptr.down) return;
        if (last) cut(last[0], last[1], x, y);
        last = [x, y];
        trail.push([x, y, 10]);
      },
      up() {
        last = null;
      },
      update() {
        if (++t % Math.max(34, 70 - Math.floor(t / 300)) === 1) {
          const count = randInt(1, t > 900 ? 3 : 2);
          for (let i = 0; i < count; i++) {
            const bomb = Math.random() < 0.14;
            const [ch, color] = bomb ? ['💣', '#000'] : pick(KINDS);
            const x = rand(60, 420);
            fruit.push({ x, y: 385, vx: (240 - x) / 160 + rand(-0.8, 0.8), vy: -rand(8, 10), ch, color, bomb });
          }
        }
        for (const f of [...fruit, ...halves]) {
          f.x += f.vx;
          f.y += f.vy;
          f.vy += 0.15;
        }
        for (const f of fruit) {
          if (!f.done && f.y > 395 && f.vy > 0) {
            f.done = true;
            if (!f.bomb) {
              lives--;
              g.sfx('hit');
            }
          }
        }
        fruit = fruit.filter((f) => !f.done);
        halves = halves.filter((f) => f.y < 400);
        for (const p of trail) p[2]--;
        trail = trail.filter((p) => p[2] > 0);
        g.info(`Lives ${Math.max(0, lives)}`);
        if (lives <= 0) g.over(`You sliced ${g.score} fruit.`);
      },
      draw(c) {
        bg(c, 480, 360, '#78350f', '#451a03');
        for (let x = 0; x < 480; x += 60) rect(c, x, 0, 2, 360, '#00000033');
        for (const f of fruit) emoji(c, f.ch, f.x, f.y, 44);
        for (const h of halves) {
          c.save();
          c.beginPath();
          c.rect(h.x + (h.side < 0 ? -30 : 0), h.y - 30, 30, 60);
          c.clip();
          emoji(c, h.ch, h.x, h.y, 44);
          c.restore();
        }
        for (let i = 1; i < trail.length; i++) {
          line(c, trail[i - 1][0], trail[i - 1][1], trail[i][0], trail[i][1], '#ffffffcc', trail[i][2] / 2);
        }
      },
    };
  },
};

const zigzag = {
  w: 360,
  h: 480,
  pad: 'fire',
  canvas(g) {
    let x = 180;
    let dir = 1;
    let dist0 = 0;
    let speed = 2.4;
    let started = false;
    let path = [{ x: 180, y: 0 }];
    let gems = [];
    const extend = () => {
      while (path[path.length - 1].y < dist0 + 600) {
        const p = path[path.length - 1];
        const right = path.length % 2 === 1;
        const len = rand(40, 130);
        let nx = clamp(p.x + (right ? len : -len), 50, 310);
        if (Math.abs(nx - p.x) < 30) nx = p.x + (right ? 40 : -40);
        const next = { x: nx, y: p.y + Math.abs(nx - p.x) };
        path.push(next);
        if (Math.random() < 0.4) gems.push({ x: (p.x + nx) / 2, y: (p.y + next.y) / 2 });
      }
    };
    const flip = () => {
      if (started) dir = -dir;
      started = true;
      g.sfx('move');
    };
    const centre = (y) => {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        if (y >= a.y && y <= b.y) return a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y || 1));
      }
      return 180;
    };
    extend();
    g.set(0);
    return {
      down: flip,
      key(k, repeat) {
        if (k === 'space' && !repeat) flip();
      },
      update() {
        if (!started) return;
        speed = Math.min(4.5, speed + 0.0008);
        x += dir * speed;
        dist0 += speed;
        extend();
        g.set(Math.floor(dist0 / 40) + (g.bonus || 0));
        for (const gem of gems) {
          if (dist(gem.x, gem.y, x, dist0) < 20) {
            gem.done = true;
            g.bonus = (g.bonus || 0) + 5;
            g.burst(x, 380, '#67e8f9', 14);
            g.sfx('score');
          }
        }
        gems = gems.filter((m) => !m.done && m.y > dist0 - 120);
        path = path.filter((p, i) => i === path.length - 1 || path[i + 1].y > dist0 - 130);
        if (Math.abs(x - centre(dist0)) > 40) {
          g.shake(9);
          g.over(`You travelled ${g.score} points.`);
        }
      },
      draw(c) {
        rect(c, 0, 0, 360, 480, '#1e1b4b');
        const sy = (y) => 380 - (y - dist0);
        c.lineJoin = 'round';
        for (const [width, color, lift] of [[56, '#312e81', 14], [56, '#818cf8', 0]]) {
          c.strokeStyle = color;
          c.lineWidth = width;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(path[0].x, sy(path[0].y) + lift + (path[0].y === 0 ? 40 : 0));
          for (const p of path) c.lineTo(p.x, sy(p.y) + lift);
          c.stroke();
        }
        for (const gem of gems) emoji(c, '💎', gem.x, sy(gem.y), 20);
        circle(c, x, 380, 10, '#fde047');
        circle(c, x - 3, 377, 3, '#fff');
      },
    };
  },
};

const traffic = {
  w: 360,
  h: 480,
  pad: 'lr',
  canvas(g) {
    const lanes = [75, 145, 215, 285];
    let lane = 1;
    let x = lanes[1];
    let run = 0;
    let speed = 4;
    let next = 30;
    let cars = [];
    let lastGap = 1;
    const shift = (d) => {
      lane = clamp(lane + d, 0, 3);
      g.sfx('move');
    };
    g.set(0);
    return {
      down(mx) {
        shift(mx < x ? -1 : 1);
      },
      key(k, repeat) {
        if (repeat) return;
        if (k === 'left') shift(-1);
        if (k === 'right') shift(1);
      },
      update() {
        speed = Math.min(12, speed + 0.002);
        run += speed;
        x += (lanes[lane] - x) * 0.25;
        g.set(Math.floor(run / 50));
        if ((next -= speed) <= 0) {
          // Keep one lane open and close to the previous gap.
          lastGap = clamp(lastGap + pick([-1, 0, 1]), 0, 3);
          for (const i of shuffle(range(4).filter((k) => k !== lastGap)).slice(0, randInt(1, 2))) {
            cars.push({ x: lanes[i], y: -90, c: pick(PAL) });
          }
          next = rand(190, 260);
        }
        for (const car of cars) {
          car.y += speed * 0.75;
          if (Math.abs(car.x - x) < 36 && Math.abs(car.y - 400) < 66) {
            g.burst(x, 380, '#fb923c', 36);
            g.shake(14);
            g.over(`You drove ${g.score} points.`);
          }
        }
        cars = cars.filter((car) => car.y < 560);
      },
      draw(c) {
        rect(c, 0, 0, 360, 480, '#166534');
        rect(c, 40, 0, 280, 480, '#374151');
        rect(c, 40, 0, 6, 480, '#f8fafc');
        rect(c, 314, 0, 6, 480, '#f8fafc');
        for (let i = 1; i < 4; i++) {
          for (let y = (run % 60) - 60; y < 480; y += 60) rect(c, 38 + i * 70, y, 4, 32, '#e5e7eb');
        }
        for (let y = (run % 160) - 160; y < 480; y += 160) {
          emoji(c, '🌳', 18, y, 30);
          emoji(c, '🌲', 342, y + 80, 30);
        }
        const car = (cx, cy, color) => {
          for (const [dx, dy] of [[-22, -26], [16, -26], [-22, 16], [16, 16]]) rect(c, cx + dx, cy + dy, 6, 16, '#030712', 2);
          rect(c, cx - 18, cy - 34, 36, 68, color, 11);
          rect(c, cx - 12, cy - 16, 24, 13, '#bae6fd', 4);
          rect(c, cx - 12, cy + 10, 24, 9, '#bae6fd', 3);
        };
        for (const o of cars) car(o.x, o.y, o.c);
        car(x, 400, '#ef4444');
        rect(c, x - 4, 368, 8, 64, '#fff');
      },
    };
  },
};

const gravity = {
  h: 320,
  pad: 'fire',
  canvas(g) {
    let y = 260;
    let vy = 0;
    let dir = 1;
    let run = 0;
    let speed = 4;
    let next = 500;
    let obs = [];
    const flip = () => {
      if (y >= 258 || y <= 62) {
        dir = -dir;
        g.sfx('jump');
      }
    };
    g.set(0);
    return {
      down: flip,
      key(k, repeat) {
        if ((k === 'space' || k === 'up' || k === 'down') && !repeat) flip();
      },
      update() {
        speed = Math.min(9, speed + 0.0018);
        run += speed;
        vy = clamp(vy + dir * 1.1, -12, 12);
        y = clamp(y + vy, 60, 260);
        if (y === 60 || y === 260) vy = 0;
        g.set(Math.floor(run / 40));
        if ((next -= speed) <= 0) {
          const top = Math.random() < 0.5;
          const tall = Math.random() < 0.3;
          obs.push({ x: 500, w: rand(24, 70), y: top ? 40 : 280 - (tall ? 110 : 40), h: tall ? 110 : 40 });
          next = rand(170, 300) + speed * 14;
        }
        for (const o of obs) {
          o.x -= speed;
          if (o.x < 110 && o.x + o.w > 82 && y + 16 > o.y && y - 16 < o.y + o.h) {
            g.burst(96, y, '#f472b6', 30);
            g.shake(12);
            g.over(`You ran ${g.score} metres.`);
          }
        }
        obs = obs.filter((o) => o.x > -90);
      },
      draw(c) {
        bg(c, 480, 320, '#2e1065', '#1e1b4b');
        for (let i = 0; i < 9; i++) rect(c, ((((i * 90 - run * 0.4) % 560) + 560) % 560) - 40, 90 + ((i * 47) % 130), 30, 30, '#ffffff0d', 6);
        rect(c, 0, 0, 480, 40, '#7c3aed');
        rect(c, 0, 280, 480, 40, '#7c3aed');
        for (let x = -(run % 40); x < 480; x += 40) {
          rect(c, x, 34, 20, 6, '#c4b5fd');
          rect(c, x, 280, 20, 6, '#c4b5fd');
        }
        for (const o of obs) rect(c, o.x, o.y, o.w, o.h, '#f43f5e', 4);
        rect(c, 82, y - 18, 28, 36, '#22d3ee', 9);
        circle(c, 102, y - 6 * dir, 4, '#0f172a');
      },
    };
  },
};

const pianotiles = {
  w: 360,
  h: 480,
  canvas(g) {
    const H = 120;
    let tiles = [];
    let speed = 3.2;
    let started = false;
    let flash = null;
    const push = () => {
      const top = tiles.length ? tiles[tiles.length - 1].y : 480;
      tiles.push({ col: randInt(0, 3), y: top - H, hit: false });
    };
    const end = (col, y) => {
      flash = { col, y };
      g.shake(8);
      g.over(`You hit ${g.score} tiles.`);
    };
    const hit = (col) => {
      const tile = tiles.find((t) => !t.hit);
      if (!tile || tile.y + H < 40) return;
      if (tile.col !== col) {
        end(col, tile.y);
        return;
      }
      tile.hit = true;
      started = true;
      speed = Math.min(11, speed + 0.07);
      g.add(1);
      g.sfx(['move', 'pop', 'jump', 'score'][col]);
    };
    while (tiles.length < 5) push();
    g.set(0);
    return {
      down(x) {
        hit(clamp(Math.floor(x / 90), 0, 3));
      },
      key(k, repeat) {
        const i = ['1', '2', '3', '4'].indexOf(k);
        if (i >= 0 && !repeat) hit(i);
      },
      update() {
        if (!started) return;
        for (const t of tiles) t.y += speed;
        const missed = tiles.find((t) => !t.hit && t.y > 480);
        if (missed) end(missed.col, 480 - H);
        tiles = tiles.filter((t) => t.y < 500);
        while (tiles.length < 6) push();
      },
      draw(c) {
        rect(c, 0, 0, 360, 480, '#f8fafc');
        for (const t of tiles) {
          rect(c, t.col * 90 + 2, t.y + 2, 86, H - 4, t.hit ? '#cbd5e1' : '#0f172a', 8);
        }
        if (flash) rect(c, flash.col * 90 + 2, flash.y + 2, 86, H - 4, '#ef4444', 8);
        for (let i = 1; i < 4; i++) rect(c, i * 90 - 0.5, 0, 1, 480, '#94a3b8');
        if (!started) text(c, 'Tap the lowest dark tile', 180, 30, 17, '#64748b');
      },
    };
  },
};

const hexescape = {
  w: 400,
  h: 400,
  pad: 'lr',
  canvas(g) {
    let a = 0;
    let spin = 0;
    let dspin = 0.012;
    let t = 0;
    let next = 30;
    let gap = 0;
    let walls = [];
    const SEG = Math.PI / 3;
    g.set(0);
    return {
      update() {
        t++;
        spin += dspin;
        if (t % 420 === 0) dspin = -dspin * 1.08;
        let turn = (g.held('right') ? 1 : 0) - (g.held('left') ? 1 : 0);
        if (g.ptr.down) turn = g.ptr.x < 200 ? -1 : 1;
        a = (a + turn * 0.085 + Math.PI * 2) % (Math.PI * 2);
        const speed = Math.min(4.6, 2.2 + t / 1500);
        if (--next <= 0) {
          gap = (gap + pick([-2, -1, 1, 2]) + 6) % 6;
          for (let i = 0; i < 6; i++) if (i !== gap) walls.push({ seg: i, r: 300 });
          next = Math.round(150 / speed);
        }
        for (const w of walls) w.r -= speed;
        g.set(Math.floor(t / 6));
        const seg = Math.floor(a / SEG) % 6;
        if (walls.some((w) => w.seg === seg && w.r < 76 && w.r + 18 > 70)) {
          g.shake(12);
          g.over(`You lasted ${(t / 60).toFixed(1)} seconds.`);
        }
        walls = walls.filter((w) => w.r > 34);
      },
      draw(c) {
        const hue = (t / 4) % 360;
        rect(c, 0, 0, 400, 400, `hsl(${hue} 50% 10%)`);
        c.translate(200, 200);
        c.rotate(spin);
        const poly = (r1, r2, i, color) => {
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(Math.cos(i * SEG) * r1, Math.sin(i * SEG) * r1);
          c.lineTo(Math.cos((i + 1) * SEG) * r1, Math.sin((i + 1) * SEG) * r1);
          c.lineTo(Math.cos((i + 1) * SEG) * r2, Math.sin((i + 1) * SEG) * r2);
          c.lineTo(Math.cos(i * SEG) * r2, Math.sin(i * SEG) * r2);
          c.fill();
        };
        for (let i = 0; i < 6; i += 2) poly(40, 300, i, `hsl(${hue} 50% 16%)`);
        for (const w of walls) poly(Math.max(38, w.r), w.r + 18, w.seg, `hsl(${hue} 90% 65%)`);
        for (let i = 0; i < 6; i++) {
          poly(0, 38, i, `hsl(${hue} 60% 22%)`);
          poly(34, 40, i, `hsl(${hue} 90% 65%)`);
        }
        c.rotate(a);
        c.fillStyle = '#fff';
        c.beginPath();
        c.moveTo(68, 0);
        c.lineTo(54, -8);
        c.lineTo(54, 8);
        c.fill();
      },
    };
  },
};

const bombmaze = {
  w: 416,
  h: 352,
  pad: 'dpadfire',
  canvas(g) {
    const W = 13;
    const H = 11;
    const S = 32;
    let level = 0;
    let lives = 3;
    let grid; // 0 empty, 1 stone, 2 crate
    let me;
    let foes;
    let bombs;
    let fire;
    const build = () => {
      level++;
      grid = range(H).map((y) =>
        range(W).map((x) => {
          if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || (x % 2 === 0 && y % 2 === 0)) return 1;
          // The corner stays clear so the first bomb can be escaped.
          return x + y > 5 && Math.random() < 0.4 ? 2 : 0;
        }),
      );
      me = { x: 1, y: 1, safe: 90, cool: 0 };
      foes = [];
      const spots = [[11, 9], [11, 1], [1, 9], [7, 5], [5, 9]].slice(0, Math.min(5, 1 + level));
      for (const [x, y] of spots) {
        grid[y][x] = 0;
        grid[y][x === 1 ? x + 1 : x - 1] = 0;
        foes.push({ x, y, t: randInt(10, 40) });
      }
      bombs = [];
      fire = [];
    };
    const open = (x, y) => grid[y][x] === 0 && !bombs.some((b) => b.x === x && b.y === y);
    const walk = (k) => {
      const d = DIR[k];
      if (d && me.cool <= 0 && open(me.x + d[0], me.y + d[1])) {
        me.x += d[0];
        me.y += d[1];
        me.cool = 9;
      }
    };
    const drop = () => {
      if (bombs.length < 2 && !bombs.some((b) => b.x === me.x && b.y === me.y)) {
        bombs.push({ x: me.x, y: me.y, t: 130 });
        g.sfx('move');
      }
    };
    const explode = (b) => {
      b.done = true;
      g.shake(7);
      g.sfx('hit');
      fire.push({ x: b.x, y: b.y, t: 26 });
      for (const [dx, dy] of Object.values(DIR)) {
        for (let i = 1; i <= 2; i++) {
          const x = b.x + dx * i;
          const y = b.y + dy * i;
          if (grid[y]?.[x] === 1 || grid[y]?.[x] === undefined) break;
          fire.push({ x, y, t: 26 });
          if (grid[y][x] === 2) {
            grid[y][x] = 0;
            g.add(10);
            g.burst(x * S + 16, y * S + 16, '#d97706');
            break;
          }
          const other = bombs.find((o) => !o.done && o.x === x && o.y === y);
          if (other) other.t = Math.min(other.t, 4);
        }
      }
    };
    const hurt = () => {
      lives--;
      g.shake(10);
      g.burst(me.x * S + 16, me.y * S + 16, '#38bdf8', 26);
      if (lives <= 0) g.over(`You reached level ${level}.`);
      else Object.assign(me, { x: 1, y: 1, safe: 120 });
    };
    build();
    g.set(0);
    return {
      key(k) {
        if (k === 'space') drop();
        else walk(k);
      },
      down(x, y) {
        const dx = x - (me.x * S + 16);
        const dy = y - (me.y * S + 16);
        if (Math.hypot(dx, dy) < 20) drop();
        else walk(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
      },
      update() {
        me.cool--;
        me.safe--;
        for (const k of Object.keys(DIR)) if (g.held(k)) walk(k);
        for (const b of bombs) if (!b.done && --b.t <= 0) explode(b);
        bombs = bombs.filter((b) => !b.done);
        for (const f of fire) f.t--;
        fire = fire.filter((f) => f.t > 0);
        for (const e of foes) {
          if (--e.t <= 0) {
            const opts = Object.values(DIR).filter(([dx, dy]) => open(e.x + dx, e.y + dy));
            if (opts.length) {
              const [dx, dy] = pick(opts);
              e.x += dx;
              e.y += dy;
            }
            e.t = Math.max(14, 36 - level * 3);
          }
        }
        foes = foes.filter((e) => {
          if (!fire.some((f) => f.x === e.x && f.y === e.y)) return true;
          g.add(100);
          g.burst(e.x * S + 16, e.y * S + 16, '#f472b6', 24);
          g.sfx('pop');
          return false;
        });
        const touched =
          fire.some((f) => f.x === me.x && f.y === me.y) || foes.some((e) => e.x === me.x && e.y === me.y);
        if (me.safe <= 0 && touched) hurt();
        g.info(`Level ${level} · Lives ${Math.max(0, lives)}`);
        if (!foes.length) {
          g.sfx('win');
          build();
        }
      },
      draw(c) {
        rect(c, 0, 0, W * S, H * S, '#4d7c0f');
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (grid[y][x] === 1) {
              rect(c, x * S, y * S, S, S, '#475569');
              rect(c, x * S + 3, y * S + 3, S - 6, S - 6, '#94a3b8', 4);
            } else if (grid[y][x] === 2) {
              rect(c, x * S + 2, y * S + 2, S - 4, S - 4, '#b45309', 5);
              line(c, x * S + 6, y * S + 6, x * S + 26, y * S + 26, '#78350f', 3);
              line(c, x * S + 26, y * S + 6, x * S + 6, y * S + 26, '#78350f', 3);
            }
          }
        }
        for (const b of bombs) emoji(c, '💣', b.x * S + 16, b.y * S + 16, 22 + Math.sin(b.t / 5) * 3);
        for (const e of foes) emoji(c, '👹', e.x * S + 16, e.y * S + 17, 25);
        if (me.safe <= 0 || Math.floor(me.safe / 6) % 2) emoji(c, '🤠', me.x * S + 16, me.y * S + 17, 25);
        for (const f of fire) {
          rect(c, f.x * S + 3, f.y * S + 3, S - 6, S - 6, '#fb923c', 9);
          rect(c, f.x * S + 9, f.y * S + 9, S - 18, S - 18, '#fde047', 6);
        }
      },
    };
  },
};

export default { lightcycles, skyace, balloons, slicer, zigzag, traffic, gravity, pianotiles, hexescape, bombmaze };
