// Opens every game in a real browser, plays it, reports errors and saves
// its thumbnail to public/thumbs/.
//
//   npm run dev            (in one terminal)
//   npm run thumbs         (in another; needs Playwright installed)
//
// Pass game ids to redo only those: npm run thumbs -- chess snake

import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { GAMES } from '../src/catalog.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:5173/';
const FEATURED = new Set(['muncher', 'chess', 'tetris', 'minigolf', 'invaders', 'gems', 'bubbles', 'artillery']);
const WORKERS = 4;

mkdirSync('public/thumbs/hero', { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- Ways of nudging a game into an interesting position --------------
async function canvasPoint(page, fx, fy) {
  const box = await page.locator('canvas.game-canvas').boundingBox();
  return [box.x + box.width * fx, box.y + box.height * fy];
}

async function tap(page, fx, fy) {
  await page.mouse.click(...(await canvasPoint(page, fx, fy)));
}

async function drag(page, from, to, release = true) {
  await page.mouse.move(...(await canvasPoint(page, ...from)));
  await page.mouse.down();
  await page.mouse.move(...(await canvasPoint(page, ...to)), { steps: 6 });
  if (release) await page.mouse.up();
}

const keys = async (page, list, gap = 90) => {
  for (const key of list) {
    await page.keyboard.press(key);
    await sleep(gap);
  }
};

const cell = (page, i, board = 0) => page.locator('.board').nth(board).locator('.cell').nth(i).click();

const clickAll = async (page, list, gap = 120, board = 0) => {
  for (const i of list) {
    await cell(page, i, board);
    await sleep(gap);
  }
};

const button = (page, name) => page.locator('.dom-game').getByRole('button', { name, exact: true }).first().click();

// Recipes run before the picture is taken. Canvas games by default just run.
const RECIPES = {
  snake: async (p) => sleep(900),
  breakout: async (p) => {
    await keys(p, ['Space']);
    await sleep(1400);
  },
  asteroids: async (p) => {
    await sleep(2100);
    await tap(p, 0.8, 0.2);
    await sleep(150);
  },
  caveflyer: async (p) => {
    for (let i = 0; i < 6; i++) {
      await p.keyboard.down('Space');
      await sleep(150);
      await p.keyboard.up('Space');
      await sleep(190);
    }
  },
  flappy: async (p) => {
    for (let i = 0; i < 6; i++) {
      await p.keyboard.press('Space');
      await sleep(330);
    }
  },
  citydefender: async (p) => {
    await sleep(2200);
    await tap(p, 0.3, 0.35);
    await tap(p, 0.7, 0.3);
    await sleep(450);
  },
  minigolf: async (p) => drag(p, [0.15, 0.5], [0.06, 0.62], false),
  basketball: async (p) => drag(p, [0.22, 0.75], [0.14, 0.9], false),
  archery: async (p) => drag(p, [0.2, 0.55], [0.08, 0.6], false),
  bowling: async (p) => {
    await drag(p, [0.5, 0.85], [0.5, 0.98]);
    await sleep(650);
  },
  pool: async (p) => drag(p, [0.25, 0.5], [0.08, 0.5], false),
  artillery: async (p) => drag(p, [0.12, 0.66], [0.3, 0.42], false),
  castlecrash: async (p) => drag(p, [0.16, 0.66], [0.07, 0.78], false),
  shuffleboard: async (p) => {
    await drag(p, [0.5, 0.88], [0.5, 0.99]);
    await sleep(900);
  },
  penalty: async (p) => {
    await sleep(300);
    await tap(p, 0.3, 0.3);
    await sleep(220);
  },
  airhockey: async (p) => {
    await drag(p, [0.5, 0.85], [0.45, 0.55], false);
    await sleep(400);
  },
  sprint: async (p) => {
    await sleep(2500);
    for (let i = 0; i < 12; i++) await keys(p, ['ArrowLeft', 'ArrowRight'], 40);
  },
  tetris: async (p) => {
    for (const moves of [['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft'], [], ['ArrowRight', 'ArrowRight', 'ArrowRight'], ['ArrowUp', 'ArrowLeft'], ['ArrowRight']]) {
      await keys(p, [...moves, 'Space'], 40);
    }
    await sleep(500);
  },
  invaders: async (p) => {
    await p.keyboard.down('Space');
    await sleep(1300);
    await p.keyboard.up('Space');
  },
  skyace: async (p) => sleep(3500),
  tanks: async (p) => {
    await tap(p, 0.8, 0.3);
    await sleep(900);
  },
  knife: async (p) => {
    for (let i = 0; i < 4; i++) {
      await p.keyboard.press('Space');
      await sleep(420);
    }
  },
  stacker: async (p) => {
    for (let i = 0; i < 5; i++) {
      await sleep(330);
      await p.keyboard.press('Space');
    }
  },
  bubbles: async (p) => {
    await p.mouse.move(...(await canvasPoint(p, 0.3, 0.4)));
    await sleep(400);
  },
  muncher: async (p) => {
    await keys(p, ['ArrowLeft']);
    await sleep(2200);
  },
  slicer: async (p) => {
    await sleep(1300);
    await drag(p, [0.1, 0.7], [0.9, 0.45], false);
  },
  balloons: async (p) => sleep(3000),
  catcher: async (p) => sleep(2600),
  meteors: async (p) => sleep(2600),
  pianotiles: async (p) => sleep(500),
  lightcycles: async (p) => {
    await sleep(1100);
    await keys(p, ['ArrowUp']);
    await sleep(700);
    await keys(p, ['ArrowRight']);
    await sleep(500);
  },
  centipede: async (p) => sleep(2000),
  bombmaze: async (p) => {
    await keys(p, ['Space', 'ArrowRight']);
    await sleep(600);
  },
  fishing: async (p) => sleep(1800),
  dotsboxes: async (p) => {
    for (const [x, y] of [[0.3, 0.17], [0.5, 0.36], [0.72, 0.55], [0.3, 0.74], [0.08, 0.27], [0.5, 0.93]]) {
      await tap(p, x, y);
      await sleep(700);
    }
  },
  flow: async (p) => sleep(200),
  unblock: async (p) => sleep(200),

  2048: async (p) => keys(p, ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'], 40),
  minesweeper: async (p) => cell(p, 55),
  lightsout: async (p) => clickAll(p, [6, 18]),
  hanoi: async (p) => {
    const peg = (i) => p.locator('.peg').nth(i).click();
    await peg(0);
    await peg(2);
    await peg(0);
    await peg(1);
  },
  codebreaker: async (p) => {
    for (const set of [[1, 2, 3, 4], [5, 6, 1, 2]]) {
      for (const n of set) await button(p, `Colour ${n}`);
      await button(p, 'Submit');
    }
  },
  flood: async (p) => {
    for (const n of [2, 3, 4, 5, 1]) await button(p, `Colour ${n}`);
  },
  nonogram: async (p) => clickAll(p, [11, 12, 13, 20, 22, 31, 39, 40, 41, 50], 30),
  watersort: async (p) => p.locator('.tube').nth(0).click(),
  wordsearch: async (p) => cell(p, 24),
  blockfit: async (p) => clickAll(p, [0, 18, 45]),
  dropmerge: async (p) => clickAll(p, [30, 31, 32, 33, 34, 30, 32, 31], 40),
  pegs: async (p) => cell(p, 10),
  tictactoe: async (p) => {
    await cell(p, 4);
    await sleep(500);
    await cell(p, 0).catch(() => {});
    await sleep(500);
  },
  connect4: async (p) => {
    for (const col of [3, 2, 4, 3]) {
      await cell(p, col);
      await sleep(900);
    }
  },
  reversi: async (p) => {
    for (let i = 0; i < 4; i++) {
      await p.locator('.cell.hint').first().click();
      await sleep(900);
    }
  },
  checkers: async (p) => {
    await cell(p, 42);
    await cell(p, 35);
    await sleep(1200);
    await cell(p, 46);
  },
  gomoku: async (p) => {
    for (const i of [84, 85, 71, 98]) {
      await cell(p, i).catch(() => {});
      await sleep(500);
    }
  },
  chess: async (p) => {
    for (const [from, to] of [[52, 36], [62, 45], [61, 34]]) {
      await cell(p, from);
      await cell(p, to);
      await sleep(1600);
    }
  },
  ultimate: async (p) => {
    for (let i = 0; i < 4; i++) {
      await p.locator('.cell.hint-soft').nth(i * 2 + 1).click();
      await sleep(800);
    }
  },
  mancala: async (p) => {
    await p.locator('.pit').nth(2).click();
    await sleep(500);
  },
  battleship: async (p) => {
    for (const i of [23, 45, 67]) {
      await cell(p, i);
      await sleep(800);
    }
  },
  memory: async (p) => clickAll(p, [0, 7]),
  simon: async (p) => sleep(820),
  reaction: async (p) => p.locator('.big-panel').click(),
  typing: async (p) => {
    const text = await p.locator('.passage').textContent();
    await p.locator('.text-input').pressSequentially(text.slice(0, 34));
  },
  mathsprint: async (p) => sleep(100),
  stroop: async (p) => sleep(100),
  numbermemory: async (p) => sleep(100),
  visualmemory: async (p) => sleep(100),
  chimp: async (p) => sleep(100),
  schulte: async (p) => {
    for (const n of [1, 2, 3]) await button(p, String(n));
  },
  hangman: async (p) => keys(p, ['e', 'a', 'r', 's', 't'], 40),
  wordguess: async (p) => {
    for (const word of ['crane', 'pilot']) await keys(p, [...word, 'Enter'], 30);
  },
  wordrain: async (p) => sleep(6500),
  capitals: async (p) => sleep(100),
  timestop: async (p) => button(p, 'Start').then(() => sleep(1800)),
  arrowrush: async (p) => sleep(100),
  aimtrainer: async (p) => sleep(200),
};

// ---- Pictures ---------------------------------------------------------
const CLOSE_UP = ['.board', '.holder', '.mancala', '.hanoi', '.tubes', '.nim', '.simon', '.sky', '.big-panel']
  .map((name) => `.dom-game > ${name}`)
  .join(', ');
// These need the text around the board to make sense.
const WHOLE = new Set(['hangman', 'codebreaker', 'wordguess']);

async function snapshot(page, isCanvas, id) {
  if (isCanvas) return page.evaluate(() => document.querySelector('canvas.game-canvas').toDataURL());
  const close = page.locator(CLOSE_UP).first();
  const subject = !WHOLE.has(id) && (await close.count()) ? close : page.locator('.dom-game');
  const png = await subject.screenshot({ animations: 'disabled' });
  return `data:image/png;base64,${png.toString('base64')}`;
}

// Fits the picture into a w×h frame; blurs a copy behind it when shapes differ.
function compose(page, source, w, h, isCanvas) {
  return page.evaluate(
    async ({ source, w, h, isCanvas }) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const c = canvas.getContext('2d');
      const shape = image.width / image.height / (w / h);
      const cover = Math.max(w / image.width, h / image.height);
      const contain = Math.min(w / image.width, h / image.height);
      const draw = (scale) =>
        c.drawImage(image, (w - image.width * scale) / 2, (h - image.height * scale) / 2, image.width * scale, image.height * scale);
      if (isCanvas && shape > 0.93 && shape < 1.08) {
        draw(cover);
      } else {
        c.fillStyle = '#0b1220';
        c.fillRect(0, 0, w, h);
        c.filter = 'blur(18px) saturate(1.6)';
        c.globalAlpha = 0.55;
        draw(cover * 1.15);
        c.filter = 'none';
        c.globalAlpha = 1;
        draw(contain * 0.94);
      }
      return canvas.toDataURL('image/webp', 0.82);
    },
    { source, w, h, isCanvas },
  );
}

const save = (file, dataUrl) => writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));

// Mash keys, clicks and drags to shake out crashes.
async function mash(page, isCanvas) {
  const all = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'a', 'e', '1', '2', 'Backspace'];
  for (let i = 0; i < 25; i++) {
    const r = Math.random();
    if (isCanvas) {
      if (r < 0.4) await page.keyboard.press(all[Math.floor(Math.random() * all.length)]);
      else if (r < 0.7) await tap(page, Math.random(), Math.random());
      else await drag(page, [Math.random(), Math.random()], [Math.random(), Math.random()]);
    } else {
      const targets = page.locator('.dom-game button:visible:enabled');
      const count = await targets.count();
      if (count && r < 0.8) {
        await targets.nth(Math.floor(Math.random() * count)).click({ timeout: 500, force: true }).catch(() => {});
      } else {
        await page.keyboard.press(all[Math.floor(Math.random() * all.length)]);
      }
    }
    await sleep(25);
  }
}

// ---- Main -------------------------------------------------------------
const wanted = process.argv.slice(2);
const queue = GAMES.filter((game) => !wanted.length || wanted.includes(game.id));
const problems = [];
const total = queue.length;
let done = 0;

const browser = await chromium.launch();

async function worker() {
  const context = await browser.newContext({ viewport: { width: 1000, height: 1100 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  let current = 'startup';
  page.on('pageerror', (error) => problems.push(`${current}: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`${current}: ${message.text()}`);
  });
  await page.goto(BASE);
  for (let game = queue.shift(); game; game = queue.shift()) {
    current = game.id;
    try {
      // A fresh load each time, so one game cannot affect the next picture.
      await page.goto('about:blank');
      await page.goto(`${BASE}#/game/${game.id}`);
      await page.locator('.stage canvas.game-canvas, .stage .dom-game').first().waitFor();
      const isCanvas = (await page.locator('canvas.game-canvas').count()) > 0;
      // The "More like this" row must not push the game out of view.
      await page.locator('.stage').scrollIntoViewIfNeeded();
      const play = page.locator('.overlay:not(.hidden) .btn.primary');
      if (isCanvas && (await play.count())) await play.click();
      if (RECIPES[game.id]) await RECIPES[game.id](page);
      else await sleep(1200);
      const source = await snapshot(page, isCanvas, game.id);
      save(`public/thumbs/${game.id}.webp`, await compose(page, source, 400, 300, isCanvas));
      if (FEATURED.has(game.id)) save(`public/thumbs/hero/${game.id}.webp`, await compose(page, source, 960, 720, isCanvas));
      await page.mouse.up();
      await mash(page, isCanvas);
      await page.getByRole('button', { name: 'Restart' }).click();
      await mash(page, isCanvas);
      // Leaving the game must clean up without errors.
      await page.locator('a.back').click();
      await page.locator('.hero').waitFor();
      await sleep(150);
    } catch (error) {
      problems.push(`${game.id}: ${error.message.split('\n')[0]}`);
      await page.mouse.up().catch(() => {});
    }
    if (++done % 10 === 0) console.log(`${done}/${total}`);
  }
  await context.close();
}

await Promise.all(Array.from({ length: WORKERS }, worker));
await browser.close();

console.log(`Checked ${total} games, ${problems.length} problem(s).`);
for (const problem of [...new Set(problems)].slice(0, 60)) console.log(' -', problem);
process.exit(problems.length ? 1 : 0);
