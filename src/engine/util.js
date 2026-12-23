// Shared helpers: DOM, random numbers and canvas drawing.

export function el(tag, cls = '', parent = null, text = null) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== null) node.textContent = text;
  if (tag === 'button') node.type = 'button';
  if (parent) parent.append(node);
  return node;
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const range = (n) => Array.from({ length: n }, (_, i) => i);

export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const PAL = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a78bfa', '#f472b6', '#2dd4bf'];

export function rect(c, x, y, w, h, color, r = 0) {
  c.fillStyle = color;
  if (r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  } else {
    c.fillRect(x, y, w, h);
  }
}

export function circle(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  c.fill();
}

export function line(c, x1, y1, x2, y2, color, width = 2) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

export function text(c, str, x, y, size = 16, color = '#fff', align = 'center') {
  c.fillStyle = color;
  c.font = `700 ${size}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
}

export function emoji(c, ch, x, y, size) {
  c.font = `${size}px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#fff';
  c.fillText(ch, x, y);
}

export function bg(c, w, h, top, bottom = top) {
  const grad = c.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
}
