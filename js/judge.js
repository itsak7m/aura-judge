// The judge. Reads a sentence, finds the stories it knows, asks for what is missing, adds it up.
// Pure functions: the same story always gets the same verdict, and nothing is random.
import { CASES, QUESTIONS, NOTES, MISSED, TOOK_YOUR_WORD, CARE } from './cases.js';

export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/n['’`]t\b/g, ' not').replace(/\b(did|do|does|was|is|could|have|had|would)nt\b/g, '$1 not').replace(/\bcant\b|\bca not\b|\bcan not\b/g, 'cannot')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/([^\d\s])\1{2,}/g, '$1')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}

const CLITICS = ['و', 'ف', 'ب', 'ل', 'ك', 'ع', 'ه', 'ال', 'وال', 'بال', 'فال', 'كال', 'عال', 'هال', 'لل', 'وب', 'ول', 'وع', 'بهال', 'عهال', 'ولل', 'وبال', 'وعال'];
const seenForms = new Map();
function forms(token) {
  let list = seenForms.get(token);
  if (!list) {
    list = [token, ...CLITICS.filter((c) => token.length - c.length >= 2 && token.startsWith(c)).map((c) => token.slice(c.length))];
    if (seenForms.size > 500) seenForms.clear();
    seenForms.set(token, list);
  }
  return list;
}
const fits = (word, stem) => (stem.endsWith('*') ? word.startsWith(stem.slice(0, -1)) : word === stem);

// Keep the * while cleaning a stem the same way the visitor's text is cleaned.
const cleaned = new Map();
function clean(stem) {
  if (!cleaned.has(stem)) cleaned.set(stem, normalize(stem.replace('*', '')) + (stem.endsWith('*') ? '*' : ''));
  return cleaned.get(stem);
}
const COMPILED = CASES.map((c) => ({ ...c, ways: [c.ar, c.en, ...(c.ar.length === c.en.length ? [c.ar.map((g, i) => [...g, ...c.en[i]])] : [])].map((way) => way.map((g) => g.map(clean))), not: (c.not ?? []).map(clean) }));

function find(tokens, stem) {
  const words = stem.split(' ');
  for (let i = 0; i + words.length <= tokens.length; i++) {
    const hit = words.every((w, k) => (k === 0 ? forms(tokens[i]).some((f) => fits(f, w)) : fits(tokens[i + k], w) || forms(tokens[i + k]).some((f) => fits(f, w))));
    if (hit) return { at: i, size: words.length, glued: false };
    // «ماوقعت» and «موقعتش»: the denial written inside the word
    if (words.length === 1 && tokens[i].startsWith('ما') && tokens[i].length > 4 && fits(tokens[i].slice(2), stem)) return { at: i, size: 1, glued: true };
  }
  return null;
}
const findAny = (tokens, stems) => stems.map((s) => find(tokens, s)).filter(Boolean).sort((a, b) => b.size - a.size || a.at - b.at)[0] ?? null;
const has = (tokens, ...stems) => stems.some((s) => find(tokens, clean(s)));

const NOT_WORDS = ['ما', 'مش', 'مو', 'لم', 'وما', 'ومش', 'مني', 'not', 'never', 'cannot'];
const BEFORE_MA = ['قبل', 'بعد', 'كل', 'اول', 'زي', 'متل', 'مثل', 'وقت', 'طول', 'بدل', 'يوم', 'حسب', 'لحد', 'وبعد', 'وقبل', 'واول'];

function isDenied(tokens, act) {
  if (act.glued) return true;
  if (tokens[act.at].endsWith('تش')) return true;
  const one = tokens[act.at - 1], two = tokens[act.at - 2];
  if (NOT_WORDS.includes(one)) return !BEFORE_MA.includes(two);
  return NOT_WORDS.includes(two) && ['عمري', 'كنت', 'رح'].includes(one) && !BEFORE_MA.includes(tokens[act.at - 3]);
}
const isAlmost = (tokens, act) => ['almost', 'nearly'].includes(tokens[act.at - 1]) || (tokens[act.at - 1] === 'to' && ['about', 'going'].includes(tokens[act.at - 2])) || ['رح', 'راح', 'كدت'].includes(tokens[act.at - 1]) || (tokens[act.at - 1] === 'بدي' && tokens[act.at - 2] === 'كنت') || (tokens[act.at - 1] === 'شوي' && tokens[act.at].startsWith('و'));

const DYING_OF = /(^| )(i|we|everyone|everybody) (just |almost |nearly |literally |actually |all )?died( |$)|(^| )(died|dying|die|dead) (inside|laughing|(of|from) (laugh|laughter|laughing|embarrassment|shame|cringe|hunger|boredom|stress|thirst|heat|cold))( |$)|(^| )(مت|متت|مات|ماتت|ماتوا|اموت|بموت|نموت) من ال?(ضحك|احراج|خجل|كسوف|حيا|فشله|تعب|جوع|نعس|حر|برد|قهر|ملل|فرح)/;
function careFor(tokens, text) {
  const dying = DYING_OF.test(text);
  if (has(tokens, 'انتحر*', 'انتحار', 'اقتل حالي', 'اذيت حالي', 'اذي حالي', 'جرحت حالي', 'اجرح حالي', 'اقتل نفسي', 'قتل نفسي', 'اذيت نفسي', 'اذي نفسي', 'جرحت نفسي', 'اجرح نفسي', 'انهي حياتي', 'انهيت حياتي',
    'kill myself', 'killing myself', 'killed myself', 'suicide', 'suicidal', 'end my life', 'ending my life', 'self harm', 'hurting myself', 'cutting myself')) return 'danger';
  if (!dying && has(tokens, 'بدي اموت', 'نفسي اموت', 'ياريت اموت', 'ما بدي اعيش', 'مش قادر اعيش', 'مش قادرة اعيش', 'تعبت من الحياة', 'تعبت من حياتي',
    'want to die', 'wanna die', 'do not want to live', 'not want to be alive', 'tired of living')) return 'danger';
  if (has(tokens, 'مستشفى', 'طوارئ', 'اسعاف', 'انكسرت ايدي', 'انكسرت رجلي', 'كسرت ايدي', 'كسرت رجلي', 'جبس', 'عملية جراحية', 'عملت عملية', 'غرفة العمليات',
    'hospital', 'ambulance', 'emergency room', 'surgery', 'stitches', 'concussion', 'hurt myself', 'cut myself', 'car hit me', 'hit by a car', 'broke my arm', 'broke my leg', 'broke my wrist', 'broke my nose', 'broken arm', 'broken leg')) return 'hurt';
  if (has(tokens, 'سرطان', 'اغتصب*', 'تحرش*', 'بضربني', 'بتضربني', 'بضربوني', 'ضربني ابوي', 'توفى', 'توفت', 'توفي', 'عزا', 'جنازة', 'استشهد*', 'ابتز*', 'بتز*', 'يبتز*', 'بهددني', 'بتهددني', 'بهددوني', 'اجهاض', 'طلاق', 'تطلقوا', 'اطلقوا',
    'passed away', 'funeral', 'cancer', 'raped', 'rape', 'assaulted', 'abused', 'abuse', 'abusive', 'molested', 'harassed', 'divorce', 'divorced', 'miscarriage', 'abortion', 'blackmail*', 'beats me', 'dad hit me', 'father hit me')) return 'heavy';
  const stoodUp = has(tokens, 'stood up for', 'stood up to', 'defended', 'دافعت', 'وقفت مع', 'وقفت بوجه');
  if (!stoodUp && has(tokens, 'bullied', 'bullying', 'تنمر*', 'بتنمر*')) return 'heavy';
  const things = has(tokens, 'تلفون*', 'بطارية', 'بطاريته', 'لابتوب*', 'سيارة', 'النت', 'سيرفر', 'موبايل*', 'phone', 'battery', 'laptop', 'computer', 'car', 'mic', 'wifi', 'server', 'joke', 'plant', 'game');
  if (!dying && !things && has(tokens, 'مات', 'ماتت', 'died', 'is dead')) return 'heavy';
  return null;
}

function known(tokens) {
  const seen = has(tokens, 'ما حدا شاف*', 'محدا شاف*', 'حدا ما شاف*', 'بدون ما حدا', 'كنت لحالي', 'nobody saw', 'no one saw', 'nobody noticed', 'no one noticed', 'nobody was there', 'i was alone') ? 'none'
    : has(tokens, 'قدام كراش*', 'كراشي', 'قدام اللي بحبها', 'قدام اللي بحبه', 'my crush', 'front of my ex', 'front of my boss') ? 'wrong'
    : has(tokens, 'قدام الكل', 'قدام كل', 'قدام الناس', 'قدام العالم', 'قدام الصف', 'قدام الجامعة', 'قدام الكلية', 'قدام الشباب', 'قدام البنات', 'الكل شاف*', 'كلهم شاف*', 'كل الناس', 'كل الصف', 'كل القاعة', 'front of everyone', 'front of everybody', 'front of the whole', 'front of all', 'front of people', 'front of the class', 'front of my class', 'everyone saw', 'everybody saw', 'whole class', 'entire class') ? 'all'
    : has(tokens, 'قدام', 'in front of') ? 'one' : null;
  const after = has(tokens, 'ولا كانه', 'كملت', 'كانه ما صار', 'سويت حالي', 'عملت حالي', 'walked it off', 'kept walking', 'pretended', 'acted like', 'like nothing happened') ? 'ignored'
    : has(tokens, 'ضحكت على حالي', 'ضحكت عحالي', 'صرت اضحك', 'laughed at myself', 'laughed it off', 'started laughing') ? 'laughed'
    : has(tokens, 'هربت', 'انحشت', 'شردت', 'هجيت', 'ran away', 'ran off') ? 'ran'
    : has(tokens, 'صرت اشرح', 'وقفت اشرح', 'قعدت ابرر', 'صرت ابرر', 'tried to explain', 'started explaining', 'kept explaining') ? 'explained'
    : has(tokens, 'نزلت ستوري', 'نزلتها ستوري', 'صورت ستوري', 'posted it', 'posted a story', 'posted about it') ? 'posted' : null;
  return { seen, after };
}

/** Any Arabic letter means the person speaks Arabic, even when the rest is English. */
export const langOf = (raw) => (/[\u0621-\u064A]/.test(String(raw ?? '')) ? 'ar' : 'en');

export function read(raw) {
  const lang = langOf(raw);
  const text = normalize(raw);
  if (!/\p{L}/u.test(text)) return { kind: 'empty', lang };
  const tokens = text.split(' ');
  const care = careFor(tokens, text);
  if (care) return { kind: 'care', lang, care, say: CARE[care][lang] };

  let hits = [];
  for (const c of COMPILED) {
    if (c.not.length && findAny(tokens, c.not)) continue;
    // The third way is Arabic and English words together: only for someone who is mixing.
    const found = c.ways.slice(0, lang === 'ar' ? 3 : 2).map((way) => way.map((g) => findAny(tokens, g))).find((way) => way.every(Boolean));
    if (!found) continue;
    hits.push({ c, act: found[0], at: found.flatMap((f) => Array.from({ length: f.size }, (_, k) => f.at + k)), rank: found.length * 10 + (c.boost ?? 0) * 2 });
  }
  if (hits.some((h) => !h.c.wide)) hits = hits.filter((h) => !h.c.wide);
  // «I wanted to die» after a known embarrassing story is a figure of speech. On its own it is not.
  if (!hits.length && has(tokens, 'wanted to die')) return { kind: 'care', lang, care: 'danger', say: CARE.danger[lang] };
  hits.sort((a, b) => b.rank - a.rank || a.act.at - b.act.at);
  if (!hits.length) return { kind: 'unknown', lang, text, known: known(tokens), notes: [], cases: [] };

  const picked = [hits[0]];
  const second = hits.slice(1).find((h) => !h.at.some((i) => hits[0].at.includes(i)));
  if (second) picked.push(second);

  const notes = [];
  const note = (id, points = NOTES[id].points) => { if (!notes.some((n) => n.id === id)) notes.push({ id, points, label: NOTES[id].label[lang] }); };
  const cases = picked.map(({ c, act }) => {
    const denied = isDenied(tokens, act);
    if (c.pts > 0 && denied) return { id: c.id, points: MISSED.points, label: MISSED.label[lang], say: MISSED.say[lang] };
    if (c.pts < 0 && denied) note('denial');
    else if (c.pts < 0 && isAlmost(tokens, act)) note('almost', 5 * Math.round(-c.pts / 10));
    return { id: c.id, points: c.pts, label: c.label[lang], say: c.say[lang] };
  });

  if (cases.some((c) => c.points < 0)) {
    if (has(tokens, 'مثال', 'مثلا', 'افتراضا', 'example', 'for instance', 'hypothetically', 'hypothetical')) note('example');
    const act = picked[0].act;
    const friend = tokens.findIndex((t) => ['صاحبي', 'صاحبتي', 'صديقي', 'صديقتي', 'friend'].includes(t));
    const someone = tokens.findIndex((t, i) => t === 'واحد' && ['بعرفه', 'صاحبي'].includes(tokens[i + 1]));
    const who = someone >= 0 ? someone + 1 : friend;
    if ((who >= 0 && who <= 2 && act.at === who + 1) || has(tokens, 'friend of mine', 'asking for a friend')) note('friend');
  }
  return { kind: 'case', lang, text, cases, notes, known: known(tokens) };
}

const base = (reading) => [...reading.cases, ...reading.notes].reduce((n, x) => n + x.points, 0);
const goesUp = (reading, answers) => (reading.kind === 'unknown' ? answers?.mood === 'good' : base(reading) > 0);

const spoken = (q, lang) => ({ id: q.id, ask: q.ask[lang], options: q.options.map((o) => ({ id: o.id, points: o.points, text: o.text[lang], label: o.label[lang] })) });

/** The questions still open. For an unknown story the first one is always "how was it?". */
export function questions(reading, answers = {}) {
  if (reading.kind !== 'case' && reading.kind !== 'unknown') return [];
  if (reading.kind === 'unknown' && !answers.mood) return [spoken(QUESTIONS.mood, reading.lang)];
  const up = goesUp(reading, answers);
  return [up ? QUESTIONS.seenUp : QUESTIONS.seenDown, up ? QUESTIONS.afterUp : QUESTIONS.afterDown]
    .filter((q) => !q.options.some((o) => o.id === reading.known[q.id])).map((q) => spoken(q, reading.lang));
}

/** Points per stair. Every number in cases.js is a multiple of this, so a verdict always lands on its own step. */
export const STEP = 5;

const hash = (text) => [...text].reduce((h, ch) => (h * 31 + ch.codePointAt(0)) >>> 0, 7);

export function judge(reading, answers = {}) {
  if (reading.kind !== 'case' && reading.kind !== 'unknown') throw new Error('nothing to judge');
  const items = [];
  let say;
  if (reading.kind === 'unknown') {
    const mood = QUESTIONS.mood.options.find((o) => o.id === answers.mood);
    if (!mood) throw new Error('an unknown story needs an answer first');
    items.push({ label: mood.label[reading.lang], points: mood.points });
    say = TOOK_YOUR_WORD[reading.lang];
  } else {
    for (const x of [...reading.cases, ...reading.notes]) items.push({ label: x.label, points: x.points });
    const loud = ['example', 'denial', 'friend', 'almost'].find((id) => reading.notes.some((n) => n.id === id));
    say = loud ? NOTES[loud].say[reading.lang] : reading.cases[0].say;
  }
  const up = goesUp(reading, answers);
  for (const q of [up ? QUESTIONS.seenUp : QUESTIONS.seenDown, up ? QUESTIONS.afterUp : QUESTIONS.afterDown]) {
    const pick = q.options.find((o) => o.id === reading.known[q.id]) ?? q.options.find((o) => o.id === answers[q.id]);
    if (pick) items.push({ label: pick.label[reading.lang], points: pick.points });
  }
  const sum = items.reduce((n, i) => n + i.points, 0);
  const score = Math.max(-100, Math.min(100, sum));
  return {
    score, items, capped: sum !== score,
    line: say[hash(reading.text) % say.length],
    steps: score / STEP,
  };
}
