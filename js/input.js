const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp' },
};
const JOY_RANGE = 60;

const held = new Set();
const touchMove = { p1: 0, p2: 0 };
const jumpReq = { p1: false, p2: false };
const joys = new Map();

export function getMove(p) {
  let m = touchMove[p];
  if (held.has(KEYS[p].left)) m -= 1;
  if (held.has(KEYS[p].right)) m += 1;
  return Math.max(-1, Math.min(1, m));
}

export function consumeJump(p) {
  const v = jumpReq[p];
  jumpReq[p] = false;
  return v;
}

export function getMoveAny() {
  let m = touchMove.p1 + touchMove.p2;
  if (held.has('KeyA') || held.has('ArrowLeft')) m -= 1;
  if (held.has('KeyD') || held.has('ArrowRight')) m += 1;
  return Math.max(-1, Math.min(1, m));
}

export function consumeJumpAny() {
  const v = jumpReq.p1 || jumpReq.p2;
  jumpReq.p1 = false;
  jumpReq.p2 = false;
  return v;
}

export function initInput() {
  window.addEventListener('keydown', (e) => {
    const isGameKey = Object.values(KEYS).some(k => Object.values(k).includes(e.code));
    if (isGameKey) e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    for (const p of ['p1', 'p2']) {
      if (e.code === KEYS[p].jump) jumpReq[p] = true;
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  window.addEventListener('pointerdown', (e) => {
    const jumpBtn = e.target.closest?.('[data-jump]');
    if (jumpBtn) {
      jumpReq[jumpBtn.dataset.jump] = true;
      return;
    }
    if (e.target.closest?.('button, input')) return;
    const p = e.clientX < window.innerWidth / 2 ? 'p1' : 'p2';
    joys.set(e.pointerId, { p, ox: e.clientX });
  });

  window.addEventListener('pointermove', (e) => {
    const j = joys.get(e.pointerId);
    if (!j) return;
    touchMove[j.p] = Math.max(-1, Math.min(1, (e.clientX - j.ox) / JOY_RANGE));
  });

  const end = (e) => {
    const j = joys.get(e.pointerId);
    if (!j) return;
    touchMove[j.p] = 0;
    joys.delete(e.pointerId);
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}
