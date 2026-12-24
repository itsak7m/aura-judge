import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, read, questions, judge } from '../js/judge.js';

const ids = (t) => { const r = read(t); return r.kind === 'case' ? r.cases.map((c) => c.id) : [r.kind]; };
const top = (t) => ids(t)[0];

test('normalize unifies spelling, stretching and punctuation', () => {
  assert.equal(normalize('وقعــــت عن الدَّرَج!!'), 'وقعت عن الدرج');
  assert.equal(normalize('أكييييد'), 'اكيد');
  assert.equal(normalize('محاضرة، مقهى'), 'محاضره مقهي');
});

// what a person writes -> what the judge must understand
const SAID = {
  'وقعت عن الدرج': 'fall-stairs',
  'وقعت عن الدرج قدام كل الكلية': 'fall-stairs',
  'تزحلقت عالدرج بالجامعة': 'fall-stairs',
  'طحت من الدرج وانا نازل': 'fall-stairs',
  'تفركشت بالشارع': 'fall',
  'وقعت بالباص لما كبس بريك': 'fall',
  'وقعت بحبها': 'fall-love',
  'وقع تلفوني وانكسرت الشاشة': 'phone-drop',
  'كبيت القهوة على حالي': 'spill',
  'انكبت الشاي عاللابتوب': 'spill',
  'لوحت لواحد وطلع مش إلي': 'wave',
  'رديت السلام على حدا بسلم عاللي وراي': 'wave',
  'بعتت المسج للشخص الغلط': 'wrong-chat',
  'بعثت سكرين المحادثة لنفس الشخص': 'screenshot',
  'ناديت المعلمة ماما': 'mama',
  'حكيت للدكتور يابا': 'mama',
  'ضليت ادفش الباب ومكتوب اسحب': 'door',
  'خبطت بالباب القزاز': 'glass-door',
  'الجرسون حكالي صحتين حكيتله وانت كمان': 'you-too',
  'رن تلفوني بنص المحاضرة': 'phone-rang',
  'اشتغل صوت الريل بالمحاضرة': 'phone-rang',
  'دخلت متأخر عالمحاضرة': 'late',
  'قعدت بمحاضرة مش محاضرتي ساعة كاملة': 'wrong-class',
  'فتت عالحمام الغلط': 'wrong-toilet',
  'سألت وين القاعة ودلوني غلط': 'misled',
  'ضعت بالجامعة أول يوم': 'lost',
  'حملت مادة الكالكولاس': 'fail-exam',
  'رسبت بالامتحان': 'fail-exam',
  'نسيت انه عندي امتحان': 'forgot-exam',
  'غشيت بالامتحان وانمسكت': 'cheat-caught',
  'غشيت بالكويز': 'cheat',
  'حكتلي انت زي أخوي': 'like-brother',
  'رفضتني': 'rejected',
  'طنشني ومارد علي': 'ignored',
  'حطيت لايك بالغلط على صورة قديمة': 'old-like',
  'بنطلوني انشق بالجامعة': 'clothes',
  'كان في بقدونس على سناني طول المحاضرة': 'teeth',
  'ركضت ورا الباص وراح': 'bus',
  'قعدت بجهة الشمس بالباص': 'bus-sun',
  'نسيت اسم الزلمة اللي بحكي معه': 'forgot-name',
  'حرقت الاكل': 'burnt-food',
  'حرقت ESP32': 'burnt-board',
  'كان المايك مفتوح وانا بغني': 'mic',
  'نمت بالمحاضرة': 'slept',
  'نسيت الحكي بنص البرزنتيشن': 'presentation',
  'مديت ايدي أسلم عليه وما شافني': 'handshake',
  'بمشي على لون بلاط معين بالجامعة': 'tiles',
  'الحلاق خربلي شعري': 'haircut',
  'خبطت السيارة بالرصيف': 'car',
  'عصفور عملها علي': 'bird',
  'خسرت شدة': 'lost-game',
  'قمت عن مكاني لختيار بالباص': 'gave-seat',
  'ساعدت ختيارة تحمل الأغراض': 'helped',
  'نجحت بالمادة': 'passed',
  'جبت فل مارك': 'full-mark',
  'نجحت بفحص السواقة': 'licence',
  'دفعت عن كل صحابي': 'paid',
  'الكود اشتغل من أول مرة': 'first-try',
  'صلحت اللابتوب': 'fixed',
  'عملت موقع': 'built',
  'سجلت هدف': 'goal',
  'اعتذرت من صاحبي': 'apology',
  'دافعت عن صاحبي': 'defended',
  'حكيتلها بحبك': 'confessed',
  'مسكت الكاسة قبل ما توقع': 'catch',
  'صفيت السيارة من أول مرة': 'parked',
  'فزت بالمسابقة': 'won',
  'صحيت قبل المنبه': 'woke-early',
  'لقيت محفظة ورجعتها لصاحبها': 'returned',
  'طعميت بسة بالشارع': 'fed-cat',
  'كنت ماشي ودخلت بعامود': 'pole',
  'حكيت نكتة وما حدا ضحك': 'joke-flop',
  'حكيت نكتة والكل ضحك': 'joke-hit',
  'رجعت الفكة الزيادة للبياع': 'change-back',
  'صار معي موقف بخزي': 'w-shame',
};
for (const [said, id] of Object.entries(SAID)) {
  test(`understands: ${said}`, () => assert.equal(top(said), id));
}

test('signs match the story', () => {
  const s = (t) => Math.sign(judge(read(t), {}).score);
  assert.equal(s('وقعت عن الدرج'), -1);
  assert.equal(s('ساعدت ختيارة تحمل الأغراض'), 1);
  assert.equal(s('الكود اشتغل من أول مرة'), 1);
});

test('the old bug stays dead: falling down the stairs never pays', () => {
  for (const seen of ['none', 'one', 'all', 'wrong']) for (const after of ['ignored', 'laughed', 'ran', 'explained'])
    assert.ok(judge(read('وقعت عن الدرج'), { seen, after }).score < 0);
});

test('words that only look like a fall', () => {
  assert.notEqual(top('عملت موقع جديد'), 'fall');
  assert.notEqual(top('توقعت أنجح'), 'fall');
  assert.equal(read('وقعت عقد شغل').cases?.some((c) => c.id === 'fall') ?? false, false);
  assert.equal(ids('شربت مي كبيرة')[0], 'unknown');
});

test('denial is heard as denial, and it costs', () => {
  const plain = judge(read('وقعت'), {}).score;
  for (const t of ['ما وقعت', 'لا احم انا ما وقعت بس بحكي مثال', 'عمري ما وقعت', 'ماوقعت', 'ما وقعتش']) {
    const r = read(t);
    assert.equal(r.kind, 'case', t);
    assert.ok(r.notes.some((n) => n.id === 'denial'), t);
    assert.ok(judge(r, {}).score < plain, t);
  }
  assert.ok(read('لا احم انا ما وقعت بس بحكي مثال').notes.some((n) => n.id === 'example'));
});

test('ما that is not a negation', () => {
  for (const t of ['بعد ما وقعت كملت', 'أول ما وقعت ضحكوا', 'قبل ما أوصل وقعت'])
    assert.ok(!read(t).notes.some((n) => n.id === 'denial'), t);
});

test('the famous friend', () => {
  assert.ok(read('واحد صاحبي وقع عن الدرج').notes.some((n) => n.id === 'friend'));
  assert.ok(!read('وقعت قدام صاحبي').notes.some((n) => n.id === 'friend'));
});

test('a good thing that did not happen is not a win', () => {
  assert.ok(judge(read('ما ساعدته'), {}).score < 0);
  assert.ok(judge(read('ما نجحت بالمادة'), {}).score < 0);
});

test('almost is cheaper than really', () => {
  const almost = judge(read('كنت رح أوقع عن الدرج'), {}).score;
  assert.ok(almost < 0 && almost > judge(read('وقعت عن الدرج'), {}).score);
});

test('two things in one story both count', () => {
  const r = read('ساعدت ختيار وبعدين وقعت عن الدرج');
  assert.deepEqual(r.cases.map((c) => c.id).sort(), ['fall-stairs', 'helped']);
});

test('does not ask what was already written', () => {
  const asked = (t) => questions(read(t)).map((q) => q.id);
  assert.deepEqual(asked('وقعت عن الدرج'), ['seen', 'after']);
  assert.deepEqual(asked('وقعت عن الدرج قدام الكل'), ['after']);
  assert.deepEqual(asked('وقعت عن الدرج وما حدا شافني'), ['after']);
  assert.deepEqual(asked('وقعت عن الدرج قدام الكل وهربت'), []);
});

test('when it does not understand it asks, and never invents', () => {
  const r = read('اليوم فلفل بنفسجي طار');
  assert.equal(r.kind, 'unknown');
  assert.equal(questions(r)[0].id, 'mood');
  assert.ok(judge(r, { mood: 'bad' }).score < 0);
  assert.ok(judge(r, { mood: 'good' }).score > 0);
  assert.throws(() => judge(r, {}));
});

test('heavy things are not scored', () => {
  for (const t of ['بدي أنتحر', 'بدي اموت', 'أذيت حالي']) assert.equal(read(t).kind, 'care', t);
  for (const t of ['مات أبوي', 'ستي توفت', 'عمي معه سرطان', 'أبوي بضربني', 'وقعت عن الدرج ورحت عالمستشفى']) assert.equal(read(t).kind, 'care', t);
  assert.equal(read('بدي أنتحر').care, 'danger');
});

test('dying of laughter is not heavy', () => {
  for (const t of ['وقعت وصاحبي مات من الضحك', 'وقعت وكنت بدي اموت من الاحراج', 'ماتت بطارية تلفوني'])
    assert.notEqual(read(t).kind, 'care', t);
});

test('empty input', () => { assert.equal(read('   ').kind, 'empty'); assert.equal(read('؟؟!').kind, 'empty'); });

test('same story, same verdict; items explain the number; score stays on the stairs', () => {
  for (const said of [...Object.keys(SAID), 'لا احم انا ما وقعت بس بحكي مثال'])
    for (const seen of ['none', 'one', 'all', 'wrong']) for (const after of ['ignored', 'laughed', 'ran', 'explained', 'kept', 'hinted', 'posted']) {
      const r = read(said);
      const known = questions(r).map((q) => q.id);
      const a = { seen, after };
      for (const q of questions(r)) if (!q.options.some((o) => o.id === a[q.id])) a[q.id] = q.options[0].id;
      const v = judge(r, a);
      assert.deepEqual(v, judge(read(said), a));
      const sum = v.items.reduce((n, i) => n + i.points, 0);
      assert.equal(v.score, Math.max(-100, Math.min(100, sum)));
      assert.equal(v.capped, sum !== v.score);
      assert.ok(v.line && v.items.length >= 1 && v.items.every((i) => i.label));
      assert.ok(Number.isInteger(v.steps) && Math.abs(v.steps) <= 20);
      assert.equal(v.steps * 5, v.score);
      assert.ok(known.length <= 2);
    }
});

test('wide nets never beat a real story', () => {
  assert.deepEqual(ids('بعتت المسج للشخص الغلط'), ['wrong-chat']);
  assert.notEqual(top('بعثت سي في فيه غلط املائي'), 'wrong-chat');
});

test('serious things never get a number', () => {
  for (const t of ['بدي اقتل نفسي', 'تعبت من حياتي', 'حاولت اجرح حالي']) assert.equal(read(t).care, 'danger', t);
  for (const t of ['تنمروا علي بالمدرسة', 'أهلي تطلقوا', 'توفى سيدي', 'في حدا ببتزني']) assert.equal(read(t).kind, 'care', t);
});

test('words that only look serious stay in the game', () => {
  for (const t of ['مت من الضحك', 'بطارية تلفوني ماتت', 'بدي أموت من الجوع', 'عملية حسابية غلط بالامتحان', 'هددني أخوي يحكي لأمي']) assert.notEqual(read(t).kind, 'care', t);
});

// ---------- English ----------
const EN = {
  'I fell down the stairs in front of everyone': 'fall-stairs',
  'tripped on the stairs at uni': 'fall-stairs',
  'I slipped in the mall': 'fall',
  'I fell in love with my classmate': 'fall-love',
  'dropped my phone on my face': 'phone-drop',
  'spilled coffee on my shirt': 'spill',
  'I waved back at a stranger': 'wave',
  'waved at someone who was waving at the person behind me': 'wave',
  'sent the message to the wrong person': 'wrong-chat',
  'sent the screenshot to the same person': 'screenshot',
  'I called my teacher mom': 'mama',
  'pushed a door that says pull': 'door',
  'walked into a glass door': 'glass-door',
  'the waiter said enjoy your meal and I said you too': 'you-too',
  'my phone rang in the middle of the lecture': 'phone-rang',
  'I was late to class': 'late',
  'sat in the wrong lecture for an hour': 'wrong-class',
  "walked into the women's bathroom": 'wrong-toilet',
  'they told me the wrong building because I was a freshman': 'misled',
  'I got lost on campus': 'lost',
  'I failed my driving test': 'fail-licence',
  'I failed calculus': 'fail-exam',
  "I didn't pass the exam": 'fail-exam',
  'forgot I had an exam': 'forgot-exam',
  'cheated on the exam and got caught': 'cheat-caught',
  "she said I'm like a brother to her": 'like-brother',
  'got rejected': 'rejected',
  'he left me on read': 'ignored',
  "she didn't reply": 'ignored',
  'accidentally liked an old photo from 2019': 'old-like',
  'my pants ripped in class': 'clothes',
  'sat on the sunny side of the bus': 'bus-sun',
  'missed the bus': 'bus',
  'forgot his name while talking to him': 'forgot-name',
  'burned the rice': 'burnt-food',
  'I burned my arduino': 'burnt-board',
  'the mic was on': 'mic',
  'fell asleep in the lecture': 'slept',
  'I only step on one color of tiles': 'tiles',
  'the barber ruined my hair': 'haircut',
  'told a joke and nobody laughed': 'joke-flop',
  'told a joke and everyone laughed': 'joke-hit',
  'gave my seat to an old lady on the bus': 'gave-seat',
  'helped an old man cross the street': 'helped',
  'I passed the exam': 'passed',
  'got my license': 'licence',
  'my code worked first try': 'first-try',
  'fixed my laptop': 'fixed',
  'I built a robot': 'built',
  'found a wallet and returned it': 'returned',
  'fed a street cat': 'fed-cat',
  'she said yes': 'accepted',
  'I farted in the library': 'noise',
  'I said love you to my boss on the phone': 'love-you',
  'my card got declined on a date': 'declined',
  'I talked for 10 minutes on mute': 'muted',
  'walked around with toilet paper on my shoe': 'toilet-paper',
  'got stuck in the elevator with my ex': 'elevator',
  'choked on water in the interview': 'choked',
  'dropped my tray in the cafeteria and everyone clapped': 'dropped',
  'I asked for her number and she gave me a fake one': 'rejected',
  'I got a job at a cafe': 'w-win',
  'I ran for the bus and it left': 'bus',
  'I sent my friend a birthday gift': 'gift',
  'fell down the stairs': 'fall-stairs',
  'Waved at a stranger': 'wave',
  'Fed a cat': 'fed-cat',
  'stood up for a kid who was being bullied': 'defended',
};
for (const [text, id] of Object.entries(EN)) test(`en: ${text}`, () => assert.equal(read(text).cases?.[0]?.id, id));

test('en: saying it did not happen costs more, and so does the example', () => {
  const plain = judge(read('I fell down the stairs')).score;
  const denied = read("I didn't fall down the stairs, just an example");
  assert.deepEqual(denied.notes.map((n) => n.id).sort(), ['denial', 'example']);
  assert.ok(judge(denied).score < plain);
  assert.ok(judge(read('I almost fell down the stairs')).score > plain);
  assert.ok(read('my friend fell down the stairs').notes.some((n) => n.id === 'friend'));
});

test('en: what the story already says is not asked again', () => {
  assert.deepEqual(questions(read('I fell down the stairs in front of everyone and ran away')), []);
});

test('en: serious things never get a number, figures of speech do', () => {
  for (const t of ['I want to die', 'I want to kill myself', 'I wanted to die']) assert.equal(read(t).care, 'danger', t);
  for (const t of ['my grandpa died', 'I was bullied at school', 'my parents got divorced', 'I broke my leg', 'she passed away']) assert.equal(read(t).kind, 'care', t);
  for (const t of ['I died laughing', 'I almost died of embarrassment', 'my phone died in the exam', 'I fell down the stairs and wanted to die', 'I died inside when he read it']) assert.notEqual(read(t).kind, 'care', t);
});

test('every answer comes back in the language of the story', () => {
  const arabic = /[\u0621-\u064A]/;
  const all = (text, answers) => { const r = read(text), v = judge(r, answers); return [v.line, ...v.items.map((i) => i.label), ...questions(r).flatMap((q) => [q.ask, ...q.options.map((o) => o.text)])]; };
  const answers = { mood: 'bad', seen: 'all', after: 'laughed' };
  for (const t of ['وقعت عن الدرج', 'ما وقعت عن الدرج بس بحكي مثال', 'طعميت بسة', 'طرطقت الفلافل بالمنقلة', 'وقعت عن الـstairs']) for (const s of all(t, answers)) assert.match(s, arabic, `${t} > ${s}`);
  for (const t of ['I fell down the stairs', "I didn't fall, just an example", 'fed a cat', 'the falafel protractor incident']) for (const s of all(t, answers)) assert.doesNotMatch(s, arabic, `${t} > ${s}`);
  assert.match(read('بدي اموت').say, arabic);
  assert.doesNotMatch(read('I want to die').say, arabic);
});

const MIXED = {
  'وقعت عن الدرج in front of everyone': 'fall-stairs',
  'وقعت عن الـstairs': 'fall-stairs',
  'بعتت screenshot لنفس الشخص': 'screenshot',
  'رسبت بالـexam': 'fail-exam',
  'كبيت coffee على حالي': 'spill',
  'missed الباص': 'bus',
};
for (const [text, id] of Object.entries(MIXED)) test(`mix: ${text}`, () => { const r = read(text); assert.equal(r.cases?.[0]?.id, id); assert.equal(r.lang, 'ar'); });

test('mix: who saw it is understood in either language', () => {
  assert.equal(read('وقعت عن الدرج in front of everyone').known.seen, 'all');
});

test('every story speaks both languages', async () => {
  const { CASES, QUESTIONS, NOTES, CARE, MISSED, TOOK_YOUR_WORD } = await import('../js/cases.js');
  const arabic = /[\u0621-\u064A]/;
  const pairs = [...CASES.flatMap((c) => [c.label, c.say]), ...Object.values(QUESTIONS).flatMap((q) => [q.ask, ...q.options.flatMap((o) => [o.text, o.label])]), ...Object.values(NOTES).flatMap((n) => [n.label, n.say]), ...Object.values(CARE), MISSED.label, MISSED.say, TOOK_YOUR_WORD];
  for (const p of pairs) { for (const s of [p.ar].flat()) assert.match(s, arabic); for (const s of [p.en].flat()) assert.doesNotMatch(s, arabic); }
  for (const c of CASES) { assert.ok(Number.isInteger(c.pts / 5), c.id); assert.ok(c.ar.length && c.en.length, c.id); }
});
