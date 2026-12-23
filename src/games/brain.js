import { rand, randInt, pick, range, shuffle, dist, rect, circle, text, PAL } from '../engine/util.js';
import { WORDS, FIVE, CAPITALS } from '../engine/words.js';

// A countdown in seconds; calls done() when it reaches zero.
function countdown(g, seconds, done) {
  let left = seconds;
  g.info(`Time ${left}s`);
  const id = g.every(1000, () => {
    g.info(`Time ${--left}s`);
    if (left <= 0) {
      clearInterval(id);
      done();
    }
  });
}

// A text box that reports Enter presses (and optionally every change).
function textBox(g, { submit, change, numeric = false }) {
  const input = g.el('input', 'text-input');
  input.autocomplete = 'off';
  input.autocapitalize = 'off';
  input.spellcheck = false;
  if (numeric) input.inputMode = 'numeric';
  input.setAttribute('aria-label', 'Your answer');
  g.on(input, 'keydown', (e) => {
    if (e.key === 'Enter' && submit) {
      const value = input.value.trim().toLowerCase();
      input.value = '';
      submit(value);
    }
  });
  if (change) g.on(input, 'input', () => change(input.value, input));
  g.after(50, () => input.focus({ preventScroll: true }));
  return input;
}

function keyboard(g, press, extra = []) {
  const wrap = g.el('div', 'keyboard');
  const keys = new Map();
  for (const row of ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']) {
    const line = g.el('div', 'key-row', wrap);
    for (const ch of row) keys.set(ch, g.btn(ch.toUpperCase(), () => press(ch), line, 'key'));
  }
  const last = g.el('div', 'key-row', wrap);
  for (const [label, value] of extra) g.btn(label, () => press(value), last, 'key wide');
  return keys;
}

const simon = {
  label: 'Round',
  dom(g) {
    const COLORS = ['#22c55e', '#ef4444', '#eab308', '#3b82f6'];
    const order = [];
    let step = 0;
    let listening = false;
    const wrap = g.el('div', 'simon');
    const flash = (i) => {
      pads[i].classList.add('lit');
      g.sfx(['move', 'pop', 'jump', 'hit'][i]);
      // Not g.after: the pad must go dark even if this press ends the game.
      setTimeout(() => pads[i].classList.remove('lit'), 320);
    };
    const pads = COLORS.map((color, i) => {
      const b = g.el('button', 'simon-pad', wrap);
      b.style.background = color;
      b.setAttribute('aria-label', `Pad ${i + 1}`);
      g.on(b, 'click', () => {
        if (!listening || g.isOver) return;
        flash(i);
        if (order[step] !== i) {
          g.over(`You reached round ${order.length}.`);
        } else if (++step === order.length) {
          listening = false;
          g.set(order.length);
          g.after(800, next);
        }
      });
      return b;
    });
    const next = () => {
      order.push(randInt(0, 3));
      step = 0;
      g.status('Watch…');
      order.forEach((pad, k) => g.after(550 * k, () => flash(pad)));
      g.after(550 * order.length, () => {
        listening = true;
        g.status('Your turn');
      });
    };
    g.set(0);
    g.after(700, next);
  },
};

const reaction = {
  lowerBetter: true,
  label: 'Average',
  format: (v) => `${v} ms`,
  dom(g) {
    const times = [];
    let phase = 'idle';
    let start = 0;
    let timer = 0;
    const panel = g.el('button', 'big-panel', g.root, 'Click to start');
    const set = (color, label) => {
      panel.style.background = color;
      panel.textContent = label;
    };
    g.on(panel, 'pointerdown', () => {
      if (g.isOver) return;
      if (phase === 'idle') {
        phase = 'wait';
        set('#b91c1c', 'Wait for green…');
        timer = g.after(rand(1200, 3500), () => {
          phase = 'go';
          start = performance.now();
          set('#16a34a', 'CLICK!');
        });
      } else if (phase === 'wait') {
        clearTimeout(timer);
        phase = 'idle';
        set('#1d4ed8', 'Too soon! Click to retry');
      } else {
        const ms = Math.round(performance.now() - start);
        times.push(ms);
        phase = 'idle';
        set('#1d4ed8', `${ms} ms. Click to continue`);
        g.sfx('score');
        const average = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
        g.status(`Attempt ${times.length} of 5`);
        if (times.length === 5) g.win(`Your average is ${average} ms.`, { score: average, title: 'Done!' });
      }
    });
    g.status('Five attempts. Fastest reflexes win.');
    set('#1d4ed8', 'Click to start');
  },
};

const typing = {
  label: 'WPM',
  dom(g) {
    const passage = shuffle(WORDS.slice()).slice(0, 25).join(' ');
    let start = 0;
    const display = g.el('p', 'passage');
    const spans = [...passage].map((ch) => g.el('span', '', display, ch));
    textBox(g, {
      change: (value, input) => {
        start ||= performance.now();
        let correct = 0;
        spans.forEach((span, i) => {
          span.className = i < value.length ? (value[i].toLowerCase() === passage[i] ? 'ok' : 'no') : i === value.length ? 'next' : '';
          if (i < value.length && value[i].toLowerCase() === passage[i]) correct++;
        });
        const minutes = Math.max(1 / 60, (performance.now() - start) / 60000);
        const wpm = Math.round(correct / 5 / minutes);
        g.set(wpm);
        if (value.length >= passage.length) {
          input.disabled = true;
          const accuracy = Math.round((correct / passage.length) * 100);
          g.win(`${wpm} words per minute with ${accuracy}% accuracy.`, { title: 'Finished!' });
        }
      },
    });
    g.status('Type the words above. The clock starts with your first letter.');
  },
};

const mathsprint = {
  dom(g) {
    let answer = 0;
    const question = g.el('div', 'huge');
    const ask = () => {
      const level = 1 + Math.floor(g.score / 6);
      const op = pick(['+', '−', '×', level > 2 ? '÷' : '+']);
      let a = randInt(2, 8 + level * 6);
      let b = randInt(2, 8 + level * 4);
      if (op === '×') [a, b] = [randInt(2, 6 + level), randInt(2, 9)];
      if (op === '−' && b > a) [a, b] = [b, a];
      if (op === '÷') {
        b = randInt(2, 9);
        a = b * randInt(2, 10);
      }
      answer = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
      question.textContent = `${a} ${op} ${b}`;
    };
    const input = textBox(g, {
      numeric: true,
      change: (value) => check(value),
    });
    const check = (value) => {
      if (value.trim() !== String(answer)) return;
      input.value = '';
      g.add(1);
      g.sfx('score');
      ask();
    };
    const pad = g.el('div', 'numpad');
    for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'Skip']) {
      g.btn(key, () => {
        if (key === '⌫') input.value = input.value.slice(0, -1);
        else if (key === 'Skip') {
          input.value = '';
          ask();
        } else input.value += key;
        check(input.value);
      }, pad);
    }
    g.set(0);
    ask();
    countdown(g, 60, () => g.win(`You solved ${g.score} sums.`, { title: "Time's up!" }));
  },
};

const aimtrainer = {
  lowerBetter: true,
  label: 'Time',
  format: (v) => `${v.toFixed(2)}s`,
  canvas(g) {
    const TOTAL = 30;
    let hits = 0;
    let misses = 0;
    let t = 0;
    let target = { x: 240, y: 180 };
    return {
      down(x, y) {
        if (dist(x, y, target.x, target.y) > 26) {
          misses++;
          t += 30;
          g.sfx('hit');
          return;
        }
        hits++;
        g.sfx('pop');
        g.burst(target.x, target.y, '#f87171', 14);
        target = { x: rand(30, 450), y: rand(40, 330) };
        if (hits === TOTAL) g.win(`${(t / 60).toFixed(2)} seconds with ${misses} miss(es).`, { score: t / 60 });
      },
      update() {
        if (hits) t++;
        g.info(`Hits ${hits}/${TOTAL} · ${(t / 60).toFixed(1)}s`);
      },
      draw(c) {
        rect(c, 0, 0, 480, 360, '#111827');
        for (let x = 0; x < 480; x += 40) rect(c, x, 0, 1, 360, '#1f2937');
        for (let y = 0; y < 360; y += 40) rect(c, 0, y, 480, 1, '#1f2937');
        [[26, '#ef4444'], [18, '#f8fafc'], [10, '#ef4444']].forEach(([r, color]) => circle(c, target.x, target.y, r, color));
        if (!hits) text(c, 'Hit 30 targets. A miss costs half a second.', 240, 18, 14, '#9ca3af');
      },
    };
  },
};

const stroop = {
  dom(g) {
    const NAMES = ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE'];
    const INKS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7'];
    let ink = 0;
    const word = g.el('div', 'huge');
    const ask = () => {
      ink = randInt(0, 4);
      const name = Math.random() < 0.25 ? ink : (ink + randInt(1, 4)) % 5;
      word.textContent = NAMES[name];
      word.style.color = INKS[ink];
    };
    const row = g.el('div', 'row wrap');
    NAMES.forEach((name, i) => {
      g.btn(name, () => {
        if (i === ink) {
          g.add(1);
          g.sfx('score');
        } else {
          g.set(Math.max(0, g.score - 1));
          g.sfx('hit');
        }
        ask();
      }, row);
    });
    g.status('Pick the colour of the ink, not what the word says.');
    g.set(0);
    ask();
    countdown(g, 45, () => g.win(`You scored ${g.score}.`, { title: "Time's up!" }));
  },
};

const numbermemory = {
  label: 'Digits',
  dom(g) {
    let digits = 2;
    let secret = '';
    const show = g.el('div', 'huge');
    const input = textBox(g, {
      numeric: true,
      submit: (value) => {
        if (input.readOnly) return;
        if (value !== secret) {
          show.textContent = secret;
          g.over(`You remembered ${digits - 1} digits.`);
          return;
        }
        g.set(digits);
        g.sfx('score');
        digits++;
        next();
      },
    });
    const next = () => {
      secret = String(randInt(1, 9)) + range(digits - 1).map(() => randInt(0, 9)).join('');
      show.textContent = secret;
      input.readOnly = true;
      g.status('Memorise the number…');
      g.after(900 + digits * 400, () => {
        show.textContent = '?';
        input.readOnly = false;
        input.value = '';
        input.focus({ preventScroll: true });
        g.status('Type it and press Enter');
      });
    };
    next();
  },
};

const chimp = {
  label: 'Numbers',
  dom(g) {
    let count = 4;
    let strikes = 0;
    let spots = new Map();
    let expect = 1;
    const { cells } = g.grid(8, 5, {
      size: 52,
      gap: 6,
      click: (i) => {
        if (!spots.has(i)) return;
        if (spots.get(i) !== expect) {
          g.sfx('hit');
          if (++strikes === 3) return g.over(`You reached ${count} numbers.`);
          return next();
        }
        spots.delete(i);
        expect++;
        g.sfx('pop');
        if (!spots.size) {
          g.set(count);
          count++;
          return next();
        }
        render();
      },
    });
    function render() {
      cells.forEach((cell, i) => {
        const n = spots.get(i);
        cell.style.visibility = n ? 'visible' : 'hidden';
        cell.textContent = n && expect === 1 ? n : '';
        cell.style.background = expect === 1 ? '' : '#e2e8f0';
      });
      g.status(`${count} numbers · Strikes ${strikes}/3`);
    }
    function next() {
      expect = 1;
      spots = new Map(shuffle(range(40)).slice(0, count).map((cell, k) => [cell, k + 1]));
      render();
    }
    next();
  },
};

const visualmemory = {
  label: 'Level',
  dom(g) {
    let level = 1;
    let lives = 3;
    let target = new Set();
    let chosen = new Set();
    let showing = true;
    let size = 3;
    let view;
    const holder = g.el('div', 'holder');
    const render = () => {
      view.cells.forEach((cell, i) => {
        const on = (showing && target.has(i)) || chosen.has(i);
        cell.style.background = on ? (chosen.has(i) && !target.has(i) ? '#ef4444' : '#f8fafc') : '';
      });
      g.status(`Level ${level} · Lives ${lives}`);
    };
    const next = () => {
      size = Math.min(7, 3 + Math.floor(level / 3));
      holder.innerHTML = '';
      view = g.grid(size, size, { size: 62, gap: 8, click: pickCell });
      holder.append(view.el);
      target = new Set(shuffle(range(size * size)).slice(0, level + 2));
      chosen = new Set();
      showing = true;
      render();
      g.after(1200, () => {
        showing = false;
        render();
      });
    };
    const pickCell = (i) => {
      if (showing || chosen.has(i)) return;
      chosen.add(i);
      const good = target.has(i);
      g.sfx(good ? 'pop' : 'hit');
      render();
      if (!good && --lives === 0) return g.over(`You reached level ${level}.`);
      if ([...target].every((t) => chosen.has(t))) {
        g.set(level);
        level++;
        showing = true;
        g.after(600, next);
      }
    };
    g.set(0);
    next();
  },
};

const oddcolor = {
  dom(g) {
    let odd = 0;
    let view;
    const holder = g.el('div', 'holder');
    const next = () => {
      const size = Math.min(8, 2 + Math.floor((g.score + 2) / 3));
      const hue = randInt(0, 359);
      const diff = Math.max(5, 30 - g.score);
      odd = randInt(0, size * size - 1);
      holder.innerHTML = '';
      view = g.grid(size, size, {
        size: 300 / size,
        gap: 6,
        click: (i) => {
          if (i === odd) {
            g.add(1);
            g.sfx('score');
            next();
          } else {
            view.cells[odd].style.outline = '4px solid #fff';
            g.over(`You spotted ${g.score}.`);
          }
        },
      });
      holder.append(view.el);
      view.cells.forEach((cell, i) => (cell.style.background = `hsl(${hue} 65% ${i === odd ? 52 + diff * 0.6 : 52}%)`));
    };
    g.status('Click the tile that is a different shade.');
    g.set(0);
    next();
    countdown(g, 45, () => g.win(`You spotted ${g.score}.`, { title: "Time's up!" }));
  },
};

const schulte = {
  lowerBetter: true,
  label: 'Time',
  format: (v) => `${v.toFixed(1)}s`,
  dom(g) {
    const numbers = shuffle(range(25).map((i) => i + 1));
    let expect = 1;
    let start = 0;
    const { cells } = g.grid(5, 5, {
      size: 64,
      gap: 6,
      click: (i) => {
        if (numbers[i] !== expect) return g.sfx('hit');
        start ||= performance.now();
        cells[i].classList.add('found');
        g.sfx('pop');
        if (expect++ === 25) {
          const seconds = (performance.now() - start) / 1000;
          g.win(`Finished in ${seconds.toFixed(1)} seconds.`, { score: seconds });
        } else {
          g.status(`Find ${expect}`);
        }
      },
    });
    cells.forEach((cell, i) => (cell.textContent = numbers[i]));
    g.status('Find 1');
    g.every(100, () => start && g.info(`${((performance.now() - start) / 1000).toFixed(1)}s`));
  },
};

const hangman = {
  label: 'Words',
  dom(g) {
    let word = '';
    let guessed = new Set();
    let lives = 7;
    const balloons = g.el('div', 'huge small-huge');
    const slots = g.el('div', 'letter-slots');
    const render = () => {
      balloons.textContent = '🎈'.repeat(lives) || '💨';
      slots.textContent = [...word].map((ch) => (guessed.has(ch) || !lives ? ch : '_')).join(' ').toUpperCase();
      keys.forEach((key, ch) => (key.disabled = guessed.has(ch)));
      g.status(`Balloons left: ${lives}`);
    };
    const next = () => {
      word = pick(WORDS.filter((w) => w.length >= 5));
      guessed = new Set();
      lives = 7;
      render();
    };
    let pause = false;
    const press = (ch) => {
      if (pause || g.isOver || guessed.has(ch) || !/^[a-z]$/.test(ch)) return;
      guessed.add(ch);
      if (word.includes(ch)) g.sfx('pop');
      else {
        lives--;
        g.sfx('hit');
      }
      render();
      if (!lives) g.over(`The word was “${word.toUpperCase()}”.`);
      else if ([...word].every((c) => guessed.has(c))) {
        g.add(1);
        g.sfx('score');
        pause = true;
        g.after(1100, () => {
          pause = false;
          next();
        });
      }
    };
    const keys = keyboard(g, press);
    g.onKey(press);
    g.set(0);
    next();
  },
};

const wordguess = {
  dom(g) {
    const answer = pick(FIVE);
    let row = 0;
    let current = '';
    const { cells } = g.grid(5, 6, { size: 50, gap: 6, cls: 'letters' });
    // Green: right place. Yellow: in the word elsewhere.
    const grade = (guess) => {
      const left = [...answer].filter((ch, i) => guess[i] !== ch);
      return [...guess].map((ch, i) => {
        if (answer[i] === ch) return 'green';
        const at = left.indexOf(ch);
        if (at < 0) return 'grey';
        left.splice(at, 1);
        return 'yellow';
      });
    };
    const COLOR = { green: '#16a34a', yellow: '#ca8a04', grey: '#475569' };
    const paint = () => {
      for (let i = 0; i < 5; i++) cells[row * 5 + i].textContent = (current[i] || '').toUpperCase();
    };
    const press = (k) => {
      if (g.isOver) return;
      if (k === 'Backspace') current = current.slice(0, -1);
      else if (k === 'Enter') {
        if (current.length < 5) return g.status('Type all five letters first.');
        const marks = grade(current);
        marks.forEach((mark, i) => {
          cells[row * 5 + i].style.background = COLOR[mark];
          const key = keys.get(current[i]);
          if (mark === 'green' || !key.dataset.mark) {
            key.dataset.mark = mark;
            key.style.background = COLOR[mark];
          } else if (mark === 'yellow' && key.dataset.mark === 'grey') {
            key.dataset.mark = mark;
            key.style.background = COLOR[mark];
          }
        });
        g.sfx('pop');
        if (current === answer) return g.win(`You found it in ${row + 1}.`, { score: (6 - row) * 100 });
        current = '';
        if (++row === 6) return g.over(`The word was “${answer.toUpperCase()}”.`);
        g.status(`${6 - row} tries left`);
        return;
      } else if (/^[a-z]$/.test(k) && current.length < 5) current += k;
      paint();
    };
    const keys = keyboard(g, press, [['⌫', 'Backspace'], ['Enter', 'Enter']]);
    g.onKey((k, e) => {
      if (k === 'Enter') e.preventDefault();
      press(k);
    });
    g.status('Guess the five-letter word.');
  },
};

const anagram = {
  dom(g) {
    let word = '';
    const show = g.el('div', 'huge');
    const next = () => {
      word = pick(WORDS.filter((w) => w.length >= 4 && w.length <= 7));
      let mixed = word;
      while (mixed === word) mixed = shuffle([...word]).join('');
      show.textContent = mixed.toUpperCase();
    };
    textBox(g, {
      submit: (value) => {
        // Any listed word with the same letters counts.
        const key = (w) => [...w].sort().join('');
        if (value === word || (WORDS.includes(value) && key(value) === key(word))) {
          g.add(1);
          g.sfx('score');
          g.status('Correct!');
          next();
        } else {
          g.sfx('hit');
          g.status('Not quite, try again.');
        }
      },
    });
    g.btn('Skip', () => {
      g.status(`That was ${word.toUpperCase()}.`);
      next();
    });
    g.status('Unscramble the letters and press Enter.');
    g.set(0);
    next();
    countdown(g, 90, () => g.win(`You solved ${g.score} words.`, { title: "Time's up!" }));
  },
};

const wordrain = {
  dom(g) {
    const sky = g.el('div', 'sky');
    let falling = [];
    let lives = 3;
    let ticks = 0;
    const input = textBox(g, {
      change: (value) => {
        const typed = value.trim().toLowerCase();
        const hit = falling.find((f) => f.word === typed);
        if (!hit) return;
        hit.node.remove();
        falling = falling.filter((f) => f !== hit);
        input.value = '';
        g.add(hit.word.length);
        g.sfx('score');
      },
    });
    g.every(60, () => {
      if (ticks++ % Math.max(18, 40 - Math.floor(g.score / 8)) === 0) {
        const word = pick(WORDS.filter((w) => !falling.some((f) => f.word === w)));
        const node = g.el('span', 'drop', sky, word);
        node.style.left = `${randInt(2, 72)}%`;
        falling.push({ word, node, y: 0 });
      }
      for (const f of falling) {
        f.y += 0.55 + g.score * 0.006;
        f.node.style.top = `${f.y}%`;
        if (f.y > 92) {
          f.node.remove();
          f.gone = true;
          lives--;
          g.sfx('hit');
        }
      }
      falling = falling.filter((f) => !f.gone);
      g.info(`Lives ${Math.max(0, lives)}`);
      if (lives <= 0) g.over(`Your score is ${g.score}.`);
    });
    g.status('Type each word before it lands.');
    g.set(0);
  },
};

const capitals = {
  dom(g) {
    const questions = shuffle(CAPITALS.slice()).slice(0, 10);
    let at = 0;
    let locked = false;
    const prompt = g.el('div', 'huge small-huge');
    const options = g.el('div', 'options');
    const ask = () => {
      const [country, capital] = questions[at];
      prompt.textContent = country;
      options.innerHTML = '';
      locked = false;
      const others = shuffle(CAPITALS.filter(([, c]) => c !== capital)).slice(0, 3).map(([, c]) => c);
      for (const name of shuffle([capital, ...others])) {
        g.btn(name, (b) => {
          if (locked) return;
          locked = true;
          if (name === capital) {
            b.classList.add('good');
            g.add(1);
            g.sfx('score');
          } else {
            b.classList.add('bad');
            [...options.children].find((o) => o.textContent === capital).classList.add('good');
            g.sfx('hit');
          }
          g.after(900, () => {
            if (++at === questions.length) g.win(`${g.score} of ${questions.length} correct.`, { title: 'Quiz complete' });
            else ask();
          });
        }, options);
      }
      g.status(`Question ${at + 1} of ${questions.length}: what is the capital?`);
    };
    g.set(0);
    ask();
  },
};

const timestop = {
  lowerBetter: true,
  label: 'Off by',
  format: (v) => `${v.toFixed(2)}s`,
  dom(g) {
    let start = 0;
    let done = false;
    const clock = g.el('div', 'huge', g.root, '0.00');
    const button = g.btn('Start', () => {
      if (done) return;
      if (!start) {
        start = performance.now();
        button.textContent = 'Stop';
        g.every(30, () => {
          const t = (performance.now() - start) / 1000;
          // The display hides after three seconds: count in your head.
          clock.textContent = t < 3 ? t.toFixed(2) : '??.??';
          if (t > 30) finish();
        });
      } else {
        finish();
      }
    }, g.root, 'primary big');
    const finish = () => {
      if (done) return;
      done = true;
      const t = (performance.now() - start) / 1000;
      const off = Math.abs(t - 10);
      clock.textContent = t.toFixed(2);
      if (off < 0.25) g.win(`${t.toFixed(2)}s. Superb timing!`, { score: off });
      else g.over(`${t.toFixed(2)}s, off by ${off.toFixed(2)}s.`, { score: off, title: 'Stopped' });
    };
    g.status('Press Start, then stop at exactly 10 seconds.');
  },
};

const arrowrush = {
  dom(g) {
    const ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };
    const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
    let want = 'up';
    const arrow = g.el('div', 'huge giant');
    const ask = () => {
      const dir = pick(Object.keys(ARROWS));
      const flip = g.score > 4 && Math.random() < 0.4;
      want = flip ? OPPOSITE[dir] : dir;
      arrow.textContent = ARROWS[dir];
      arrow.style.color = flip ? '#f87171' : '#60a5fa';
    };
    const press = (dir) => {
      if (g.isOver) return;
      if (dir === want) {
        g.add(1);
        g.sfx('pop');
      } else {
        g.set(Math.max(0, g.score - 2));
        g.sfx('hit');
      }
      ask();
    };
    const row = g.el('div', 'row');
    for (const dir of ['left', 'up', 'down', 'right']) g.btn(ARROWS[dir], () => press(dir), row, 'big');
    g.onKey((k, e) => {
      if (!k.startsWith('Arrow')) return;
      e.preventDefault();
      press(k.slice(5).toLowerCase());
    });
    g.status('Blue: press the same way. Red: press the opposite way.');
    g.set(0);
    ask();
    countdown(g, 30, () => g.win(`You scored ${g.score}.`, { title: "Time's up!" }));
  },
};

export default { simon, reaction, typing, mathsprint, aimtrainer, stroop, numbermemory, chimp, visualmemory, oddcolor, schulte, hangman, wordguess, anagram, wordrain, capitals, timestop, arrowrush };
