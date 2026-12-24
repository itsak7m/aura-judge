// The page itself is a mix. Once a story is told, everything follows the language it was told in.
export const WORDS = {
  ar: {
    heard: (labels) => `فهمت: ${labels.join('، و')}.`,
    no: 'لأ، مش هيك',
    moved(steps) {
      const n = Math.abs(steps);
      if (!n) return 'ضليت مكانك.';
      const count = n === 1 ? 'درجة' : n === 2 ? 'درجتين' : n <= 10 ? `${n} درجات` : `${n} درجة`;
      return `${steps < 0 ? 'نزلت' : 'طلعت'} ${n === 20 ? 'الدرج كله' : count}.`;
    },
    fell: 'واحد واقع على الدرج ورافع إبهامه', climbed: 'واحد طلع الدرج وواقف بثقة', stayed: 'واحد واقف على البسطة',
    total: 'المجموع', totalCapped: 'المجموع، وخلص الدرج',
    share: 'مشاركة الحكم', again: 'موقف ثاني', back: 'رجوع',
    saved: 'الصورة نزلت على جهازك.', failed: 'الصورة ما زبطت. سكرينشوت بيمشي الحال.',
  },
  en: {
    heard: (labels) => `Got it: ${labels.join(', and ')}.`,
    no: "No, that's not it",
    moved(steps) {
      const n = Math.abs(steps), way = steps < 0 ? 'down' : 'up';
      if (!n) return "You didn't move.";
      return n === 20 ? `All the way ${way}.` : `${n} ${n === 1 ? 'step' : 'steps'} ${way}.`;
    },
    fell: 'Someone lying on the stairs with a thumb up', climbed: 'Someone standing proudly up the stairs', stayed: 'Someone shrugging on the landing',
    total: 'Total', totalCapped: 'Total. The stairs ran out',
    share: 'Share the verdict', again: 'Another one', back: 'Back',
    saved: 'The picture is on your device.', failed: "The picture didn't work. A screenshot will do.",
  },
};
