// Small helpers shared by the games.

export function button(label, onClick) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'btn';
  el.textContent = label;
  el.addEventListener('click', onClick);
  return el;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
