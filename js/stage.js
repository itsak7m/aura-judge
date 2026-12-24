// The staircase is the ruler: the landing is zero, every step is five points.
// The scene is worked out with the stairs going down to the right, then drawn mirrored:
// on screen bad stories tumble down to the left and good ones climb up to the right.
export const STEP_W = 84, STEP_H = 46, LANDING = 128, COUNT = 20, POINTS = 5;
export const COLORS = { ink: '#0B0F0E', wall: '#F2F4F1', calm: '#2F7DE1', up: '#C8FF3D', down: '#FF5C38', stone: '#D5D9D4' };
const SPECKS = ['#0B0F0E', '#8A938D', '#FF5C38', '#F2F4F1'];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Step k is counted downwards: 3 is three steps down, -3 is three steps up.
const stepLeft = (k) => (k > 0 ? LANDING + (k - 1) * STEP_W : k < 0 ? -LANDING + k * STEP_W : -LANDING);
const stepRight = (k) => (k > 0 ? LANDING + k * STEP_W : k < 0 ? -LANDING + (k + 1) * STEP_W : LANDING);
export const stepX = (k) => (stepLeft(k) + stepRight(k)) / 2;
export const stepY = (k) => k * STEP_H;

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < 20; i++) rnd();
const SPECKLE = Array.from({ length: 72 }, (_, i) => ({ x: (i + rnd()) / 72, y: rnd(), r: 1 + rnd() * 1.7, c: SPECKS[Math.floor(rnd() * SPECKS.length)] }));

// ---------- the person: a sign pictogram with springs in the joints ----------
// Angles are in radians from "hanging straight down", in the body's own frame. Facing right.
const POSES = {
  stand: { ua: .16, la: -.1, ub: -.16, lb: .02, ul: .07, ll: -.04, um: -.09, lm: -.02, n: 0 },
  edge: { ua: 2.3, la: .5, ub: -2.1, lb: -.5, ul: .12, ll: -.1, um: -.3, lm: -.2, n: .2 },
  tuck: { ua: 1.5, la: 1.2, ub: 1.1, lb: 1.3, ul: 1.9, ll: -2.1, um: 1.5, lm: -1.9, n: .5 },
  spread: { ua: 2.6, la: .4, ub: -2.4, lb: -.5, ul: 1.0, ll: -.4, um: -.8, lm: -.7, n: -.4 },
  star: { ua: 1.9, la: -.5, ub: -1.4, lb: .8, ul: .5, ll: -1.3, um: -1.1, lm: -.3, n: .3 },
  lie: { ua: 2.75, la: -.95, ub: .25, lb: -.3, ul: -1.3, ll: 1.12, um: -1.42, lm: 1.3, n: .12 },
  thumb: { ua: 2.75, la: -.95, ub: -1.62, lb: .06, ul: -1.3, ll: 1.12, um: -1.42, lm: 1.3, n: .12 },
  climbA: { ua: -.8, la: 1.2, ub: .8, lb: 1.2, ul: 1.25, ll: -1.3, um: -.35, lm: -.1, n: .05 },
  climbB: { ua: .8, la: 1.2, ub: -.8, lb: 1.2, ul: -.35, ll: -.1, um: 1.25, lm: -1.3, n: .05 },
  proud: { ua: .85, la: -1.75, ub: -.85, lb: 1.75, ul: .24, ll: -.12, um: -.24, lm: .12, n: -.12 },
  cheer: { ua: 2.65, la: .25, ub: -2.65, lb: -.25, ul: .26, ll: -.14, um: -.26, lm: .14, n: -.18 },
  shrug: { ua: .7, la: 1.35, ub: -.7, lb: -1.35, ul: .1, ll: -.05, um: -.1, lm: .05, n: .22 },
};
const JOINTS = Object.keys(POSES.stand);
export const LEG = 27, HIP = 2 * LEG + 6;

export function makePerson() {
  return { x: 0, y: 0, hip: HIP, rot: 0, face: 1, a: { ...POSES.stand }, v: Object.fromEntries(JOINTS.map((j) => [j, 0])), pose: 'stand', stiff: 170, damp: 15 };
}
export function setPose(p, name, now = false) { p.pose = name; if (now) { p.a = { ...POSES[name] }; for (const j of JOINTS) p.v[j] = 0; } }
function springs(p, dt) {
  const target = POSES[p.pose];
  for (let left = dt; left > 0; left -= 1 / 240) {
    const h = Math.min(left, 1 / 240);
    for (const j of JOINTS) { p.v[j] += ((target[j] - p.a[j]) * p.stiff - p.v[j] * p.damp) * h; p.a[j] += p.v[j] * h; }
  }
}
const kick = (p, power) => JOINTS.forEach((j, i) => { p.v[j] += (i % 2 ? -1 : 1) * power * (.6 + rnd() * .8); });

export function drawPerson(ctx, p, color = COLORS.ink) {
  const a = p.a;
  ctx.save();
  ctx.translate(p.x, p.y - p.hip);
  ctx.scale(p.face, 1);
  ctx.rotate(p.rot);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const limb = (x, y, up, low, l1, l2, w) => {
    const x1 = x + Math.sin(up) * l1, y1 = y + Math.cos(up) * l1, t = up + low;
    ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x1, y1);
    const x2 = x1 + Math.sin(t) * l2, y2 = y1 + Math.cos(t) * l2; ctx.lineTo(x2, y2); ctx.stroke();
    return [x2, y2];
  };
  limb(-5, 0, a.um, a.lm, LEG, LEG, 13);
  limb(5, 0, a.ul, a.ll, LEG, LEG, 13);
  ctx.lineWidth = 25; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, -33); ctx.stroke();
  const hand = limb(-13, -39, a.ub, a.lb, 22, 20, 10);
  limb(13, -39, a.ua, a.la, 22, 20, 10);
  if (p.pose === 'thumb') {
    ctx.beginPath(); ctx.arc(hand[0], hand[1], 7, 0, 7); ctx.fill();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hand[0], hand[1] - 3); ctx.lineTo(hand[0] - 15, hand[1] - 3); ctx.stroke();
  }
  ctx.translate(0, -50); ctx.rotate(a.n); ctx.beginPath(); ctx.arc(0, -15, 14, 0, 7); ctx.fill();
  ctx.restore();
}

// ---------- the stairwell ----------
const flatten = (x) => clamp(x, -LANDING - COUNT * STEP_W, LANDING + COUNT * STEP_W);

/** Paint the whole scene, mirrored. view: {w,h,x,y,scale,sx,sy} puts world point (x,y) at (w - sx, sy) on screen. */
export function drawScene(ctx, view, state) {
  const { w, h, scale } = view;
  ctx.save();
  ctx.fillStyle = COLORS.wall; ctx.fillRect(0, 0, w, h);
  ctx.translate(w, 0); ctx.scale(-1, 1);
  ctx.translate(view.sx, view.sy); ctx.scale(scale, scale); ctx.translate(-view.x, -view.y);
  const L = view.x - view.sx / scale - 20, R = L + w / scale + 40, T = view.y - view.sy / scale - 20, B = T + h / scale + 40;

  // Lower half of the wall in oil paint, the way stairwells here are painted.
  const dado = (color, x0, x1) => {
    if (x1 <= x0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, T, x1 - x0, B - T); ctx.clip();
    ctx.fillStyle = color; ctx.beginPath();
    const a = Math.min(L, -LANDING - COUNT * STEP_W - 10), b = Math.max(R, LANDING + COUNT * STEP_W + 10);
    const y0 = -168 - COUNT * STEP_H; ctx.moveTo(a, y0); ctx.lineTo(-LANDING - COUNT * STEP_W, y0); ctx.lineTo(-LANDING, -168); ctx.lineTo(LANDING, -168);
    ctx.lineTo(LANDING + COUNT * STEP_W, -168 + COUNT * STEP_H); ctx.lineTo(b, -168 + COUNT * STEP_H); ctx.lineTo(b, B + 9999); ctx.lineTo(a, B + 9999); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  dado(COLORS.calm, L, R);
  if (state.paint) dado(state.paint.color, Math.max(L, state.paint.from), Math.min(R, state.paint.to));

  // Handrail
  ctx.strokeStyle = COLORS.wall; ctx.lineWidth = 9; ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
  const railY = (x) => { const c = flatten(x); return -76 + (c < -LANDING ? (c + LANDING) / STEP_W * STEP_H : c > LANDING ? (c - LANDING) / STEP_W * STEP_H : 0); };
  ctx.beginPath(); ctx.moveTo(L, railY(L));
  for (const x of [-LANDING - COUNT * STEP_W, -LANDING, LANDING, LANDING + COUNT * STEP_W]) if (x > L && x < R) ctx.lineTo(x, railY(x));
  ctx.lineTo(R, railY(R)); ctx.stroke();

  // Solid stair body, then the terrazzo treads on top of it.
  ctx.fillStyle = COLORS.ink; ctx.beginPath(); ctx.moveTo(L, B); ctx.lineTo(L, stepY(-COUNT));
  for (let k = -COUNT; k <= COUNT; k++) {
    const x0 = k === -COUNT ? Math.min(L, stepLeft(k)) : stepLeft(k), x1 = k === COUNT ? Math.max(R, stepRight(k)) : stepRight(k);
    ctx.lineTo(x0, stepY(k)); ctx.lineTo(x1, stepY(k));
  }
  ctx.lineTo(Math.max(R, stepRight(COUNT)), B); ctx.closePath(); ctx.fill();
  for (let k = -COUNT; k <= COUNT; k++) {
    const x0 = k === -COUNT ? Math.min(L, stepLeft(k)) : stepLeft(k), x1 = (k === COUNT ? Math.max(R, stepRight(k)) : stepRight(k)) + 6, y = stepY(k);
    if (x1 < L || x0 > R || y > B || y + 20 < T) continue;
    ctx.fillStyle = COLORS.stone; ctx.fillRect(x0, y, x1 - x0, 13);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y, x1 - x0, 13); ctx.clip();
    const slide = ((k + COUNT) * 97) % 260, tiles = Math.ceil((x1 - x0 + slide) / 260);
    for (let t = 0; t < Math.min(tiles, 12); t++) for (const s of SPECKLE) { ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(x0 - slide + (t + s.x) * 260, y + s.y * 13, s.r, 0, 7); ctx.fill(); }
    ctx.restore();
    const mid = (stepLeft(k) + stepRight(k)) / 2;
    // A number that would be cut by the edge of the picture is left out.
    if (k !== 0 && y + 40 < B - 20 && mid - 26 > L + 20 && mid + 26 < R - 20) {
      ctx.fillStyle = COLORS.wall; ctx.font = `700 17px "IBM Plex Sans Arabic", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.direction = 'ltr';
      ctx.save(); ctx.translate(mid, y + 21); ctx.scale(-1, 1);
      ctx.fillText(`${k > 0 ? '−' : '+'}${Math.abs(k) * POINTS}`, 0, 0); ctx.restore();
    }
  }
  drawPerson(ctx, state.person);
  ctx.restore();
}

// ---------- the show ----------
export function createStage(canvas, { reduced = () => false, frame }) {
  const ctx = canvas.getContext('2d');
  const person = makePerson();
  const state = { person, paint: null };
  const cam = { x: 0, y: 0, shake: 0 };
  let size = { w: 0, h: 0, dpr: 1 }, run = null, last = 0, lean = 0, clock = 0, raf = 0;

  const view = () => {
    const f = frame(size.w, size.h, run ? 'show' : 'wait');
    return { w: size.w, h: size.h, scale: f.scale, sx: f.sx + Math.sin(clock * 90) * cam.shake, sy: f.sy + Math.cos(clock * 77) * cam.shake, x: cam.x, y: cam.y };
  };
  const paint = () => { ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0); drawScene(ctx, view(), state); };

  function resize() {
    const r = canvas.getBoundingClientRect();
    size = { w: r.width, h: r.height, dpr: Math.min(2, window.devicePixelRatio || 1) };
    canvas.width = Math.round(r.width * size.dpr); canvas.height = Math.round(r.height * size.dpr);
    paint();
  }

  function finish(steps, tint) {
    const k = -steps;
    person.x = k > 0 ? stepLeft(k) + 15 : stepX(k); person.y = stepY(k);
    person.face = steps > 0 ? -1 : 1;
    if (k > 0) { person.rot = Math.PI / 2; person.hip = 13; setPose(person, 'thumb', true); }
    else { person.rot = 0; person.hip = HIP; setPose(person, steps === 0 ? 'shrug' : steps >= 12 ? 'cheer' : 'proud', true); }
    state.paint = steps ? { color: tint, from: -1e6, to: 1e6 } : null;
    cam.x = person.x; cam.y = person.y; cam.shake = 0;
  }

  /** Move the person `steps` (negative = down). onStep(done, total) fires at every landing. */
  function play(steps, { onStep = () => {} } = {}) {
    const tint = steps < 0 ? COLORS.down : COLORS.up, total = Math.abs(steps);
    return new Promise((resolve) => {
      if (reduced() || total === 0) { run = { done: true }; finish(steps, tint); onStep(total, total); paint(); resolve(); return; }
      const hops = [];
      if (steps < 0) for (let at = 0; at < total;) { const jump = Math.min(total - at, at === 0 ? 1 : 2 + ((at + total) % 2)); hops.push({ from: at, to: at + jump, time: .2 + jump * .075, lift: 20 + jump * 14 }); at += jump; }
      else for (let at = 0; at < total; at++) hops.push({ from: -at, to: -at - 1, time: Math.max(.13, .22 - total * .005), lift: 15 });
      const turns = steps < 0 ? Math.PI / 2 + 2 * Math.PI * Math.max(1, Math.round(total / 5)) : 0;
      run = { steps, total, tint, hops, i: -1, t: 0, phase: 'edge', turns, onStep, resolve, x0: person.x };
      person.face = steps > 0 ? -1 : 1;
      setPose(person, steps < 0 ? 'edge' : 'climbA');
      state.paint = steps < 0 ? { color: tint, from: -1e6, to: cam.x - size.w } : { color: tint, from: cam.x + size.w, to: 1e6 };
    });
  }

  const hopX = (k) => (run.steps < 0 ? (k === 0 ? LANDING - 14 : k === run.total ? stepLeft(k) + 15 : stepX(k)) : stepX(k));

  function tick(dt) {
    clock += dt; cam.shake *= Math.exp(-dt * 11);
    springs(person, dt);
    if (!run) {
      // Waiting: the longer the story, the closer to the edge.
      const want = lean * (LANDING - 34);
      person.x = lerp(person.x, want, 1 - Math.exp(-dt * 5));
      setPose(person, lean > .92 ? 'edge' : 'stand');
      person.a.n += Math.sin(clock * 1.4) * .0015; person.a.ua += Math.sin(clock * 2.1) * .0012;
      cam.x = lerp(cam.x, 0, 1 - Math.exp(-dt * 6)); cam.y = lerp(cam.y, 0, 1 - Math.exp(-dt * 6));
      return;
    }
    if (run.done) return;
    run.t += dt;
    const down = run.steps < 0;
    if (run.phase === 'edge') {
      const t = clamp(run.t / (down ? .75 : .3), 0, 1);
      if (down) { person.x = lerp(run.x0, LANDING - 14, ease(Math.min(1, t * 1.7))); person.rot = Math.sin(t * 9) * .13 * t + t * t * .3; }
      if (t === 1) { run.phase = 'hop'; run.i = 0; run.t = 0; run.r0 = person.rot; run.x0 = person.x; if (down) { setPose(person, 'spread'); person.stiff = 120; person.damp = 9; } }
    } else if (run.phase === 'hop') {
      const hop = run.hops[run.i], t = clamp(run.t / hop.time, 0, 1);
      const xa = run.i === 0 ? run.x0 : hopX(hop.from), xb = hopX(hop.to);
      person.x = lerp(xa, xb, down ? t : ease(t));
      const ya = stepY(hop.from), yb = stepY(hop.to);
      person.y = lerp(ya, yb, down ? t * t * .55 + t * .45 : ease(t)) - Math.sin(t * Math.PI) * hop.lift;
      if (down) {
        const all = (Math.abs(hop.from) + t * Math.abs(hop.to - hop.from)) / run.total;
        person.rot = lerp(run.r0, run.turns, all);
        person.hip = lerp(HIP, 13, clamp(all * run.total, 0, 1)) + (all < 1 ? Math.sin(t * Math.PI) * 10 : 0);
      }
      if (t === 1) {
        run.onStep(Math.abs(hop.to), run.total);
        if (down) { cam.shake = 5; kick(person, 7); setPose(person, ['tuck', 'star', 'spread'][run.i % 3]); }
        else setPose(person, run.i % 2 ? 'climbA' : 'climbB');
        run.i++; run.t = 0;
        if (run.i === run.hops.length) {
          run.phase = 'rest';
          if (down) { person.rot = Math.PI / 2; person.hip = 13; person.damp = 13; setPose(person, 'lie'); cam.shake = 9; }
          else setPose(person, run.total >= 12 ? 'cheer' : 'proud');
        }
      }
    } else if (run.phase === 'rest') {
      if (run.t > .35 && !run.told) { run.told = true; run.resolve(); }
      if (down && run.t > 1.15 && person.pose === 'lie') { person.stiff = 90; setPose(person, 'thumb'); }
      if (run.t > 2.6) { run.done = true; state.paint = { color: run.tint, from: -1e6, to: 1e6 }; }
    }
    // The paint follows the body, then fills the rest of the wall.
    const reach = size.w / 1.2, speed = 1 - Math.exp(-dt * (run.phase === 'rest' ? 4 : 9));
    if (down) state.paint.to = lerp(state.paint.to, run.phase === 'rest' ? person.x + reach * 1.6 : person.x, speed);
    else state.paint.from = lerp(state.paint.from, run.phase === 'rest' ? person.x - reach * 1.6 : person.x, speed);
    const follow = 1 - Math.exp(-dt * 9);
    cam.x = lerp(cam.x, person.x, follow); cam.y = lerp(cam.y, person.y, follow);
  }

  function loop(now) {
    const dt = Math.min(.04, (now - last) / 1000 || 0); last = now;
    tick(dt); paint(); raf = requestAnimationFrame(loop);
  }

  return {
    state, person, resize, play,
    start() { if (reduced()) { paint(); return; } last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
    lean(v) { lean = clamp(v, 0, 1); if (reduced()) { person.x = lean * (LANDING - 34); paint(); } },
    reset() { run = null; state.paint = null; Object.assign(person, makePerson()); lean = 0; cam.x = cam.y = cam.shake = 0; paint(); },
    /** Move the clock by hand; used by the checks. */
    step(dt) { cancelAnimationFrame(raf); for (let left = dt; left > 0; left -= 1 / 60) tick(Math.min(left, 1 / 60)); paint(); },
  };
}

/** The end of the show as a still, for the share picture and the story section. */
export function stillState(steps) {
  const person = makePerson(), k = -steps;
  person.x = k > 0 ? stepLeft(k) + 15 : stepX(k); person.y = stepY(k); person.face = steps > 0 ? -1 : 1;
  if (k > 0) { person.rot = Math.PI / 2; person.hip = 13; setPose(person, 'thumb', true); }
  else setPose(person, steps === 0 ? 'shrug' : steps >= 12 ? 'cheer' : 'proud', true);
  return { person, paint: steps ? { color: steps < 0 ? COLORS.down : COLORS.up, from: -1e6, to: 1e6 } : null };
}
