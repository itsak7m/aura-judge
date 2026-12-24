// The "get the app" button. Browsers that can install do it in one tap; the others get the steps.
const $ = (id) => document.getElementById(id);
const ua = navigator.userAgent;
const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const STEPS = {
  inside: ['النقط الثلاث فوق', 'Open in browser', 'تحميل الـApp من هناك'],
  apple: ['زر المشاركة، المربع اللي فيه سهم لفوق', 'Add to Home Screen', 'Add'],
  other: ['قائمة المتصفح، النقط الثلاث', 'Install app أو Add to Home Screen'],
};
let offer = null;
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

$('get').hidden = installed();
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; });
addEventListener('appinstalled', () => { $('get').hidden = true; });

$('get').onclick = async () => {
  if (offer) {
    const asked = offer; offer = null;
    try {
      await asked.prompt();
      if ((await asked.userChoice).outcome === 'accepted') $('get').hidden = true;
      return;
    } catch { /* the browser said no: show the steps instead */ }
  }
  const steps = STEPS[/Instagram|FBAN|FBAV|TikTok|musical_ly|Snapchat/.test(ua) ? 'inside' : apple ? 'apple' : 'other'];
  $('howSteps').replaceChildren(...steps.map((s) => Object.assign(document.createElement('li'), { textContent: s })));
  $('how').showModal();
};
$('how').addEventListener('click', (e) => { if (e.target === $('how')) $('how').close(); });

if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
