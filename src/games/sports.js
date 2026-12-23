import { rand, randInt, pick, clamp, dist, range, rect, circle, line, text, emoji, bg, PAL } from '../engine/util.js';
import { bowlingScore } from '../engine/rules.js';

// Press anywhere, drag backwards, release to shoot.
function sling(canShoot, shoot, max = 110) {
  let start = null;
  const state = {
    drag: null,
    down(x, y) {
      start = canShoot() ? [x, y] : null;
    },
    move(x, y) {
      if (!start) return;
      const dx = start[0] - x;
      const dy = start[1] - y;
      const k = Math.min(1, max / (Math.hypot(dx, dy) || 1));
      state.drag = [dx * k, dy * k];
    },
    up(x, y) {
      state.move(x, y);
      const d = state.drag;
      start = null;
      state.drag = null;
      if (d && Math.hypot(...d) > 10) shoot(d[0], d[1]);
    },
  };
  return state;
}

const aimLine = (c, x, y, drag) => {
  if (!drag) return;
  for (let i = 1; i <= 6; i++) circle(c, x + drag[0] * i * 0.18, y + drag[1] * i * 0.18, 3, '#ffffffcc');
};

// Equal-mass elastic collision between two moving circles.
function collide(a, b, r, bounce = 0.96) {
  const d = dist(a.x, a.y, b.x, b.y);
  if (!d || d >= r * 2) return false;
  const nx = (b.x - a.x) / d;
  const ny = (b.y - a.y) / d;
  const push = (r * 2 - d) / 2;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return false;
  const j = rel * ((1 + bounce) / 2);
  a.vx -= j * nx;
  a.vy -= j * ny;
  b.vx += j * nx;
  b.vy += j * ny;
  return true;
}

// Moves a ball and slows it by a constant amount each step.
function roll(b, friction) {
  b.x += b.vx;
  b.y += b.vy;
  const v = Math.hypot(b.vx, b.vy);
  const k = v > friction ? (v - friction) / v : 0;
  b.vx *= k;
  b.vy *= k;
}

const minigolf = {
  lowerBetter: true,
  label: 'Strokes',
  canvas(g) {
    const HOLES = [
      { tee: [60, 180], cup: [420, 180], walls: [] },
      { tee: [60, 300], cup: [420, 60], walls: [[220, 0, 20, 220]] },
      { tee: [60, 60], cup: [420, 300], walls: [[150, 0, 20, 250], [300, 110, 20, 250]] },
      { tee: [60, 180], cup: [420, 180], walls: [[220, 90, 40, 180], [330, 0, 16, 120], [330, 240, 16, 120]] },
      { tee: [50, 320], cup: [240, 150], walls: [[150, 90, 180, 16], [150, 90, 16, 160], [314, 90, 16, 160], [150, 250, 100, 16]] },
      { tee: [40, 180], cup: [440, 40], walls: [[100, 0, 16, 260], [200, 100, 16, 260], [300, 0, 16, 260], [390, 100, 90, 16]] },
    ];
    let n = 0;
    let ball;
    let wait = 0;
    const setup = () => {
      ball = { x: HOLES[n].tee[0], y: HOLES[n].tee[1], vx: 0, vy: 0, sunk: false };
    };
    const still = () => !ball.vx && !ball.vy && !ball.sunk;
    const aim = sling(still, (dx, dy) => {
      ball.vx = dx * 0.1;
      ball.vy = dy * 0.1;
      g.add(1);
      g.sfx('hit');
    });
    setup();
    g.set(0);
    return {
      down: aim.down,
      move: aim.move,
      up: aim.up,
      update() {
        const hole = HOLES[n];
        g.info(`Hole ${n + 1} of ${HOLES.length}`);
        if (wait) {
          if (--wait) return;
          if (++n === HOLES.length) {
            n--;
            g.win(`Course finished in ${g.score} strokes.`);
          } else {
            setup();
          }
          return;
        }
        for (let sub = 0; sub < 2; sub++) {
          ball.x += ball.vx / 2;
          ball.y += ball.vy / 2;
          if (ball.x < 8 || ball.x > 472) {
            ball.vx *= -0.85;
            ball.x = clamp(ball.x, 8, 472);
          }
          if (ball.y < 8 || ball.y > 352) {
            ball.vy *= -0.85;
            ball.y = clamp(ball.y, 8, 352);
          }
          for (const [x, y, w, h] of hole.walls) {
            const cx = clamp(ball.x, x, x + w);
            const cy = clamp(ball.y, y, y + h);
            const d = dist(ball.x, ball.y, cx, cy);
            if (d >= 8 || !d) continue;
            const nx = (ball.x - cx) / d;
            const ny = (ball.y - cy) / d;
            ball.x = cx + nx * 8;
            ball.y = cy + ny * 8;
            const dot = ball.vx * nx + ball.vy * ny;
            ball.vx -= 1.85 * dot * nx;
            ball.vy -= 1.85 * dot * ny;
            g.sfx('move');
          }
        }
        const v = Math.hypot(ball.vx, ball.vy);
        const k = v > 0.09 ? (v * 0.985 - 0.03) / v : 0;
        ball.vx *= k;
        ball.vy *= k;
        if (!ball.sunk && dist(ball.x, ball.y, ...hole.cup) < 12 && v < 6) {
          Object.assign(ball, { x: hole.cup[0], y: hole.cup[1], vx: 0, vy: 0, sunk: true });
          g.burst(ball.x, ball.y, '#fde047', 24);
          g.sfx('score');
          wait = 50;
        }
      },
      draw(c) {
        rect(c, 0, 0, 480, 360, '#16a34a');
        for (let x = 0; x < 480; x += 60) rect(c, x, 0, 30, 360, '#22c55e55');
        const hole = HOLES[n];
        for (const [x, y, w, h] of hole.walls) rect(c, x, y, w, h, '#78350f', 4);
        const [cx, cy] = hole.cup;
        circle(c, cx, cy, 12, '#052e16');
        line(c, cx, cy, cx, cy - 34, '#e2e8f0');
        rect(c, cx, cy - 34, 20, 12, '#ef4444');
        circle(c, ball.x, ball.y, ball.sunk ? 5 : 8, '#fff');
        aimLine(c, ball.x, ball.y, aim.drag);
      },
    };
  },
};

const basketball = {
  canvas(g) {
    let time = 45 * 60;
    let ball;
    let hoop = { x: 360, y: 130, v: 0 };
    let scored = false;
    const reset = () => {
      ball = { x: rand(70, 150), y: 290, vx: 0, vy: 0, flying: false, spin: 0, age: 0 };
      scored = false;
    };
    const aim = sling(
      () => !ball.flying,
      (dx, dy) => {
        Object.assign(ball, { vx: dx * 0.13, vy: dy * 0.13, flying: true });
        g.sfx('move');
      },
    );
    reset();
    g.set(0);
    return {
      down: aim.down,
      move: aim.move,
      up: aim.up,
      update() {
        time--;
        g.info(`Time ${Math.max(0, Math.ceil(time / 60))}s`);
        if (g.score >= 5 && !hoop.v) hoop.v = 1;
        hoop.y += hoop.v;
        if (hoop.y > 190 || hoop.y < 100) hoop.v = -hoop.v;
        if (time <= 0) {
          g.win(`${g.score} baskets.`, { title: "Time's up!" });
          return;
        }
        if (!ball.flying) return;
        const before = ball.y;
        ball.vy += 0.32;
        ball.x += ball.vx;
        ball.y += ball.vy;
        ball.spin += ball.vx * 0.03;
        for (const rx of [hoop.x, hoop.x + 58]) {
          const d = dist(ball.x, ball.y, rx, hoop.y);
          if (d < 18 && d) {
            const nx = (ball.x - rx) / d;
            const ny = (ball.y - hoop.y) / d;
            const dot = ball.vx * nx + ball.vy * ny;
            if (dot < 0) {
              ball.vx -= 1.6 * dot * nx;
              ball.vy -= 1.6 * dot * ny;
              g.sfx('hit');
            }
            ball.x = rx + nx * 18;
            ball.y = hoop.y + ny * 18;
          }
        }
        if (ball.x > hoop.x + 62 && ball.x < hoop.x + 82 && ball.y > hoop.y - 70 && ball.y < hoop.y + 14) {
          ball.vx = -Math.abs(ball.vx) * 0.6;
          ball.x = hoop.x + 62;
          g.sfx('hit');
        }
        if (!scored && before < hoop.y && ball.y >= hoop.y && ball.x > hoop.x + 6 && ball.x < hoop.x + 52) {
          scored = true;
          g.add(1);
          g.sfx('score');
          g.burst(hoop.x + 29, hoop.y + 10, '#fb923c', 20);
        }
        // The age limit frees a ball wedged between rim and backboard.
        if (ball.y > 390 || ball.x > 500 || ball.x < -30 || ++ball.age > 300) reset();
      },
      draw(c) {
        bg(c, 480, 360, '#1e3a8a', '#1e40af');
        rect(c, 0, 315, 480, 45, '#b45309');
        rect(c, hoop.x + 66, hoop.y - 70, 8, 84, '#f8fafc');
        rect(c, hoop.x + 72, hoop.y, 6, 315 - hoop.y, '#94a3b8');
        for (let i = 0; i <= 5; i++) line(c, hoop.x + i * 11.6, hoop.y, hoop.x + 12 + i * 7, hoop.y + 36, '#e2e8f0aa', 1);
        c.save();
        c.translate(ball.x, ball.y);
        c.rotate(ball.spin);
        circle(c, 0, 0, 15, '#f97316');
        line(c, -15, 0, 15, 0, '#7c2d12', 1.5);
        line(c, 0, -15, 0, 15, '#7c2d12', 1.5);
        c.restore();
        line(c, hoop.x, hoop.y, hoop.x + 58, hoop.y, '#ef4444', 5);
        aimLine(c, ball.x, ball.y, aim.drag);
      },
    };
  },
};

const penalty = {
  canvas(g) {
    let shots = 0;
    let shot = null;
    let keeper = { x: 240, y: 150, tx: 240, ty: 150 };
    let message = 'Click in the goal to shoot';
    g.set(0);
    return {
      down(x, y) {
        if (shot || y > 250) return;
        const tx = x + rand(-14, 14);
        const ty = y + rand(-12, 12);
        // The keeper sometimes reads the shot, otherwise guesses a corner.
        const read = Math.random() < 0.3;
        keeper.tx = read ? clamp(tx, 120, 360) : pick([130, 240, 350]);
        keeper.ty = read ? clamp(ty, 90, 170) : pick([105, 165]);
        shot = { tx, ty, t: 0 };
        message = '';
        g.sfx('hit');
      },
      update() {
        g.info(`Shot ${Math.min(10, shots + 1)} of 10`);
        if (!shot) {
          keeper.x += (240 - keeper.x) * 0.1;
          keeper.y += (150 - keeper.y) * 0.1;
          return;
        }
        shot.t++;
        keeper.x += clamp(keeper.tx - keeper.x, -6, 6);
        keeper.y += clamp(keeper.ty - keeper.y, -3, 3);
        if (shot.t === 28) {
          const inGoal = shot.tx > 92 && shot.tx < 388 && shot.ty > 62 && shot.ty < 200;
          const saved = Math.abs(shot.tx - keeper.x) < 40 && Math.abs(shot.ty - keeper.y) < 44;
          if (inGoal && !saved) {
            g.add(1);
            g.sfx('score');
            g.burst(shot.tx, shot.ty, '#fde047', 24);
            message = 'GOAL!';
          } else {
            g.sfx('lose');
            message = saved && inGoal ? 'Saved!' : 'Missed!';
          }
        }
        if (shot.t > 75) {
          shot = null;
          if (++shots >= 10) {
            const msg = `You scored ${g.score} of 10.`;
            if (g.score >= 6) g.win(msg);
            else g.over(msg, { title: 'Full time' });
          }
        }
      },
      draw(c) {
        bg(c, 480, 360, '#38bdf8', '#bae6fd');
        rect(c, 0, 195, 480, 165, '#16a34a');
        rect(c, 90, 60, 300, 140, '#0f172a22');
        for (let x = 100; x < 390; x += 16) line(c, x, 62, x, 200, '#ffffff55', 1);
        for (let y = 76; y < 200; y += 16) line(c, 92, y, 388, y, '#ffffff55', 1);
        line(c, 90, 60, 90, 200, '#fff', 7);
        line(c, 390, 60, 390, 200, '#fff', 7);
        line(c, 90, 60, 390, 60, '#fff', 7);
        rect(c, keeper.x - 18, keeper.y - 8, 36, 44, '#facc15', 9);
        circle(c, keeper.x, keeper.y - 20, 13, '#fcd34d');
        line(c, keeper.x - 18, keeper.y, keeper.x - 38, keeper.y - 16, '#facc15', 9);
        line(c, keeper.x + 18, keeper.y, keeper.x + 38, keeper.y - 16, '#facc15', 9);
        const k = shot ? Math.min(1, shot.t / 28) : 0;
        const bx = 240 + ((shot?.tx ?? 240) - 240) * k;
        const by = 310 + ((shot?.ty ?? 310) - 310) * k;
        emoji(c, '⚽', bx, by, 32 - k * 12);
        text(c, message, 240, message.length > 10 ? 345 : 240, message.length > 10 ? 15 : 34);
      },
    };
  },
};

const archery = {
  canvas(g) {
    let shots = 10;
    let arrow = null;
    let stuck = [];
    let wind = rand(-0.05, 0.05);
    let note = '';
    const aim = sling(
      () => !arrow && shots > 0,
      (dx, dy) => {
        arrow = { x: 60, y: 220, vx: dx * 0.14, vy: dy * 0.14, wait: 0 };
        shots--;
        g.sfx('move');
      },
    );
    g.set(0);
    return {
      down: aim.down,
      move: aim.move,
      up: aim.up,
      update() {
        g.info(`Arrows ${shots} · Wind ${wind > 0 ? '→' : '←'} ${Math.abs(wind * 200).toFixed(1)}`);
        if (!arrow) return;
        if (arrow.wait) {
          if (--arrow.wait) return;
          arrow = null;
          wind = rand(-0.05, 0.05);
          if (!shots) g.win(`You scored ${g.score} out of 100.`, { title: 'Quiver empty' });
          return;
        }
        arrow.vy += 0.16;
        arrow.vx += wind;
        const px = arrow.x;
        arrow.x += arrow.vx;
        arrow.y += arrow.vy;
        if (px < 420 && arrow.x >= 420) {
          const d = Math.abs(arrow.y - arrow.vy * ((arrow.x - 420) / arrow.vx) - 170);
          if (d < 55) {
            const points = d < 7 ? 10 : d < 17 ? 8 : d < 29 ? 6 : d < 42 ? 4 : 2;
            stuck.push({ y: 170 + (arrow.y > 170 ? d : -d) });
            g.add(points);
            g.sfx(points >= 8 ? 'score' : 'pop');
            note = `+${points}`;
            arrow.x = 420;
            arrow.wait = 50;
          }
        }
        if (!arrow.wait && (arrow.x > 500 || arrow.y > 340 || arrow.x < -20)) {
          note = 'Miss';
          arrow.wait = 40;
        }
      },
      draw(c) {
        bg(c, 480, 360, '#bae6fd', '#fef9c3');
        rect(c, 0, 320, 480, 40, '#4d7c0f');
        line(c, 428, 170, 410, 320, '#78350f', 6);
        line(c, 428, 170, 456, 320, '#78350f', 6);
        [['#f8fafc', 55], ['#0f172a', 42], ['#38bdf8', 29], ['#ef4444', 17], ['#facc15', 7]].forEach(([color, r]) => {
          c.fillStyle = color;
          c.beginPath();
          c.ellipse(428, 170, r * 0.3, r, 0, 0, Math.PI * 2);
          c.fill();
        });
        for (const s of stuck) line(c, 392, s.y, 422, s.y, '#7c2d12', 3);
        c.strokeStyle = '#78350f';
        c.lineWidth = 5;
        c.beginPath();
        c.arc(42, 220, 40, -1.2, 1.2);
        c.stroke();
        const pull = aim.drag ? Math.hypot(...aim.drag) / 5 : 0;
        line(c, 56, 183, 56 - pull, 220, '#475569', 1);
        line(c, 56 - pull, 220, 56, 257, '#475569', 1);
        if (arrow) {
          const a = Math.atan2(arrow.vy, arrow.vx);
          line(c, arrow.x - Math.cos(a) * 34, arrow.y - Math.sin(a) * 34, arrow.x, arrow.y, '#7c2d12', 3);
          circle(c, arrow.x, arrow.y, 2.5, '#334155');
        }
        aimLine(c, 60, 220, aim.drag);
        text(c, note, 240, 40, 30, '#0f172a');
      },
    };
  },
};

const bowling = {
  w: 360,
  h: 480,
  canvas(g) {
    const R = 9;
    const rolls = [];
    let frame = 1;
    let inFrame = [];
    let pins;
    let ball;
    let rolling = 0;
    let note = 'Drag down and release';
    const rack = () => {
      pins = [];
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i <= row; i++) {
          const x = 180 + (i - row / 2) * 30;
          const y = 130 - row * 27;
          pins.push({ x, y, hx: x, hy: y, vx: 0, vy: 0 });
        }
      }
    };
    const newBall = () => {
      ball = { x: 180, y: 430, vx: 0, vy: 0 };
      rolling = 0;
    };
    const down = (p) => dist(p.x, p.y, p.hx, p.hy) > 6;
    const aim = sling(
      () => !rolling,
      (dx, dy) => {
        if (dy > -15) return;
        ball.vx = dx * 0.09 + rand(-0.15, 0.15);
        ball.vy = Math.max(-12, dy * 0.11);
        rolling = 1;
        note = '';
        g.sfx('move');
      },
    );
    const finish = () => {
      const knocked = pins.filter(down).length;
      rolls.push(knocked);
      inFrame.push(knocked);
      g.set(bowlingScore(rolls));
      const cleared = knocked === pins.length;
      note = cleared ? (pins.length === 10 ? 'STRIKE!' : 'Spare!') : `${knocked} pin${knocked === 1 ? '' : 's'}`;
      if (cleared) g.sfx('score');
      let nextFrame = false;
      if (frame < 10) {
        nextFrame = cleared || inFrame.length === 2;
      } else if (inFrame.length === 3 || (inFrame.length === 2 && inFrame[0] + inFrame[1] < 10)) {
        g.win(`Final score ${g.score}.`, { title: 'Game complete' });
        return;
      }
      if (nextFrame) {
        frame++;
        inFrame = [];
        rack();
      } else if (cleared) {
        rack();
      } else {
        pins = pins.filter((p) => !down(p));
        for (const p of pins) Object.assign(p, { x: p.hx, y: p.hy, vx: 0, vy: 0 });
      }
      newBall();
    };
    rack();
    newBall();
    g.set(0);
    return {
      down: aim.down,
      move(x, y) {
        aim.move(x, y);
        if (!rolling && !g.ptr.down) ball.x = clamp(x, 85, 275);
      },
      up: aim.up,
      update() {
        g.info(`Frame ${frame} · Ball ${inFrame.length + 1}`);
        if (!rolling) {
          if (g.held('left')) ball.x = clamp(ball.x - 3, 85, 275);
          if (g.held('right')) ball.x = clamp(ball.x + 3, 85, 275);
          return;
        }
        rolling++;
        ball.x += ball.vx;
        ball.y += ball.vy;
        if (ball.x < 68 || ball.x > 292) ball.vx = 0;
        for (const p of pins) {
          roll(p, 0.09);
          const d = dist(ball.x, ball.y, p.x, p.y);
          if (d < 24 && d && ball.x >= 68 && ball.x <= 292) {
            const nx = (p.x - ball.x) / d;
            const ny = (p.y - ball.y) / d;
            const power = Math.max(2, Math.hypot(ball.vx, ball.vy) * 0.75);
            p.vx = nx * power + ball.vx * 0.2;
            p.vy = ny * power + ball.vy * 0.2;
            ball.vx -= nx * 0.5;
            p.x = ball.x + nx * 24;
            p.y = ball.y + ny * 24;
            g.sfx('pop');
          }
        }
        for (let i = 0; i < pins.length; i++) {
          for (let j = i + 1; j < pins.length; j++) collide(pins[i], pins[j], R, 0.9);
        }
        const quiet = pins.every((p) => Math.hypot(p.vx, p.vy) < 0.1);
        if ((ball.y < -30 && quiet) || rolling > 260) finish();
      },
      draw(c) {
        rect(c, 0, 0, 360, 480, '#1e1b4b');
        rect(c, 60, 0, 240, 480, '#0f172a');
        rect(c, 76, 0, 208, 480, '#fcd34d');
        for (let x = 76; x < 284; x += 26) rect(c, x, 0, 1, 480, '#b4530955');
        for (let i = -3; i <= 3; i++) rect(c, 178 + i * 26, 300 - (3 - Math.abs(i)) * 14, 4, 14, '#92400e');
        for (const p of pins) {
          circle(c, p.x, p.y, R, down(p) ? '#cbd5e1aa' : '#fff');
          if (!down(p)) circle(c, p.x, p.y, 4, '#ef4444');
        }
        if (ball.y > -20) {
          circle(c, ball.x, ball.y, 15, '#7c3aed');
          circle(c, ball.x - 4, ball.y - 4, 2.5, '#1e1b4b');
          circle(c, ball.x + 3, ball.y - 6, 2.5, '#1e1b4b');
        }
        aimLine(c, ball.x, ball.y, aim.drag);
        text(c, note, 180, 300, note.length > 10 ? 16 : 30, '#7c2d12');
      },
    };
  },
};

const pool = {
  h: 280,
  lowerBetter: true,
  label: 'Shots',
  canvas(g) {
    const R = 9;
    const POCKETS = [[22, 22], [240, 18], [458, 22], [22, 258], [240, 262], [458, 258]];
    const cue = { x: 130, y: 140, vx: 0, vy: 0, color: '#fff' };
    let balls = [cue];
    let n = 0;
    for (let col = 0; col < 4; col++) {
      for (let i = 0; i <= col; i++) {
        balls.push({ x: 320 + col * 16.5, y: 140 + (i - col / 2) * 19, vx: 0, vy: 0, color: PAL[n % 8], n: ++n });
      }
    }
    const still = () => balls.every((b) => !b.vx && !b.vy);
    const aim = sling(still, (dx, dy) => {
      cue.vx = dx * 0.11;
      cue.vy = dy * 0.11;
      g.add(1);
      g.sfx('hit');
    });
    g.set(0);
    return {
      down: aim.down,
      move: aim.move,
      up: aim.up,
      update() {
        for (let sub = 0; sub < 3; sub++) {
          for (const b of balls) {
            b.x += b.vx / 3;
            b.y += b.vy / 3;
            if (POCKETS.some(([px, py]) => dist(b.x, b.y, px, py) < 17)) {
              b.sunk = true;
              b.vx = 0;
              b.vy = 0;
              continue;
            }
            if (b.x < 18 + R || b.x > 462 - R) {
              b.vx *= -0.9;
              b.x = clamp(b.x, 18 + R, 462 - R);
            }
            if (b.y < 18 + R || b.y > 262 - R) {
              b.vy *= -0.9;
              b.y = clamp(b.y, 18 + R, 262 - R);
            }
          }
          for (let i = 0; i < balls.length; i++) {
            for (let j = i + 1; j < balls.length; j++) {
              if (!balls[i].sunk && !balls[j].sunk && collide(balls[i], balls[j], R)) g.sfx('pop');
            }
          }
        }
        for (const b of balls) {
          const v = Math.hypot(b.vx, b.vy);
          const k = v > 0.08 ? (v * 0.99 - 0.02) / v : 0;
          b.vx *= k;
          b.vy *= k;
        }
        for (const b of balls) {
          if (!b.sunk) continue;
          g.sfx('score');
          if (b === cue) {
            Object.assign(cue, { x: 130, y: 140, sunk: false });
            g.add(1);
          }
        }
        balls = balls.filter((b) => !b.sunk);
        g.info(`Balls left ${balls.length - 1}`);
        if (balls.length === 1) g.win(`Table cleared in ${g.score} shots.`);
      },
      draw(c) {
        rect(c, 0, 0, 480, 280, '#78350f', 14);
        rect(c, 18, 18, 444, 244, '#047857');
        for (const [x, y] of POCKETS) circle(c, x, y, 14, '#020617');
        for (const b of balls) {
          circle(c, b.x + 2, b.y + 3, R, '#00000055');
          circle(c, b.x, b.y, R, b.color);
          if (b.n) {
            circle(c, b.x, b.y, 5, '#fff');
            text(c, b.n, b.x, b.y + 0.5, 7, '#000');
          }
        }
        aimLine(c, cue.x, cue.y, aim.drag);
      },
    };
  },
};

const artillery = {
  canvas(g) {
    const ground = [];
    const phase = rand(0, 6);
    for (let x = 0; x < 480; x++) ground.push(255 + Math.sin(x / 70 + phase) * 35 + Math.sin(x / 23 + phase * 2) * 9);
    const me = { x: 45, hp: 100, color: '#4ade80' };
    const cpu = { x: 435, hp: 100, color: '#f87171' };
    let wind = rand(-0.03, 0.03);
    let shell = null;
    let turn = me;
    let think = 0;
    let boom = null;
    const yOf = (t) => ground[t.x] - 8;
    const fire = (from, vx, vy) => {
      shell = { x: from.x, y: yOf(from) - 8, vx, vy, from };
      g.sfx('hit');
    };
    const simulate = (vx, vy) => {
      let x = cpu.x;
      let y = yOf(cpu) - 8;
      for (let i = 0; i < 400; i++) {
        vx += wind;
        vy += 0.12;
        x += vx;
        y += vy;
        if (x < 0 || x > 479 || y >= ground[Math.round(clamp(x, 0, 479))]) break;
      }
      return Math.abs(x - me.x);
    };
    const cpuShot = () => {
      let best = null;
      for (let i = 0; i < 80; i++) {
        const vx = -rand(1, 7);
        const vy = -rand(2, 8);
        const miss = simulate(vx, vy);
        if (!best || miss < best.miss) best = { vx, vy, miss };
      }
      fire(cpu, best.vx + rand(-0.35, 0.35), best.vy + rand(-0.35, 0.35));
    };
    const explode = (x, y) => {
      boom = { x, y, t: 24 };
      g.shake(9);
      g.sfx('lose');
      for (let i = Math.max(0, Math.floor(x - 28)); i <= Math.min(479, x + 28); i++) {
        const depth = Math.sqrt(Math.max(0, 28 * 28 - (i - x) ** 2));
        if (ground[i] < y + depth) ground[i] = Math.min(350, y + depth);
      }
      for (const t of [me, cpu]) {
        const d = dist(x, y, t.x, yOf(t));
        if (d < 45) t.hp = Math.max(0, t.hp - Math.round(60 - d));
      }
    };
    const aim = sling(
      () => turn === me && !shell && !boom,
      (dx, dy) => fire(me, -dx * 0.075, -dy * 0.075),
      110,
    );
    g.set(0);
    return {
      // Drag from the cannon towards where you want to shoot.
      down: aim.down,
      move: aim.move,
      up: aim.up,
      update() {
        g.info(`You ${me.hp} · CPU ${cpu.hp} · Wind ${wind > 0 ? '→' : '←'}${Math.abs(wind * 300).toFixed(1)}`);
        if (boom) {
          if (--boom.t) return;
          boom = null;
          g.set(100 - cpu.hp);
          if (!cpu.hp) g.win(`You finished with ${me.hp} armour.`);
          else if (!me.hp) g.over('Your cannon was destroyed.');
          else {
            turn = turn === me ? cpu : me;
            wind = rand(-0.03, 0.03);
            think = 40;
          }
          return;
        }
        if (!shell) {
          if (turn === cpu && --think <= 0) cpuShot();
          return;
        }
        shell.vx += wind;
        shell.vy += 0.12;
        shell.x += shell.vx;
        shell.y += shell.vy;
        const other = shell.from === me ? cpu : me;
        if (shell.x < -20 || shell.x > 500) {
          shell = null;
          boom = { x: -100, y: -100, t: 10 };
        } else if (
          dist(shell.x, shell.y, other.x, yOf(other)) < 14 ||
          shell.y >= ground[Math.round(clamp(shell.x, 0, 479))]
        ) {
          explode(shell.x, shell.y);
          shell = null;
        }
      },
      draw(c) {
        bg(c, 480, 360, '#fdba74', '#7c3aed');
        circle(c, 380, 70, 28, '#fef08a');
        c.fillStyle = '#3f6212';
        c.beginPath();
        c.moveTo(0, 360);
        ground.forEach((y, x) => c.lineTo(x, y));
        c.lineTo(480, 360);
        c.fill();
        for (const t of [me, cpu]) {
          rect(c, t.x - 13, yOf(t) - 4, 26, 13, t.color, 6);
          circle(c, t.x, yOf(t) - 5, 7, t.color);
          line(c, t.x, yOf(t) - 6, t.x + (t === me ? 13 : -13), yOf(t) - 18, t.color, 4);
          rect(c, t.x - 20, yOf(t) - 36, 40, 5, '#00000066');
          rect(c, t.x - 20, yOf(t) - 36, t.hp * 0.4, 5, '#fff');
        }
        if (shell) circle(c, shell.x, shell.y, 4, '#0f172a');
        if (boom && boom.x > 0) circle(c, boom.x, boom.y, 30 - boom.t / 2, `rgba(253,186,116,${boom.t / 24})`);
        if (aim.drag) aimLine(c, me.x, yOf(me) - 8, [-aim.drag[0] * 0.7, -aim.drag[1] * 0.7]);
      },
    };
  },
};

const castlecrash = {
  canvas(g) {
    let level = 0;
    let blocks = [];
    let rocks = 0;
    let rock = null;
    let settle = 0;
    const build = () => {
      level++;
      rocks = 4;
      blocks = [];
      const add = (x, y, w, h, extra = {}) => blocks.push({ x, y, w, h, vy: 0, hp: 2, ...extra });
      const towers = Math.min(3, 1 + Math.floor(level / 2));
      for (let t = 0; t < towers; t++) {
        const x = 300 + t * 62 - (towers - 2) * 20;
        const floors = randInt(1, Math.min(3, 1 + level));
        let y = 320;
        for (let f = 0; f < floors; f++) {
          add(x, y - 44, 10, 44);
          add(x + 40, y - 44, 10, 44);
          add(x - 4, y - 54, 58, 10);
          if (f === 0 || Math.random() < 0.5) add(x + 14, y - 22, 22, 22, { goblin: true, hp: 1 });
          y -= 54;
        }
        add(x + 14, y - 22, 22, 22, { goblin: true, hp: 1 });
      }
    };
    const aim = sling(
      () => !rock && rocks > 0,
      (dx, dy) => {
        rock = { x: 80, y: 255, vx: dx * 0.125, vy: dy * 0.125, life: 0 };
        rocks--;
        g.sfx('move');
      },
    );
    const damage = (b, n) => {
      b.hp -= n;
      if (b.hp <= 0 && !b.dead) {
        b.dead = true;
        g.add(b.goblin ? 500 : 50);
        g.burst(b.x + b.w / 2, b.y + b.h / 2, b.goblin ? '#4ade80' : '#d97706', 16);
        g.sfx('pop');
      }
    };
    build();
    g.set(0);
    return {
      down: aim.down,
      move: aim.move,
      up: aim.up,
      update() {
        g.info(`Level ${level} · Rocks ${rocks}`);
        if (rock) {
          rock.vy += 0.28;
          rock.x += rock.vx;
          rock.y += rock.vy;
          rock.life++;
          for (const b of blocks) {
            if (b.dead || rock.x + 11 < b.x || rock.x - 11 > b.x + b.w || rock.y + 11 < b.y || rock.y - 11 > b.y + b.h) continue;
            const speed = Math.hypot(rock.vx, rock.vy);
            if (speed < 2) continue;
            damage(b, speed > 7 ? 2 : 1);
            rock.vx *= b.dead ? 0.75 : -0.3;
            rock.vy *= 0.7;
            if (!b.dead) rock.x += rock.vx * 2;
            g.shake(4);
          }
          if (rock.y > 309) {
            rock.y = 309;
            rock.vy *= -0.35;
            rock.vx *= 0.8;
          }
          if (rock.x > 500 || rock.life > 300 || (rock.life > 30 && Math.hypot(rock.vx, rock.vy) < 0.7)) {
            rock = null;
            settle = 70;
          }
        }
        // Blocks fall onto whatever is underneath them.
        for (const b of blocks.slice().sort((p, q) => q.y - p.y)) {
          let floor = 320;
          let support = null;
          for (const o of blocks) {
            if (o === b || o.dead || o.x >= b.x + b.w - 2 || o.x + o.w <= b.x + 2) continue;
            if (o.y >= b.y + b.h - 1 && o.y < floor) {
              floor = o.y;
              support = o;
            }
          }
          b.vy += 0.3;
          if (b.y + b.h + b.vy >= floor) {
            if (b.vy > 3.5) {
              damage(b, 1);
              if (support) damage(support, 1);
            }
            b.y = floor - b.h;
            b.vy = 0;
          } else {
            b.y += b.vy;
          }
        }
        blocks = blocks.filter((b) => !b.dead);
        if (settle) settle--;
        if (!blocks.some((b) => b.goblin)) {
          g.add(rocks * 300);
          g.sfx('win');
          rock = null;
          build();
        } else if (!rock && !rocks && !settle) {
          g.over(`You reached level ${level}.`);
        }
      },
      draw(c) {
        bg(c, 480, 360, '#7dd3fc', '#e0f2fe');
        rect(c, 0, 320, 480, 40, '#65a30d');
        for (const b of blocks) {
          if (b.goblin) emoji(c, '👺', b.x + 11, b.y + 12, 22);
          else {
            rect(c, b.x, b.y, b.w, b.h, b.hp > 1 ? '#b45309' : '#f59e0b', 2);
            rect(c, b.x + 2, b.y + 2, b.w - 4, 2, '#fde68a');
          }
        }
        line(c, 80, 320, 80, 282, '#78350f', 8);
        line(c, 80, 282, 68, 255, '#78350f', 6);
        line(c, 80, 282, 92, 255, '#78350f', 6);
        const load = aim.drag ? [80 - aim.drag[0] * 0.4, 255 - aim.drag[1] * 0.4] : [80, 255];
        if (!rock && rocks) {
          line(c, 68, 256, ...load, '#1f2937', 3);
          circle(c, ...load, 11, '#57534e');
          line(c, 92, 256, ...load, '#1f2937', 3);
        }
        if (rock) circle(c, rock.x, rock.y, 11, '#57534e');
        for (let i = 0; i < rocks - (rock ? 0 : 1); i++) circle(c, 20 + i * 16, 334, 7, '#57534e');
        aimLine(c, 80, 255, aim.drag);
      },
    };
  },
};

const fishing = {
  canvas(g) {
    let time = 60 * 60;
    let x = 240;
    let depth = 70;
    let state = 'idle';
    let load = null;
    let fish = [];
    const spawn = (fx) => {
      const r = Math.random();
      const kind = r < 0.1 ? ['🦈', 0, 3.2] : r < 0.2 ? ['🥾', -5, 0.8] : r < 0.55 ? ['🐟', 5, 1.4] : r < 0.82 ? ['🐠', 10, 2] : r < 0.95 ? ['🐡', 15, 1.2] : ['🐙', 40, 2.6];
      const dir = pick([-1, 1]);
      fish.push({ x: fx ?? (dir > 0 ? -30 : 510), y: rand(130, 340), ch: kind[0], points: kind[1], v: kind[2] * dir });
    };
    const cast = () => {
      if (state === 'idle') {
        state = 'down';
        g.sfx('move');
      }
    };
    for (let i = 0; i < 9; i++) spawn(rand(0, 480));
    g.set(0);
    return {
      move(mx) {
        if (state === 'idle') x = clamp(mx, 20, 460);
      },
      down(mx) {
        if (state === 'idle') x = clamp(mx, 20, 460);
        cast();
      },
      key(k) {
        if (k === 'space' || k === 'down') cast();
      },
      update() {
        time--;
        g.info(`Time ${Math.max(0, Math.ceil(time / 60))}s`);
        if (state === 'idle') {
          if (g.held('left')) x = clamp(x - 4, 20, 460);
          if (g.held('right')) x = clamp(x + 4, 20, 460);
        } else if (state === 'down') {
          depth += 5;
          if (depth >= 345) state = 'up';
        } else {
          depth -= load ? 3.5 : 6;
          if (depth <= 70) {
            depth = 70;
            state = 'idle';
            if (load) {
              g.set(Math.max(0, g.score + load.points));
              g.sfx(load.points > 0 ? 'score' : 'hit');
              g.burst(x, 70, load.points > 0 ? '#fde047' : '#94a3b8', 18);
              load = null;
            }
          }
        }
        for (const f of fish) {
          f.x += f.v;
          if (state !== 'idle' && dist(f.x, f.y, x, depth) < 20) {
            if (f.ch === '🦈') {
              if (load) {
                load = null;
                g.shake(9);
                g.sfx('hit');
              }
              state = 'up';
            } else if (!load) {
              load = f;
              f.done = true;
              state = 'up';
              g.sfx('pop');
            }
          }
        }
        fish = fish.filter((f) => !f.done && f.x > -40 && f.x < 520);
        while (fish.length < 9) spawn();
        if (time <= 0) g.win(`Your catch scored ${g.score}.`, { title: 'Back to shore' });
      },
      draw(c) {
        rect(c, 0, 0, 480, 90, '#bae6fd');
        bg(c, 480, 360, '#bae6fd', '#bae6fd');
        const grad = c.createLinearGradient(0, 80, 0, 360);
        grad.addColorStop(0, '#0ea5e9');
        grad.addColorStop(1, '#0c4a6e');
        c.fillStyle = grad;
        c.fillRect(0, 80, 480, 280);
        for (const [sx, h] of [[30, 40], [130, 60], [330, 34], [430, 55]]) emoji(c, '🌿', sx, 360 - h / 2, h);
        for (const f of fish) {
          c.save();
          c.translate(f.x, f.y);
          if (f.v > 0) c.scale(-1, 1);
          emoji(c, f.ch, 0, 0, f.ch === '🦈' ? 40 : 28);
          c.restore();
        }
        c.fillStyle = '#92400e';
        c.beginPath();
        c.moveTo(x - 62, 62);
        c.lineTo(x + 8, 62);
        c.lineTo(x - 8, 84);
        c.lineTo(x - 48, 84);
        c.fill();
        line(c, x - 30, 60, x, 30, '#78350f', 3);
        line(c, x, 30, x, depth, '#f8fafc', 1);
        circle(c, x - 34, 46, 9, '#fcd34d');
        emoji(c, load ? load.ch : '🪝', x, depth + 8, load ? 26 : 16);
      },
    };
  },
};

const sprint = {
  h: 300,
  pad: 'lr',
  lowerBetter: true,
  label: 'Time',
  format: (v) => `${v.toFixed(2)}s`,
  canvas(g) {
    let count = 150;
    let t = 0;
    let me = 0;
    let cpu = 0;
    let v = 0;
    let last = '';
    const pace = rand(0.135, 0.155);
    const stride = (k) => {
      if (count > 0 || (k !== 'left' && k !== 'right')) return;
      if (k !== last) {
        v = Math.min(0.2, v + 0.028);
        g.sfx('move');
      }
      last = k;
    };
    return {
      key(k, repeat) {
        if (!repeat) stride(k);
      },
      down(x) {
        stride(x < 240 ? 'left' : 'right');
      },
      update() {
        if (count > 0) {
          count--;
          return;
        }
        t++;
        v *= 0.975;
        me += v;
        cpu += Math.min(pace, t * 0.002) * rand(0.9, 1.1);
        g.info(`${Math.min(100, me).toFixed(0)} m · ${(t / 60).toFixed(1)}s`);
        if (me >= 100) {
          const time = t / 60;
          if (cpu < 100) g.win(`You ran ${time.toFixed(2)}s and won!`, { score: time });
          else g.over(`You ran ${time.toFixed(2)}s, but the rival was faster.`, { score: time, title: 'Second place' });
        } else if (cpu >= 108) {
          g.over('The rival left you far behind. Alternate faster!');
        }
      },
      draw(c) {
        bg(c, 480, 300, '#7dd3fc', '#e0f2fe');
        rect(c, 0, 110, 480, 190, '#c2410c');
        for (const y of [110, 190, 270]) rect(c, 0, y, 480, 3, '#fff');
        const scroll = me * 40;
        for (let m = 0; m <= 110; m += 10) {
          const x = 100 + m * 40 - scroll;
          rect(c, x, 110, m === 100 ? 8 : 2, 163, m === 100 ? '#fde047' : '#ffffff66');
          text(c, `${m}m`, x, 285, 13);
        }
        const runner = (x, y, color, phase) => {
          const s = Math.sin(phase) * 14;
          circle(c, x + 4, y - 44, 10, color);
          line(c, x + 2, y - 34, x - 3, y - 14, color, 8);
          line(c, x - 3, y - 14, x - 3 + s, y + 6, color, 6);
          line(c, x - 3, y - 14, x - 3 - s, y + 6, color, 6);
          line(c, x, y - 28, x + s * 0.8, y - 20, color, 5);
          line(c, x, y - 28, x - s * 0.8, y - 20, color, 5);
        };
        runner(clamp(100 + (cpu - me) * 40, -40, 520), 170, '#1e3a8a', cpu * 4);
        runner(100, 250, '#facc15', me * 4);
        if (count > 0) text(c, Math.ceil(count / 50), 240, 70, 56, '#0f172a');
        else if (t < 90) text(c, 'GO! Alternate ◀ ▶', 240, 70, 26, '#0f172a');
      },
    };
  },
};

const shuffleboard = {
  w: 320,
  h: 480,
  canvas(g) {
    const R = 13;
    const HOUSE = { x: 160, y: 110 };
    let stones = [];
    let thrown = 0;
    let end = 1;
    let me = 0;
    let cpu = 0;
    let current = null;
    let pause = 0;
    let note = '';
    const still = () => stones.every((s) => !s.vx && !s.vy);
    const throwStone = (mine, vx, vy) => {
      current = { x: 160, y: 440, vx, vy, mine };
      stones.push(current);
      thrown++;
      note = '';
      g.sfx('move');
    };
    const aim = sling(
      () => thrown % 2 === 0 && thrown < 8 && still() && !pause,
      (dx, dy) => throwStone(true, dx * 0.066, dy * 0.066),
    );
    const scoreEnd = () => {
      const ranked = stones
        .map((s) => ({ mine: s.mine, d: dist(s.x, s.y, HOUSE.x, HOUSE.y) }))
        .filter((s) => s.d < 82)
        .sort((a, b) => a.d - b.d);
      if (!ranked.length) {
        note = 'No stones in the house';
        return;
      }
      const winner = ranked[0].mine;
      let points = 0;
      for (const s of ranked) {
        if (s.mine !== winner) break;
        points++;
      }
      if (winner) g.set((me += points));
      else cpu += points;
      note = `${winner ? 'You' : 'CPU'} +${points}`;
      g.sfx(winner ? 'score' : 'hit');
    };
    g.set(0);
    return {
      down: aim.down,
      move: aim.move,
      up: aim.up,
      update() {
        g.info(`End ${end}/3 · You ${me} – ${cpu} CPU`);
        for (const s of stones) roll(s, 0.05);
        for (let i = 0; i < stones.length; i++) {
          for (let j = i + 1; j < stones.length; j++) if (collide(stones[i], stones[j], R)) g.sfx('pop');
        }
        stones = stones.filter((s) => s.x > -R && s.x < 320 + R && s.y > -R && s.y < 480 + R);
        if (pause) {
          if (--pause) return;
          if (++end > 3) {
            end = 3;
            const msg = `Final: ${me} – ${cpu}`;
            if (me > cpu) g.win(msg);
            else g.over(msg, { title: me === cpu ? 'A draw' : 'Game over' });
          } else {
            stones = [];
            thrown = 0;
            note = '';
          }
          return;
        }
        if (!still()) return;
        if (thrown >= 8) {
          scoreEnd();
          pause = 140;
        } else if (thrown % 2 === 1) {
          const target = stones.find((s) => s.mine && dist(s.x, s.y, HOUSE.x, HOUSE.y) < 40);
          const tx = (target ? target.x : HOUSE.x) + rand(-20, 20);
          const ty = (target ? target.y : HOUSE.y) + rand(-22, 22);
          const d = dist(160, 440, tx, ty) + (target ? 90 : 0);
          const v = Math.sqrt(d * 0.1);
          const a = Math.atan2(ty - 440, tx - 160);
          throwStone(false, Math.cos(a) * v, Math.sin(a) * v);
        }
      },
      draw(c) {
        bg(c, 320, 480, '#e0f2fe', '#f8fafc');
        for (const [r, color] of [[70, '#3b82f6'], [48, '#f8fafc'], [27, '#ef4444'], [9, '#f8fafc']]) circle(c, HOUSE.x, HOUSE.y, r, color);
        line(c, 0, 300, 320, 300, '#f87171', 2);
        for (const s of stones) {
          circle(c, s.x, s.y, R, '#64748b');
          circle(c, s.x, s.y, R - 4, s.mine ? '#facc15' : '#dc2626');
          line(c, s.x - 4, s.y, s.x + 4, s.y, '#334155', 3);
        }
        for (let i = Math.ceil(thrown / 2); i < 4; i++) circle(c, 18, 462 - i * 20, 8, '#facc15');
        if (thrown % 2 === 0 && thrown < 8 && still()) {
          circle(c, 160, 440, R, '#64748b');
          circle(c, 160, 440, R - 4, '#facc15');
          aimLine(c, 160, 440, aim.drag);
        }
        text(c, note, 160, 250, 24, '#0f172a');
      },
    };
  },
};

const keepieuppy = {
  w: 360,
  h: 480,
  canvas(g) {
    const ball = { x: 180, y: 160, vx: 1, vy: 0, a: 0 };
    let started = false;
    let note = 'Tap the ball!';
    g.set(0);
    return {
      down(x, y) {
        if (dist(x, y, ball.x, ball.y) > 52) return;
        started = true;
        note = '';
        ball.vy = -9.5;
        ball.vx = clamp((ball.x - x) * 0.13 + rand(-1, 1), -5, 5);
        g.add(1);
        g.sfx('pop');
        g.burst(x, y, '#fff', 8);
      },
      update() {
        if (!started) return;
        ball.vy += 0.22 + Math.min(0.14, g.score * 0.003);
        ball.x += ball.vx;
        ball.y += ball.vy;
        ball.a += ball.vx * 0.04;
        if (ball.x < 28 || ball.x > 332) {
          ball.vx = -ball.vx;
          ball.x = clamp(ball.x, 28, 332);
        }
        if (ball.y > 420) g.over(`${g.score} keepie uppies.`);
      },
      draw(c) {
        bg(c, 360, 480, '#1d4ed8', '#93c5fd');
        rect(c, 0, 440, 360, 40, '#15803d');
        circle(c, ball.x, 444, Math.max(8, 30 - (440 - ball.y) / 18), '#00000033');
        c.save();
        c.translate(ball.x, ball.y);
        c.rotate(ball.a);
        emoji(c, '⚽', 0, 2, 52);
        c.restore();
        text(c, g.score, 180, 70, 60, '#ffffff99');
        text(c, note, 180, 250, 22);
      },
    };
  },
};

export default { minigolf, basketball, penalty, archery, bowling, pool, artillery, castlecrash, fishing, sprint, shuffleboard, keepieuppy };
