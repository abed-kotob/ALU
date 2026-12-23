import { rand, randInt, pick, clamp, dist, range, shuffle, rect, circle, line, text, emoji, bg, PAL } from '../engine/util.js';

const catcher = {
  pad: 'lr',
  canvas(g) {
    let x = 240;
    let lives = 3;
    let t = 0;
    let items = [];
    g.set(0);
    return {
      move(mx) {
        x = clamp(mx, 34, 446);
      },
      update() {
        if (g.held('left')) x -= 7;
        if (g.held('right')) x += 7;
        x = clamp(x, 34, 446);
        if (++t % Math.max(22, 55 - Math.floor(g.score / 3)) === 1) {
          const bomb = Math.random() < 0.2;
          items.push({ x: rand(24, 456), y: -20, bomb, ch: bomb ? '💣' : pick(['🍎', '🍌', '🍇', '🍓', '🍊', '🍍']) });
        }
        for (const it of items) {
          it.y += 2.6 + g.score * 0.04;
          if (it.y > 298 && it.y < 325 && Math.abs(it.x - x) < 40) {
            it.done = true;
            if (it.bomb) {
              lives--;
              g.shake(10);
              g.sfx('hit');
            } else {
              g.add(1);
              g.burst(it.x, 305, '#fde047');
              g.sfx('score');
            }
          } else if (it.y > 365) {
            it.done = true;
            if (!it.bomb) lives--;
          }
        }
        items = items.filter((i) => !i.done);
        g.info(`Lives ${Math.max(0, lives)}`);
        if (lives <= 0) g.over(`You caught ${g.score} fruit.`);
      },
      draw(c) {
        bg(c, 480, 360, '#7dd3fc', '#e0f2fe');
        rect(c, 0, 340, 480, 20, '#65a30d');
        for (const it of items) emoji(c, it.ch, it.x, it.y, 32);
        rect(c, x - 34, 310, 68, 30, '#b45309', 8);
        for (let i = -24; i <= 24; i += 12) line(c, x + i, 314, x + i, 336, '#78350f', 2);
        rect(c, x - 38, 306, 76, 9, '#d97706', 4);
      },
    };
  },
};

const meteors = {
  pad: 'dpad',
  canvas(g) {
    let x = 240;
    let y = 300;
    let t = 0;
    let bonus = 0;
    let target = null;
    let rocks = [];
    let stars = [];
    g.set(0);
    return {
      down(mx, my) {
        target = [mx, my - 20];
      },
      move(mx, my) {
        if (g.ptr.down) target = [mx, my - 20];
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
          x += clamp(target[0] - x, -6, 6);
          y += clamp(target[1] - y, -6, 6);
        }
        x = clamp(x, 12, 468);
        y = clamp(y, 12, 348);
        if (Math.random() < 0.035 + t / 40000) {
          rocks.push({ x: rand(0, 480), y: -30, r: rand(9, 24), vx: rand(-1, 1), vy: rand(2, 4) + t / 2400 });
        }
        if (t % 200 === 0) stars.push({ x: rand(30, 450), y: -20 });
        for (const r of rocks) {
          r.x += r.vx;
          r.y += r.vy;
        }
        for (const s of stars) {
          s.y += 2;
          if (dist(s.x, s.y, x, y) < 24) {
            s.done = true;
            bonus += 25;
            g.burst(s.x, s.y, '#fde047', 16);
            g.sfx('score');
          }
        }
        rocks = rocks.filter((r) => r.y < 400);
        stars = stars.filter((s) => !s.done && s.y < 380);
        g.set(Math.floor(t / 30) + bonus);
        if (rocks.some((r) => dist(r.x, r.y, x, y) < r.r + 8)) {
          g.burst(x, y, '#38bdf8', 30);
          g.shake(12);
          g.over(`You survived ${Math.floor(t / 60)} seconds.`);
        }
      },
      draw(c) {
        bg(c, 480, 360, '#0c0a09', '#431407');
        for (let i = 0; i < 40; i++) rect(c, (i * 97) % 480, (i * 53 + t * (1 + (i % 3))) % 360, 2, 2, '#a8a29e');
        for (const r of rocks) {
          circle(c, r.x, r.y, r.r, '#a16207');
          circle(c, r.x - r.r * 0.3, r.y - r.r * 0.2, r.r * 0.25, '#713f12');
          circle(c, r.x + r.r * 0.3, r.y + r.r * 0.35, r.r * 0.18, '#713f12');
        }
        for (const s of stars) emoji(c, '⭐', s.x, s.y, 24);
        circle(c, x, y, 11, '#38bdf8');
        circle(c, x, y - 3, 5, '#e0f2fe');
        rect(c, x - 15, y + 3, 30, 5, '#0ea5e9', 3);
      },
    };
  },
};

const skyhopper = {
  w: 360,
  h: 480,
  pad: 'lr',
  canvas(g) {
    let x = 180;
    let y = 400;
    let vy = -11;
    let climbed = 0;
    let follow = null;
    let plats = [{ x: 150, y: 440, w: 70, vx: 0 }];
    const addAbove = () => {
      while (plats[plats.length - 1].y > 0) {
        const top = plats[plats.length - 1];
        const hard = Math.min(1, climbed / 6000);
        plats.push({
          x: rand(0, 300),
          y: top.y - rand(45, 70 + hard * 35),
          w: 68 - hard * 22,
          vx: Math.random() < hard * 0.5 ? pick([-1.4, 1.4]) : 0,
          spring: Math.random() < 0.07,
        });
      }
    };
    addAbove();
    g.set(0);
    return {
      move(mx) {
        follow = mx;
      },
      key() {
        follow = null;
      },
      update() {
        if (g.held('left')) x -= 5.5;
        else if (g.held('right')) x += 5.5;
        else if (follow !== null) x += clamp(follow - x, -6, 6);
        x = (x + 360) % 360;
        vy += 0.35;
        y += vy;
        for (const p of plats) {
          p.x += p.vx;
          if (p.x < 0 || p.x > 360 - p.w) p.vx = -p.vx;
          if (vy > 0 && y + 14 >= p.y && y + 14 - vy <= p.y + 4 && x > p.x - 10 && x < p.x + p.w + 10) {
            vy = p.spring ? -16 : -10.5;
            g.sfx(p.spring ? 'score' : 'jump');
          }
        }
        if (y < 220) {
          const d = 220 - y;
          y = 220;
          climbed += d;
          for (const p of plats) p.y += d;
          g.set(Math.floor(climbed / 10));
        }
        plats = plats.filter((p) => p.y < 500);
        addAbove();
        if (y > 500) g.over(`You climbed ${g.score} metres.`);
      },
      draw(c) {
        bg(c, 360, 480, '#4c1d95', '#f9a8d4');
        for (let i = 0; i < 25; i++) rect(c, (i * 71) % 360, (i * 139 + climbed * 0.3) % 480, 2, 2, '#fff');
        for (const p of plats) {
          rect(c, p.x, p.y, p.w, 10, p.vx ? '#38bdf8' : '#4ade80', 5);
          if (p.spring) rect(c, p.x + p.w / 2 - 8, p.y - 6, 16, 6, '#facc15', 2);
        }
        circle(c, x, y, 14, '#fb923c');
        circle(c, x - 5, y - 4, 4, '#fff');
        circle(c, x + 5, y - 4, 4, '#fff');
        circle(c, x - 5, y - 4, 2, '#0f172a');
        circle(c, x + 5, y - 4, 2, '#0f172a');
      },
    };
  },
};

const tanks = {
  pad: 'dpadfire',
  canvas(g) {
    const walls = [
      [100, 70, 24, 90],
      [356, 200, 24, 90],
      [200, 168, 80, 24],
      [100, 250, 90, 24],
      [290, 70, 90, 24],
    ];
    const me = { x: 240, y: 320, a: -Math.PI / 2, cool: 0 };
    let foes = [];
    let shells = [];
    let hp = 4;
    let wave = 0;
    const blocked = (x, y, r) =>
      x < r || y < r || x > 480 - r || y > 360 - r ||
      walls.some(([wx, wy, ww, wh]) => x > wx - r && x < wx + ww + r && y > wy - r && y < wy + wh + r);
    const move = (o, dx, dy) => {
      if (!blocked(o.x + dx, o.y, 12)) o.x += dx;
      if (!blocked(o.x, o.y + dy, 12)) o.y += dy;
    };
    const shoot = (o, mine) => {
      shells.push({ x: o.x, y: o.y, vx: Math.cos(o.a) * (mine ? 7 : 3.5), vy: Math.sin(o.a) * (mine ? 7 : 3.5), mine });
    };
    const spawn = () => {
      wave++;
      for (let i = 0; i < Math.min(5, 1 + wave); i++) {
        foes.push({ x: 40 + i * 100, y: 30, a: Math.PI / 2, cool: 80 + i * 20, d: 0, t: 0 });
      }
    };
    const fire = () => {
      if (me.cool > 0) return;
      shoot(me, true);
      me.cool = 22;
      g.sfx('move');
    };
    spawn();
    g.set(0);
    return {
      down(x, y) {
        me.a = Math.atan2(y - me.y, x - me.x);
        fire();
      },
      key(k) {
        if (k === 'space') fire();
      },
      update() {
        me.cool--;
        const dx = (g.held('right') ? 1 : 0) - (g.held('left') ? 1 : 0);
        const dy = (g.held('down') ? 1 : 0) - (g.held('up') ? 1 : 0);
        if (dx || dy) {
          me.a = Math.atan2(dy, dx);
          move(me, dx * 2.4, dy * 2.4);
        }
        if (g.held('space')) fire();
        for (const f of foes) {
          if (--f.t <= 0) {
            f.d = Math.random() < 0.55 ? Math.atan2(me.y - f.y, me.x - f.x) : rand(0, Math.PI * 2);
            f.t = randInt(30, 90);
          }
          const before = f.x + f.y;
          move(f, Math.cos(f.d) * 0.9, Math.sin(f.d) * 0.9);
          if (before === f.x + f.y) f.t = 0;
          f.a = Math.atan2(me.y - f.y, me.x - f.x);
          if (--f.cool <= 0) {
            shoot(f, false);
            f.cool = randInt(90, 160);
          }
        }
        for (const s of shells) {
          s.x += s.vx;
          s.y += s.vy;
          if (blocked(s.x, s.y, 3)) s.done = true;
          else if (s.mine) {
            const i = foes.findIndex((f) => dist(f.x, f.y, s.x, s.y) < 16);
            if (i >= 0) {
              g.burst(foes[i].x, foes[i].y, '#fb923c', 24);
              foes.splice(i, 1);
              s.done = true;
              g.add(100);
              g.sfx('pop');
            }
          } else if (dist(me.x, me.y, s.x, s.y) < 14) {
            s.done = true;
            hp--;
            g.shake(8);
            g.sfx('hit');
          }
        }
        shells = shells.filter((s) => !s.done);
        g.info(`Wave ${wave} · Armour ${Math.max(0, hp)}`);
        if (hp <= 0) g.over(`You reached wave ${wave}.`);
        else if (!foes.length) {
          hp = Math.min(4, hp + 1);
          spawn();
          g.sfx('win');
        }
      },
      draw(c) {
        rect(c, 0, 0, 480, 360, '#a8a29e');
        for (let x = 0; x < 480; x += 40) for (let y = 0; y < 360; y += 40) rect(c, x, y, 39, 39, '#d6d3d1');
        for (const [x, y, w, h] of walls) rect(c, x, y, w, h, '#78350f', 4);
        const tank = (o, body, dark) => {
          rect(c, o.x - 13, o.y - 13, 26, 26, body, 6);
          circle(c, o.x, o.y, 7, dark);
          line(c, o.x, o.y, o.x + Math.cos(o.a) * 20, o.y + Math.sin(o.a) * 20, dark, 5);
        };
        for (const f of foes) tank(f, '#dc2626', '#7f1d1d');
        tank(me, '#16a34a', '#14532d');
        for (const s of shells) circle(c, s.x, s.y, 4, s.mine ? '#14532d' : '#7f1d1d');
      },
    };
  },
};

const airhockey = {
  w: 320,
  h: 480,
  canvas(g) {
    const me = { x: 160, y: 420, tx: 160, ty: 420, vx: 0, vy: 0 };
    const cpu = { x: 160, y: 60, vx: 0, vy: 0 };
    let puck = { x: 160, y: 250, vx: 0, vy: 0 };
    let a = 0;
    let b = 0;
    let stuck = 0;
    const hit = (m) => {
      const d = dist(m.x, m.y, puck.x, puck.y);
      if (d >= 38 || !d) return;
      const nx = (puck.x - m.x) / d;
      const ny = (puck.y - m.y) / d;
      puck.x = m.x + nx * 38;
      puck.y = m.y + ny * 38;
      const rel = (puck.vx - m.vx) * nx + (puck.vy - m.vy) * ny;
      if (rel < 0) {
        puck.vx -= 1.9 * rel * nx;
        puck.vy -= 1.9 * rel * ny;
        g.sfx('pop');
      }
    };
    const serve = (y) => {
      puck = { x: 160, y, vx: 0, vy: 0 };
    };
    g.set(0);
    return {
      move(x, y) {
        me.tx = clamp(x, 22, 298);
        me.ty = clamp(y, 262, 458);
      },
      update() {
        const ox = me.x;
        const oy = me.y;
        me.x += clamp(me.tx - me.x, -14, 14);
        me.y += clamp(me.ty - me.y, -14, 14);
        me.vx = me.x - ox;
        me.vy = me.y - oy;
        const attack = puck.y < 240 && Math.abs(puck.vy) < 6;
        const tx = attack ? puck.x + (puck.x - 160) * 0.1 : clamp(puck.x, 100, 220);
        const ty = attack ? puck.y - (cpu.y > puck.y - 20 ? 60 : -10) : 55;
        const px = cpu.x;
        const py = cpu.y;
        cpu.x = clamp(cpu.x + clamp(tx - cpu.x, -3.6, 3.6), 22, 298);
        cpu.y = clamp(cpu.y + clamp(ty - cpu.y, -3.6, 3.6), 22, 218);
        cpu.vx = cpu.x - px;
        cpu.vy = cpu.y - py;
        puck.x += puck.vx;
        puck.y += puck.vy;
        puck.vx *= 0.992;
        puck.vy *= 0.992;
        hit(me);
        hit(cpu);
        const speed = Math.hypot(puck.vx, puck.vy);
        if (speed > 11) {
          puck.vx *= 11 / speed;
          puck.vy *= 11 / speed;
        }
        if (puck.x < 16 || puck.x > 304) {
          puck.vx = -puck.vx;
          puck.x = clamp(puck.x, 16, 304);
        }
        const inGoal = puck.x > 100 && puck.x < 220;
        if (!inGoal && (puck.y < 16 || puck.y > 464)) {
          puck.vy = -puck.vy;
          puck.y = clamp(puck.y, 16, 464);
        }
        if (puck.y < -14) {
          g.set(++a);
          g.sfx('score');
          serve(180);
        } else if (puck.y > 494) {
          b++;
          g.sfx('hit');
          serve(300);
        }
        stuck = speed < 0.3 && (puck.x < 30 || puck.x > 290 || puck.y < 30) ? stuck + 1 : 0;
        if (stuck > 120) serve(240);
        if (a >= 7) g.win(`${a} – ${b}`);
        else if (b >= 7) g.over(`${a} – ${b}`);
      },
      draw(c) {
        rect(c, 0, 0, 320, 480, '#f0f9ff');
        rect(c, 0, 238, 320, 4, '#f87171');
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(160, 240, 55, 0, Math.PI * 2);
        c.stroke();
        rect(c, 100, 0, 120, 8, '#0f172a');
        rect(c, 100, 472, 120, 8, '#0f172a');
        text(c, b, 24, 214, 30, '#dc2626');
        text(c, a, 24, 268, 30, '#2563eb');
        for (const [m, color] of [[me, '#2563eb'], [cpu, '#dc2626']]) {
          circle(c, m.x, m.y, 24, color);
          circle(c, m.x, m.y, 11, '#ffffffaa');
        }
        circle(c, puck.x, puck.y, 14, '#0f172a');
      },
    };
  },
};

const caveflyer = {
  h: 320,
  pad: 'fire',
  canvas(g) {
    let y = 160;
    let vy = 0;
    let t = 0;
    let mid = 160;
    let drift = 0;
    let started = false;
    const cols = [];
    const nextCol = () => {
      if (Math.random() < 0.06) drift = rand(-2.6, 2.6);
      mid = clamp(mid + drift, 90, 230);
      const gap = Math.max(120, 230 - t / 25);
      // t is 0 while the opening stretch is built, which must stay clear.
      const rock = t > 0 && t % 70 === 0 ? mid + rand(-gap / 3, gap / 3) : null;
      cols.push({ top: mid - gap / 2, bottom: mid + gap / 2, rock });
    };
    for (let i = 0; i < 82; i++) nextCol();
    g.set(0);
    return {
      update() {
        const climbing = g.held('space') || g.held('up') || g.ptr.down;
        started ||= climbing;
        if (!started) return;
        t++;
        vy = clamp(vy + (climbing ? -0.28 : 0.22), -4.5, 4.5);
        y += vy;
        cols.shift();
        nextCol();
        g.set(Math.floor(t / 6));
        for (let i = 17; i <= 22; i++) {
          const col = cols[i];
          if (y - 8 < col.top || y + 8 > col.bottom || (col.rock !== null && Math.abs(y - col.rock) < 24)) {
            g.burst(120, y, '#fb923c', 30);
            g.shake(10);
            g.over(`You flew ${g.score} metres.`);
            break;
          }
        }
      },
      draw(c) {
        bg(c, 480, 320, '#1c1917', '#292524');
        cols.forEach((col, i) => {
          rect(c, i * 6, 0, 7, col.top, '#57534e');
          rect(c, i * 6, col.bottom, 7, 320 - col.bottom, '#57534e');
          rect(c, i * 6, col.top - 5, 7, 5, '#a3e635');
          rect(c, i * 6, col.bottom, 7, 5, '#a3e635');
          if (col.rock !== null) rect(c, i * 6 - 4, col.rock - 18, 14, 36, '#d6d3d1', 6);
        });
        rect(c, 108, y - 6, 26, 14, '#facc15', 7);
        circle(c, 128, y - 1, 4, '#38bdf8');
        rect(c, 92, y - 2, 18, 4, '#facc15');
        rect(c, 90, y - 8, 4, 14, '#e2e8f0');
        const blade = t % 6 < 3 ? 20 : 8;
        line(c, 121 - blade, y - 11, 121 + blade, y - 11, '#e2e8f0', 2);
        if (!started) text(c, 'Hold Space or press to climb', 240, 60, 20);
      },
    };
  },
};

const stacker = {
  w: 360,
  h: 480,
  pad: 'fire',
  canvas(g) {
    const H = 24;
    const blocks = [{ x: 90, w: 180 }];
    let cur = { x: 0, w: 180, v: 3 };
    let cam = 0;
    const hue = (i) => (200 + i * 11) % 360;
    const drop = () => {
      const top = blocks[blocks.length - 1];
      const left = Math.max(cur.x, top.x);
      let width = Math.min(cur.x + cur.w, top.x + top.w) - left;
      if (width <= 0) {
        g.shake(9);
        g.over(`Your tower reached ${g.score} floors.`);
        return;
      }
      const perfect = Math.abs(cur.x - top.x) < 5;
      if (perfect) width = top.w;
      blocks.push({ x: perfect ? top.x : left, w: width });
      g.add(1);
      g.sfx(perfect ? 'score' : 'pop');
      if (perfect) g.burst(180, 440 - (blocks.length - 1) * H + cam, '#fff', 20);
      const v = Math.min(8, 3 + blocks.length * 0.12);
      cur = { x: blocks.length % 2 ? 0 : 360 - width, w: width, v: blocks.length % 2 ? v : -v };
    };
    g.set(0);
    return {
      down: drop,
      key(k, repeat) {
        if (k === 'space' && !repeat) drop();
      },
      update() {
        cur.x += cur.v;
        if (cur.x < 0 || cur.x + cur.w > 360) {
          cur.v = -cur.v;
          cur.x = clamp(cur.x, 0, 360 - cur.w);
        }
        cam += (Math.max(0, blocks.length * H - 250) - cam) * 0.1;
      },
      draw(c) {
        bg(c, 360, 480, '#1e1b4b', '#be185d');
        blocks.forEach((b, i) => {
          rect(c, b.x, 440 - i * H + cam, b.w, H - 2, `hsl(${hue(i)} 80% 62%)`, 3);
        });
        rect(c, cur.x, 440 - blocks.length * H + cam, cur.w, H - 2, `hsl(${hue(blocks.length)} 80% 62%)`, 3);
      },
    };
  },
};

const knife = {
  w: 360,
  h: 480,
  pad: 'fire',
  canvas(g) {
    let stage = 1;
    let angle = 0;
    let spin = 0.028;
    let stuck = [];
    let left = 6;
    let flying = null;
    let t = 0;
    const setup = () => {
      left = 5 + Math.min(5, stage);
      stuck = range(Math.min(3, stage - 1)).map((i) => i * 2.1);
    };
    const throwKnife = () => {
      if (flying === null) {
        flying = 400;
        g.sfx('move');
      }
    };
    setup();
    g.set(0);
    return {
      down: throwKnife,
      key(k, repeat) {
        if (k === 'space' && !repeat) throwKnife();
      },
      update() {
        t++;
        if (stage > 2 && t % 160 === 0) spin = rand(0.02, 0.05) * pick([-1, 1]);
        angle += spin;
        if (flying === null) return;
        flying -= 18;
        if (flying > 260) return;
        // The knife enters the log at the bottom (angle PI/2).
        const rel = (((Math.PI / 2 - angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const clash = stuck.some((s) => {
          const d = Math.abs(s - rel) % (Math.PI * 2);
          return Math.min(d, Math.PI * 2 - d) < 0.17;
        });
        flying = null;
        if (clash) {
          g.shake(10);
          g.over(`You reached stage ${stage}.`);
          return;
        }
        stuck.push(rel);
        g.add(1);
        g.sfx('pop');
        g.burst(180, 262, '#d97706');
        if (--left === 0) {
          stage++;
          setup();
          g.sfx('win');
        }
      },
      draw(c) {
        bg(c, 360, 480, '#134e4a', '#042f2e');
        const blade = () => {
          rect(c, -3, 0, 6, 34, '#e2e8f0', 2);
          rect(c, -5, 34, 10, 24, '#b91c1c', 3);
        };
        for (const s of stuck) {
          c.save();
          c.translate(180, 180);
          c.rotate(s + angle - Math.PI / 2);
          c.translate(0, 68);
          blade();
          c.restore();
        }
        circle(c, 180, 180, 82, '#92400e');
        circle(c, 180, 180, 70, '#d97706');
        circle(c, 180, 180, 46, '#b45309');
        circle(c, 180, 180, 22, '#d97706');
        circle(c, 180 + Math.cos(angle) * 30, 180 + Math.sin(angle) * 30, 6, '#78350f');
        c.save();
        c.translate(180, flying ?? 400);
        blade();
        c.restore();
        for (let i = 0; i < left; i++) rect(c, 20, 450 - i * 22, 5, 16, '#e2e8f0', 2);
        text(c, `Stage ${stage}`, 180, 36, 22);
      },
    };
  },
};

const bubbles = {
  w: 336,
  h: 480,
  canvas(g) {
    const R = 16;
    const COLS = 10;
    const colors = PAL.slice(0, 5);
    let rows = [];
    let shift = 0; // 0 or 1: which rows are indented
    let shot = null;
    let shots = 0;
    let next = pick(colors);
    let current = pick(colors);
    let aim = -Math.PI / 2;
    const newRow = () => range(COLS).map(() => pick(colors));
    const odd = (r) => (r + shift) % 2;
    const pos = (r, c) => [R + c * R * 2 + odd(r) * R, R + r * 28];
    const neighbours = (r, c) => {
      const o = odd(r);
      return [
        [r, c - 1], [r, c + 1],
        [r - 1, c - 1 + o], [r - 1, c + o],
        [r + 1, c - 1 + o], [r + 1, c + o],
      ].filter(([y, x]) => y >= 0 && y < rows.length && x >= 0 && x < COLS);
    };
    const flood = (starts, ok) => {
      const seen = new Set(starts.map(([r, c]) => r * COLS + c));
      const todo = starts.slice();
      while (todo.length) {
        const [r, c] = todo.pop();
        for (const [y, x] of neighbours(r, c)) {
          if (!seen.has(y * COLS + x) && rows[y][x] && ok(rows[y][x])) {
            seen.add(y * COLS + x);
            todo.push([y, x]);
          }
        }
      }
      return [...seen].map((k) => [Math.floor(k / COLS), k % COLS]);
    };
    const land = () => {
      let best = null;
      for (let r = 0; r <= rows.length; r++) {
        for (let c = 0; c < COLS; c++) {
          if (rows[r]?.[c]) continue;
          const [x, y] = pos(r, c);
          if (x > 336 - R + 1) continue;
          const d = dist(x, y, shot.x, shot.y);
          if (!best || d < best.d) best = { r, c, d };
        }
      }
      const { r, c } = best;
      while (rows.length <= r) rows.push(Array(COLS).fill(null));
      rows[r][c] = shot.color;
      const group = flood([[r, c]], (v) => v === shot.color);
      if (group.length >= 3) {
        for (const [y, x] of group) {
          g.burst(...pos(y, x), rows[y][x]);
          rows[y][x] = null;
        }
        const roots = range(COLS).filter((x) => rows[0]?.[x]).map((x) => [0, x]);
        const held = new Set(flood(roots, () => true).map(([y, x]) => y * COLS + x));
        let fell = 0;
        rows.forEach((row, y) =>
          row.forEach((v, x) => {
            if (v && !held.has(y * COLS + x)) {
              g.burst(...pos(y, x), v);
              row[x] = null;
              fell++;
            }
          }),
        );
        g.add(group.length * 10 + fell * 20);
        g.sfx('score');
      } else {
        g.sfx('pop');
      }
      shot = null;
      if (++shots % 6 === 0) {
        rows.unshift(newRow());
        shift ^= 1;
      }
      while (rows.length && rows[rows.length - 1].every((v) => !v)) rows.pop();
      if (!rows.length) rows = [newRow(), newRow(), newRow()];
      if (rows.length > 14) g.over('The bubbles reached the bottom.');
    };
    const point = (x, y) => {
      aim = clamp(Math.atan2(y - 456, x - 168), -Math.PI + 0.2, -0.2);
    };
    rows = [newRow(), newRow(), newRow(), newRow(), newRow()];
    g.set(0);
    return {
      move: point,
      down(x, y) {
        point(x, y);
        if (shot) return;
        shot = { x: 168, y: 456, vx: Math.cos(aim) * 11, vy: Math.sin(aim) * 11, color: current };
        current = next;
        const present = colors.filter((col) => rows.some((row) => row.includes(col)));
        next = pick(present.length ? present : colors);
        g.sfx('move');
      },
      update() {
        if (!shot) return;
        shot.x += shot.vx;
        shot.y += shot.vy;
        if (shot.x < R || shot.x > 336 - R) {
          shot.vx = -shot.vx;
          shot.x = clamp(shot.x, R, 336 - R);
        }
        const touched =
          shot.y <= R ||
          rows.some((row, r) => row.some((v, c) => v && dist(...pos(r, c), shot.x, shot.y) < R * 1.75));
        if (touched) land();
      },
      draw(c) {
        bg(c, 336, 480, '#0f172a', '#164e63');
        const ball = (x, y, color) => {
          circle(c, x, y, R - 1, color);
          circle(c, x - 5, y - 5, 4, '#ffffff99');
        };
        rows.forEach((row, r) => row.forEach((v, i) => v && ball(...pos(r, i), v)));
        rect(c, 0, 14 * 28 + 2, 336, 2, '#f8717166');
        for (let i = 1; i < 7; i++) circle(c, 168 + Math.cos(aim) * i * 24, 456 + Math.sin(aim) * i * 24, 2.5, '#ffffff88');
        if (shot) ball(shot.x, shot.y, shot.color);
        ball(168, 456, current);
        ball(60, 460, next);
        text(c, 'next', 28, 460, 12, '#94a3b8');
      },
    };
  },
};

const tetris = {
  w: 340,
  h: 440,
  pad: 'dpadfire',
  canvas(g) {
    const S = 22;
    const SHAPES = [
      ['#38bdf8', [[1, 1, 1, 1]]],
      ['#facc15', [[1, 1], [1, 1]]],
      ['#a78bfa', [[0, 1, 0], [1, 1, 1]]],
      ['#4ade80', [[0, 1, 1], [1, 1, 0]]],
      ['#f87171', [[1, 1, 0], [0, 1, 1]]],
      ['#60a5fa', [[1, 0, 0], [1, 1, 1]]],
      ['#fb923c', [[0, 0, 1], [1, 1, 1]]],
    ];
    const grid = range(20).map(() => Array(10).fill(null));
    let bag = [];
    const draw7 = () => {
      if (!bag.length) bag = shuffle(SHAPES.slice());
      const [color, m] = bag.pop();
      return { color, m, x: Math.floor((10 - m[0].length) / 2), y: 0 };
    };
    let piece = draw7();
    let next = draw7();
    let lines = 0;
    let t = 0;
    const fits = (m, x, y) =>
      m.every((row, r) =>
        row.every((v, c) => !v || (x + c >= 0 && x + c < 10 && y + r < 20 && !grid[y + r][x + c])),
      );
    const lock = () => {
      piece.m.forEach((row, r) => row.forEach((v, c) => {
        if (v) grid[piece.y + r][piece.x + c] = piece.color;
      }));
      let cleared = 0;
      for (let r = 19; r >= 0; r--) {
        if (grid[r].every(Boolean)) {
          g.burst(110, r * S + 11, '#fff', 30);
          grid.splice(r, 1);
          grid.unshift(Array(10).fill(null));
          cleared++;
          r++;
        }
      }
      if (cleared) {
        lines += cleared;
        g.add([0, 100, 300, 500, 800][cleared]);
        g.shake(cleared * 2);
        g.sfx('score');
      } else {
        g.sfx('pop');
      }
      piece = next;
      next = draw7();
      if (!fits(piece.m, piece.x, piece.y)) g.over(`You cleared ${lines} lines.`);
    };
    const down = () => {
      if (fits(piece.m, piece.x, piece.y + 1)) piece.y++;
      else lock();
    };
    const key = (k, repeat) => {
      if (k === 'space' && repeat) return;
      if (k === 'left' && fits(piece.m, piece.x - 1, piece.y)) piece.x--;
      if (k === 'right' && fits(piece.m, piece.x + 1, piece.y)) piece.x++;
      if (k === 'down') down();
      if (k === 'up') {
        const turned = piece.m[0].map((_, c) => piece.m.map((row) => row[c]).reverse());
        const kick = [0, -1, 1, -2, 2].find((dx) => fits(turned, piece.x + dx, piece.y));
        if (kick !== undefined) {
          piece.m = turned;
          piece.x += kick;
        }
      }
      if (k === 'space') {
        while (fits(piece.m, piece.x, piece.y + 1)) piece.y++;
        lock();
      }
    };
    g.set(0);
    return {
      key,
      down(x, y) {
        if (x > 220) return;
        if (y > 370) key('space');
        else if (x < 73) key('left');
        else if (x > 147) key('right');
        else key('up');
      },
      update() {
        if (++t >= Math.max(5, 48 - Math.floor(lines / 8) * 5)) {
          t = 0;
          down();
        }
        g.info(`Lines ${lines}`);
      },
      draw(c) {
        rect(c, 0, 0, 340, 440, '#020617');
        const cell = (x, y, color) => {
          rect(c, x + 1, y + 1, S - 2, S - 2, color, 4);
          rect(c, x + 4, y + 4, S - 8, 3, '#ffffff66');
        };
        for (let r = 0; r < 20; r++) {
          for (let i = 0; i < 10; i++) {
            if (grid[r][i]) cell(i * S, r * S, grid[r][i]);
            else rect(c, i * S + 1, r * S + 1, S - 2, S - 2, '#0f172a');
          }
        }
        let ghost = piece.y;
        while (fits(piece.m, piece.x, ghost + 1)) ghost++;
        const each = (p, ox, oy, color) =>
          p.m.forEach((row, r) => row.forEach((v, i) => v && cell(ox + i * S, oy + r * S, color)));
        each(piece, piece.x * S, ghost * S, '#33415588');
        each(piece, piece.x * S, piece.y * S, piece.color);
        rect(c, 220, 0, 3, 440, '#334155');
        text(c, 'NEXT', 280, 40, 16, '#94a3b8');
        each(next, 280 - (next.m[0].length * S) / 2, 64, next.color);
        text(c, 'LINES', 280, 170, 16, '#94a3b8');
        text(c, lines, 280, 200, 30);
      },
    };
  },
};

const colorjump = {
  w: 360,
  h: 480,
  pad: 'fire',
  canvas(g) {
    const COL = ['#f472b6', '#facc15', '#38bdf8', '#4ade80'];
    const R = 66;
    let y = 380;
    let vy = 0;
    let color = randInt(0, 3);
    let started = false;
    let level = 0;
    let rings = [];
    const addRing = () => {
      const last = rings[rings.length - 1];
      const at = last ? last.y - 250 : 210;
      rings.push({ y: at, a: rand(0, 6), v: (0.018 + Math.min(0.02, level * 0.002)) * pick([-1, 1]), passed: false, swapped: false });
      level++;
    };
    const hop = () => {
      started = true;
      vy = -5.6;
      g.sfx('jump');
    };
    const colorAt = (ring, angle) => {
      const a = (((angle - ring.a) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      return Math.floor(a / (Math.PI / 2));
    };
    addRing();
    addRing();
    addRing();
    g.set(0);
    return {
      down: hop,
      key(k, repeat) {
        if ((k === 'space' || k === 'up') && !repeat) hop();
      },
      update() {
        for (const r of rings) r.a += r.v;
        if (!started) return;
        vy = Math.min(7, vy + 0.24);
        const before = y;
        y += vy;
        for (const r of rings) {
          for (const [edge, angle] of [[r.y + R, Math.PI / 2], [r.y - R, -Math.PI / 2]]) {
            if ((before - edge) * (y - edge) <= 0 && before !== y && colorAt(r, angle) !== color) {
              g.burst(180, y, COL[color], 30);
              g.shake(8);
              g.over(`You passed ${g.score} rings.`);
              return;
            }
          }
          if (!r.passed && y < r.y - R - 10) {
            r.passed = true;
            g.add(1);
            g.sfx('score');
          }
          if (!r.swapped && y < r.y - 125) {
            r.swapped = true;
            color = (color + randInt(1, 3)) % 4;
          }
        }
        if (y < 260) {
          const d = 260 - y;
          y = 260;
          for (const r of rings) r.y += d;
        }
        rings = rings.filter((r) => r.y < 620);
        while (rings.length < 3) addRing();
        if (y > 500) g.over(`You passed ${g.score} rings.`);
      },
      draw(c) {
        rect(c, 0, 0, 360, 480, '#111827');
        c.lineWidth = 14;
        for (const r of rings) {
          for (let i = 0; i < 4; i++) {
            c.strokeStyle = COL[i];
            c.beginPath();
            c.arc(180, r.y, R, r.a + (i * Math.PI) / 2, r.a + ((i + 1) * Math.PI) / 2);
            c.stroke();
          }
          if (!r.swapped) emoji(c, '✨', 180, r.y - 125, 20);
        }
        circle(c, 180, y, 10, COL[color]);
      },
    };
  },
};

const centipede = {
  pad: 'lrfire',
  canvas(g) {
    const S = 16;
    const W = 30;
    let x = 240;
    let cool = 0;
    let wave = 0;
    let lives = 3;
    let t = 0;
    let shots = [];
    let chains = [];
    const shrooms = new Map();
    for (let i = 0; i < 35; i++) shrooms.set(`${randInt(0, W - 1)},${randInt(2, 17)}`, 3);
    const spawn = () => {
      wave++;
      chains = [{ parts: range(9 + wave).map((i) => [-i, 0]), dx: 1 }];
    };
    const fire = () => {
      if (cool > 0) return;
      shots.push({ x, y: 330 });
      cool = 10;
    };
    spawn();
    g.set(0);
    return {
      move(mx) {
        x = clamp(mx, 10, 470);
      },
      down: fire,
      key(k) {
        if (k === 'space') fire();
      },
      update() {
        cool--;
        if (g.held('left')) x -= 5;
        if (g.held('right')) x += 5;
        x = clamp(x, 10, 470);
        if (g.held('space') || g.ptr.down) fire();
        if (++t % Math.max(3, 8 - wave) === 0) {
          for (const ch of chains) {
            const [hx, hy] = ch.parts[0];
            let nx = hx + ch.dx;
            let ny = hy;
            if (nx >= W || (nx < 0 && ch.dx < 0) || shrooms.has(`${nx},${hy}`)) {
              ch.dx = -ch.dx;
              nx = hx;
              ny = hy >= 21 ? 17 : hy + 1;
            }
            ch.parts.pop();
            ch.parts.unshift([nx, ny]);
          }
        }
        for (const s of shots) {
          s.y -= 9;
          const cx = Math.floor(s.x / S);
          const cy = Math.floor(s.y / S);
          const key = `${cx},${cy}`;
          if (shrooms.has(key)) {
            s.y = -99;
            if (shrooms.get(key) <= 1) {
              shrooms.delete(key);
              g.add(5);
            } else {
              shrooms.set(key, shrooms.get(key) - 1);
            }
            continue;
          }
          for (let i = 0; i < chains.length && s.y > -90; i++) {
            const ch = chains[i];
            const j = ch.parts.findIndex(([px, py]) => px === cx && py === cy);
            if (j < 0) continue;
            s.y = -99;
            shrooms.set(key, 3);
            g.add(j === 0 ? 100 : 10);
            g.burst(cx * S + 8, cy * S + 8, '#4ade80');
            g.sfx('pop');
            const tail = ch.parts.splice(j).slice(1);
            if (tail.length) chains.push({ parts: tail, dx: -ch.dx });
          }
        }
        chains = chains.filter((ch) => ch.parts.length);
        shots = shots.filter((s) => s.y > -10);
        const caught = chains.some((ch) =>
          ch.parts.some(([px, py]) => py >= 20 && Math.abs(px * S + 8 - x) < 14),
        );
        if (caught) {
          g.shake(9);
          g.sfx('hit');
          lives--;
          wave--;
          spawn();
          shots = [];
        }
        g.info(`Wave ${wave} · Lives ${Math.max(0, lives)}`);
        if (lives <= 0) g.over(`You reached wave ${wave}.`);
        else if (!chains.length) spawn();
      },
      draw(c) {
        rect(c, 0, 0, 480, 360, '#052e16');
        for (const [key, hp] of shrooms) {
          const [mx, my] = key.split(',').map(Number);
          rect(c, mx * S + 5, my * S + 8, 6, 7, '#fef3c7');
          c.fillStyle = ['#7f1d1d', '#b91c1c', '#f87171'][hp - 1];
          c.beginPath();
          c.arc(mx * S + 8, my * S + 9, 7, Math.PI, 0);
          c.fill();
        }
        for (const ch of chains) {
          ch.parts.forEach(([px, py], i) => {
            circle(c, px * S + 8, py * S + 8, 8, i ? (i % 2 ? '#84cc16' : '#a3e635') : '#facc15');
            if (!i) {
              circle(c, px * S + 8 + ch.dx * 3, py * S + 5, 2, '#000');
            }
          });
        }
        for (const s of shots) rect(c, s.x - 1.5, s.y, 3, 10, '#fff');
        rect(c, x - 9, 334, 18, 16, '#38bdf8', 6);
        rect(c, x - 2, 326, 4, 10, '#38bdf8');
      },
    };
  },
};

export default { catcher, meteors, skyhopper, tanks, airhockey, caveflyer, stacker, knife, bubbles, tetris, colorjump, centipede };
