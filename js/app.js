import { read, questions, judge, STEP } from './judge.js';
import { createStage } from './stage.js';
import { makePicture, sharePicture, signed } from './share.js';
import { WORDS } from './words.js';
import './install.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 900px)');
const TRIES = ['وقعت عن الدرج', 'Missed the bus', 'طعميت بسة'];
const PANELS = ['ask', 'question', 'verdict', 'care'];

const stage = createStage($('stage'), {
  reduced: () => calm.matches,
  frame: (w, h, mode) => (wide.matches
    ? { scale: Math.min(w / 860, h / 560), sx: w * (mode === 'show' ? .54 : .5), sy: h * (mode === 'show' ? .55 : .56) }
    : { scale: Math.min(w / 440, h / 400, 1.4), sx: w * (mode === 'show' ? .42 : .5), sy: h * .82 }),
});

let story = '', reading = null, answers = {}, verdict = null, picture = null, turn = 0, words = WORDS.en;

function show(name) {
  for (const p of PANELS) $(p).hidden = p !== name;
  $('well').dataset.at = name;
}
const wall = (scored) => { $('wallAsk').hidden = scored; $('wallScore').hidden = !scored; };
const toTop = () => scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });

/** Everything after the story speaks the story's language. */
function speak(lang) {
  words = WORDS[lang];
  for (const id of ['question', 'verdict', 'care', 'moved']) { $(id).lang = lang; $(id).dir = lang === 'ar' ? 'rtl' : 'ltr'; }
  $('share').textContent = words.share; $('again').textContent = words.again; $('careBack').textContent = words.back;
}

$('ask').addEventListener('submit', (e) => {
  e.preventDefault();
  story = $('story').value.trim();
  reading = read(story); answers = {};
  if (reading.kind === 'empty') { $('hint').textContent = 'احكيلي شو صار أول. Two words are enough.'; $('story').focus(); return; }
  $('hint').textContent = ''; $('story').blur(); speak(reading.lang);
  if (reading.kind === 'care') { $('careText').textContent = reading.say; show('care'); $('careText').focus({ preventScroll: true }); return; }
  next();
});

function next() {
  const open = questions(reading, answers).filter((q) => !(q.id in answers));
  if (!open.length) return fall();
  const q = open[0];
  $('heard').replaceChildren();
  if (reading.kind === 'case' && !Object.keys(answers).length) {
    const what = document.createElement('span'), no = document.createElement('button');
    what.textContent = words.heard(reading.cases.map((c) => c.label));
    no.type = 'button'; no.textContent = words.no;
    no.onclick = () => { reading = { kind: 'unknown', lang: reading.lang, text: reading.text, known: reading.known, notes: [], cases: [] }; answers = {}; next(); };
    $('heard').append(what, no);
  }
  $('questionText').textContent = q.ask;
  $('options').replaceChildren(...q.options.map((o) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = o.text;
    b.onclick = () => { answers[q.id] = o.id; next(); };
    return b;
  }));
  show('question'); $('questionText').focus({ preventScroll: true });
}

async function fall() {
  verdict = judge(reading, answers);
  const mine = ++turn;
  for (const p of PANELS) $(p).hidden = true;
  $('well').dataset.at = 'show';
  toTop(); wall(true);
  $('moved').textContent = ''; $('score').textContent = '0';
  await stage.play(verdict.steps, { onStep: (n, total) => { if (mine === turn) $('score').textContent = signed(n === total ? verdict.score : Math.sign(verdict.steps) * n * STEP); } });
  if (mine !== turn) return;
  $('score').textContent = signed(verdict.score);
  $('moved').textContent = words.moved(verdict.steps);
  $('stage').setAttribute('aria-label', verdict.steps < 0 ? words.fell : verdict.steps > 0 ? words.climbed : words.stayed);
  $('line').textContent = verdict.line;
  const row = (label, points, cls = '') => {
    const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    d.className = cls; dt.textContent = label; dd.textContent = signed(points); dd.dir = 'ltr'; dd.className = points < 0 ? 'minus' : points > 0 ? 'plus' : '';
    d.append(dt, dd); return d;
  };
  $('bill').replaceChildren(...verdict.items.map((i) => row(i.label, i.points)), row(verdict.capped ? words.totalCapped : words.total, verdict.score, 'total'));
  $('shareNote').textContent = '';
  picture = makePicture({ story, verdict, link: siteName(), lang: reading.lang }); picture.catch(() => {});
  show('verdict'); $('line').focus({ preventScroll: true });
}

function siteName() {
  if (/^(localhost|127\.|\[::1\])/.test(location.host)) return '@just_ameer7';
  return (location.host + location.pathname).replace(/\/(index\.html)?$/, '');
}

function restart() {
  turn++; stage.reset(); wall(false); show('ask'); $('story').value = ''; stage.lean(0); toTop();
  $('stage').setAttribute('aria-label', 'A staircase with someone standing on the landing in the middle');
  if (wide.matches) $('story').focus({ preventScroll: true });
}
$('again').onclick = restart; $('careBack').onclick = restart;

$('share').onclick = async () => {
  try {
    const done = await sharePicture(await picture);
    $('shareNote').textContent = done === 'saved' ? words.saved : '';
  } catch { $('shareNote').textContent = words.failed; }
};

$('story').addEventListener('input', () => { $('hint').textContent = ''; stage.lean($('story').value.trim().length / 60); });
$('story').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('ask').requestSubmit(); } });
$('tries').replaceChildren(...TRIES.map((t) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
  b.onclick = () => { $('story').value = t; stage.lean(t.length / 60); $('story').focus({ preventScroll: true }); };
  return b;
}));

function resize() { stage.resize(); }
addEventListener('resize', resize);
document.fonts?.ready.then(resize);
resize(); stage.start();
window.auraStage = stage;
