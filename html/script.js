// 照片墙：从 Caddy 的 JSON 目录列表读取 images/，分成多行横向无限滚动。

const IMAGE_DIR = 'images/';
const IMAGE_RE = /\.(avif|webp|png|jpe?g|gif)$/i;
const ROWS = 2;
const SPEED = 36; // 自动滚动速度 px/s

const stage = document.getElementById('stage');
const toggle = document.getElementById('toggle');
const viewer = document.getElementById('viewer');
const viewerImg = viewer.querySelector('img');

let photos = [];
let rows = [];
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let drag = null;      // 当前拖动 { row, id, x, lastX, lastT, v, moved }
let dragged = false;  // 用于屏蔽拖动结束后触发的 click
let current = 0;      // 大图预览当前下标

init();

async function init() {
  setPaused(paused);
  photos = shuffle(await listPhotos());
  if (!photos.length) {
    stage.querySelector('.notice').hidden = false;
    return;
  }

  const groups = Array.from({ length: Math.min(ROWS, photos.length) }, () => []);
  photos.forEach((src, index) => groups[index % groups.length].push({ src, index }));
  rows = groups.map((group, i) => createRow(group, i % 2 ? -1 : 1));

  bindPointer();
  bindViewer();
  toggle.addEventListener('click', () => setPaused(!paused));
  requestAnimationFrame(tick);
}

async function listPhotos() {
  try {
    const res = await fetch(IMAGE_DIR, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const files = await res.json();
    return files
      .filter((f) => !f.is_dir && IMAGE_RE.test(f.name))
      .map((f) => IMAGE_DIR + encodeURIComponent(f.name));
  } catch {
    return [];
  }
}

// ---------- 行的构建与无缝循环 ----------

function createRow(items, direction) {
  const el = document.createElement('div');
  const track = document.createElement('div');
  const set = document.createElement('div');
  el.className = 'row';
  track.className = 'track';
  set.className = 'set';

  const loads = items.map(({ src, index }) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.dataset.index = index;
    card.setAttribute('aria-label', `查看第 ${index + 1} 张照片`);

    const img = new Image();
    img.src = src;
    img.alt = '';
    img.draggable = false;
    card.append(img);
    set.append(card);
    return img.decode().catch(() => card.remove());
  });

  track.append(set);
  el.append(track);
  stage.append(el);

  const row = { el, track, set, base: SPEED * direction, speed: SPEED * direction, offset: 0, period: 0, hover: false };

  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') row.hover = true; });
  el.addEventListener('pointerleave', () => { row.hover = false; });
  el.addEventListener('wheel', (e) => {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    row.offset += delta * (e.deltaMode === 1 ? 16 : 1);
    e.preventDefault();
  }, { passive: false });

  Promise.all(loads).then(() => {
    layout(row);
    new ResizeObserver(() => layout(row)).observe(el);
    el.classList.add('is-ready');
  });

  return row;
}

// 复制足够多份 .set，使任意偏移下都能铺满整行
function layout(row) {
  const gap = parseFloat(getComputedStyle(row.track).columnGap) || 0;
  row.period = row.set.offsetWidth + gap;
  if (row.period <= gap) return;

  const copies = Math.ceil((row.el.clientWidth + gap) / row.period) + 1;
  const { children } = row.track;
  while (children.length < copies) {
    const clone = row.set.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('button').forEach((b) => { b.tabIndex = -1; });
    row.track.append(clone);
  }
  while (children.length > copies) row.track.lastElementChild.remove();
}

let last = performance.now();
function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;

  if (!viewer.open) {
    const ease = 1 - Math.exp(-dt * 2.5);
    for (const row of rows) {
      if (!row.period) continue;
      if (drag?.row !== row) {
        const target = paused || row.hover ? 0 : row.base;
        row.speed += (target - row.speed) * ease;
        row.offset += row.speed * dt;
      }
      row.offset = ((row.offset % row.period) + row.period) % row.period;
      row.track.style.transform = `translate3d(${-row.offset}px, 0, 0)`;
    }
  }
  requestAnimationFrame(tick);
}

// ---------- 拖动 / 甩动 / 点击 ----------

function bindPointer() {
  stage.addEventListener('pointerdown', (e) => {
    const row = rows.find((r) => r.el.contains(e.target));
    if (!row || e.button !== 0) return;
    dragged = false;
    drag = { row, id: e.pointerId, x: e.clientX, lastX: e.clientX, lastT: e.timeStamp, v: 0, moved: false };
  });

  addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.x) < 6) return;
      drag.moved = true;
      drag.row.el.classList.add('is-dragging');
    }
    const dx = e.clientX - drag.lastX;
    const dt = Math.max(e.timeStamp - drag.lastT, 1) / 1000;
    drag.v = drag.v * 0.3 + (-dx / dt) * 0.7;
    drag.row.offset -= dx;
    drag.lastX = e.clientX;
    drag.lastT = e.timeStamp;
  });

  const end = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const { row, moved, v, lastT } = drag;
    drag = null;
    row.el.classList.remove('is-dragging');
    if (!moved) return;
    dragged = true;
    // 松手前停顿过就不甩动，否则带着速度滑行并逐渐回到自动滚动
    row.speed = e.timeStamp - lastT > 80 ? 0 : Math.max(-4000, Math.min(4000, v));
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);

  stage.addEventListener('click', (e) => {
    if (dragged) {
      dragged = false;
      return;
    }
    const card = e.target.closest('.card');
    if (card) openViewer(Number(card.dataset.index));
  });
}

function setPaused(value) {
  paused = value;
  toggle.setAttribute('aria-pressed', String(value));
  toggle.setAttribute('aria-label', value ? '继续滚动' : '暂停滚动');
}

// ---------- 大图预览 ----------

function openViewer(index) {
  show(index);
  if (!viewer.open) viewer.showModal();
}

function show(index) {
  current = (index + photos.length) % photos.length;
  viewerImg.src = photos[current];
  viewerImg.alt = `第 ${current + 1} 张照片`;
}

function bindViewer() {
  let startX = null;
  let swiped = false;

  viewer.addEventListener('click', (e) => {
    if (swiped) {
      swiped = false;
      return;
    }
    const btn = e.target.closest('button');
    if (btn?.dataset.step) show(current + Number(btn.dataset.step));
    else if (btn || e.target === viewer) viewer.close();
  });

  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  // 触屏左右滑动切换
  viewer.addEventListener('pointerdown', (e) => {
    startX = e.clientX;
    swiped = false;
  });
  viewer.addEventListener('pointerup', (e) => {
    if (startX === null || e.pointerType === 'mouse') return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) < 50) return;
    swiped = true;
    show(current + (dx < 0 ? 1 : -1));
  });
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
