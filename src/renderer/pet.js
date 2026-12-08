'use strict';

/* =========================================================
   1. 渲染素材（真实 3D 渲染 PNG）+ 分层 CSS 动画
   ========================================================= */
const stack   = document.getElementById('stack');
const fish    = document.getElementById('fish');
const mallet  = document.getElementById('mallet');
const shadow  = document.getElementById('shadow');
const caseLayer = document.getElementById('caseLayer');
const caseImg   = document.getElementById('case');
const brandEl   = document.querySelector('.brand');
const fxCanvas = document.getElementById('fx');
const c2 = fxCanvas.getContext('2d');

/* ---------- 皮肤切换 ---------- */
function isDarkHex(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) < 110;
}

function applySkin(id) {
  const map = window.PET_SKIN_MAP || {};
  const s = map[id] || map[window.PET_DEFAULT_SKIN] || map.default;
  if (!s) return;

  caseImg.src = `assets/skins/${s.id}.png`;
  caseLayer.style.setProperty('--ring', s.ring || s.edge || '#C6C6CE');
  caseLayer.style.setProperty('--edge', s.edge || '#D5D5DB');
  caseLayer.style.setProperty('--frame', s.frame || s.edge || '#E7E1D6');

  caseLayer.classList.toggle('is-q', s.support === 'qring');
  caseLayer.classList.toggle('is-d', s.support === 'dframe');
  caseLayer.classList.toggle('is-ice', !!s.ice);
  caseLayer.classList.toggle('is-crystal', !!s.crystal);

  const brandColor = s.brand || 'rgba(126,124,130,.62)';
  brandEl.style.color = brandColor;
  brandEl.querySelector('i').style.background = brandColor;
  brandEl.style.textShadow = isDarkHex(s.shell)
    ? '0 1px 0 rgba(0,0,0,.28)'
    : '0 1px 0 rgba(255,255,255,.75)';
}

let W = 0, H = 0, DPR = 1;
function fitFx() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = fxCanvas.clientWidth || 240;
  H = fxCanvas.clientHeight || 212;
  fxCanvas.width = Math.round(W * DPR);
  fxCanvas.height = Math.round(H * DPR);
  c2.setTransform(DPR, 0, 0, DPR, 0, 0);
}
fitFx();

/* ---------- 时间轴：520ms ----------
   0–110     抬槌蓄力
   110–180   加速下击
   180       命中：壳体压扁 + 声波 + 光点
   180–290   过冲回弹
   290–520   停稳归位
   ------------------------------------ */
const DUR = 520;

const animMallet = mallet.animate([
  { transform: 'rotate(30deg)', easing: 'cubic-bezier(.2,.9,.3,1)', offset: 0 },
  { transform: 'rotate(41deg)', easing: 'cubic-bezier(.4,0,.9,.3)', offset: 0.212 },
  { transform: 'rotate(21deg)', easing: 'cubic-bezier(.2,1.6,.4,1)', offset: 0.346 },
  { transform: 'rotate(27deg)', easing: 'ease-out', offset: 0.558 },
  { transform: 'rotate(28deg)', easing: 'ease-in-out', offset: 0.70 },
  { transform: 'rotate(30deg)', offset: 1 }
], { duration: DUR, fill: 'both' });

const animFish = fish.animate([
  { transform: 'translateX(-50%) scale(1,1)', offset: 0 },
  { transform: 'translateX(-50%) scale(1,1)', offset: 0.346 },
  { transform: 'translateX(-50%) scale(1.055,.905)', easing: 'cubic-bezier(.2,1.6,.4,1)', offset: 0.425 },
  { transform: 'translateX(-50%) scale(.998,1.006)', easing: 'ease-out', offset: 0.56 },
  { transform: 'translateX(-50%) scale(1,1)', offset: 1 }
], { duration: DUR, fill: 'both' });

const animShadow = shadow.animate([
  { transform: 'translateX(-50%) scale(1,1)', opacity: 1, offset: 0 },
  { transform: 'translateX(-50%) scale(1,1)', opacity: 1, offset: 0.346 },
  { transform: 'translateX(-50%) scale(1.10,.82)', opacity: 1.2, easing: 'ease-out', offset: 0.43 },
  { transform: 'translateX(-50%) scale(1,1)', opacity: 1, offset: 1 }
], { duration: DUR, fill: 'both' });

const all = [animMallet, animFish, animShadow];
all.forEach((a) => { a.play(); a.pause(); a.currentTime = DUR; });

/* 每次敲击：动画从头重放（连击时直接重置，不叠加） */
function playTapAnim() {
  all.forEach((a) => { a.currentTime = 0; a.play(); });
}

/* 调试钩子：把时间轴定格在某一毫秒，便于截图检查 */
window.__pose = (ms) => {
  all.forEach((a) => { a.play(); a.pause(); a.currentTime = ms; });
};

/* =========================================================
   2. 命中特效：一圈声波 + 几粒光点
   ========================================================= */
const particles = [];

function impactPoint() {
  const fr = fish.getBoundingClientRect();
  const sr = stack.getBoundingClientRect();
  return {
    x: fr.left - sr.left + fr.width * 0.94,
    y: fr.top - sr.top + fr.height * 0.52
  };
}

function spawnFX() {
  const p = impactPoint();
  const t = performance.now();

  particles.push({ kind: 'ring', x: p.x, y: p.y, t0: t, dur: 600 });
  const dirs = [[-46, -34, 3.2], [30, -46, 2.7], [48, -16, 2.9], [-54, -6, 2.3], [6, -54, 2.1]];
  dirs.forEach(([dx, dy, r], i) => {
    particles.push({ kind: 'dot', x: p.x, y: p.y, dx, dy, r, t0: t, delay: i * 12, dur: 420 });
  });

  const rings = particles.filter((q) => q.kind === 'ring');
  if (rings.length > 3) particles.splice(particles.indexOf(rings[0]), 1);
}

function drawFX(now) {
  c2.clearRect(0, 0, W, H);
  for (let i = particles.length - 1; i >= 0; i--) {
    const q = particles[i];
    const age = now - q.t0;
    if (q.kind === 'ring') {
      const k = Math.min(1, Math.max(0, age / q.dur));
      const e = 1 - Math.pow(1 - k, 2.2);
      c2.beginPath();
      c2.ellipse(q.x, q.y, 10 + e * 62, 7 + e * 40, 0, 0, Math.PI * 2);
      c2.strokeStyle = `rgba(255,112,12,${0.7 * (1 - k)})`;
      c2.lineWidth = 3.6 * (1 - k) + 0.7;
      c2.stroke();
      if (k >= 1) particles.splice(i, 1);
    } else {
      const k = Math.min(1, Math.max(0, (age - q.delay) / q.dur));
      if (k <= 0) continue;
      const e = 1 - Math.pow(1 - k, 2.4);
      c2.beginPath();
      c2.arc(q.x + q.dx * e, q.y + q.dy * e, q.r * (1 - k * 0.75), 0, Math.PI * 2);
      c2.fillStyle = `rgba(255,107,0,${0.9 * (1 - k)})`;
      c2.fill();
      if (k >= 1) particles.splice(i, 1);
    }
  }
}

function loop(now) {
  drawFX(now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* =========================================================
   3. 状态渲染
   ========================================================= */
const countEl = document.getElementById('count');
const panel   = document.getElementById('panel');
const pill    = document.getElementById('pill');
const warnEl  = document.getElementById('warn');

const fmt = (n) => Number(n || 0).toLocaleString('en-US');

function renderCount(n, bump) {
  countEl.textContent = fmt(n);
  if (bump) {
    countEl.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-4px) scale(1.14)' },
      { transform: 'translateY(0) scale(1)' }
    ], { duration: 240, easing: 'cubic-bezier(.2,1.4,.4,1)' });
  }
}

function renderHistory(snap) {
  const list = document.getElementById('histList');
  const rows = snap.history || [];
  const max = Math.max(...rows.map((r) => r.count), 1);

  document.getElementById('period').textContent = `今天 ${fmt(snap.today)} 次`;
  document.getElementById('totalText').textContent = `累计 ${fmt(snap.total)}`;

  list.innerHTML = rows.map((r) => `
    <div class="row ${r.day === snap.day ? 'today' : ''}">
      <span class="d">${r.day.slice(5)}</span>
      <span class="bar"><i style="width:${Math.max(3, Math.round(r.count / max * 100))}%"></i></span>
      <span class="v">${fmt(r.count)}</span>
    </div>`).join('') ||
    '<div class="row"><span class="d">--</span><span class="bar"><i style="width:3%"></i></span><span class="v">0</span></div>';
}

let snapshot = { today: 0, total: 0, history: [] };

function applyState(s, bump) {
  snapshot = s;
  renderCount(s.today, bump);
  renderHistory(s);
}

/* =========================================================
   4. 主进程消息
   ========================================================= */
window.pet.onTap(({ count }) => {
  snapshot.today = count;
  renderCount(count, true);
  playTapAnim();
  spawnFX();
  if (panel.classList.contains('open')) {
    window.pet.getState().then((s) => applyState(s, false));
  }
});

window.pet.onState((s) => {
  if (s && s.skin) applySkin(s.skin);
  applyState(s, false);
});

window.pet.onSkinChanged((id) => applySkin(id));

window.pet.onHistoryToggled((open) => {
  panel.classList.toggle('open', open);
  pill.classList.toggle('open', open);
});

window.pet.getState().then((s) => {
  if (s && s.skin) applySkin(s.skin);
  applyState(s, false);
  if (s.keyHookReady === false) warnEl.style.display = 'block';
});

/* =========================================================
   5. 交互：单击敲一下 / 拖动移动窗口 / 点计数展开历史
   ========================================================= */
let down = false, moved = false, startX = 0, startY = 0, lastX = 0, lastY = 0;

document.getElementById('pet').addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  down = true;
  moved = false;
  startX = lastX = e.screenX;
  startY = lastY = e.screenY;
});

window.addEventListener('mousemove', (e) => {
  if (!down) return;
  if (!moved && Math.hypot(e.screenX - startX, e.screenY - startY) > 3) moved = true;
  if (moved) {
    window.pet.moveBy(e.screenX - lastX, e.screenY - lastY);
    lastX = e.screenX;
    lastY = e.screenY;
  }
});

window.addEventListener('mouseup', (e) => {
  if (!down) return;
  down = false;
  if (!moved && e.button === 0) window.pet.tap();
});

/* 点击计数胶囊：展开 / 收起历史（不触发敲击） */
pill.addEventListener('mousedown', (e) => e.stopPropagation());
pill.addEventListener('click', (e) => {
  e.stopPropagation();
  window.pet.toggleHistory().then((open) => {
    panel.classList.toggle('open', open);
    pill.classList.toggle('open', open);
    if (open) window.pet.getState().then((s) => applyState(s, false));
  });
});

/* 右键：菜单 */
window.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  window.pet.contextMenu();
});

/* 窗口尺寸变化时同步画布 */
window.addEventListener('resize', fitFx);
