// The story-sized picture (1080×1920) people send.
import { drawScene, stillState, COLORS } from './stage.js';

const wrap = (ctx, text, width, max) => {
  const lines = ['']; 
  for (const word of text.split(/\s+/)) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (ctx.measureText(next).width <= width || !lines.at(-1)) lines[lines.length - 1] = next; else lines.push(word);
  }
  if (lines.length > max) { lines.length = max; lines[max - 1] = lines[max - 1].replace(/\s*\S*$/, '') + '…'; }
  return lines;
};
export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

export async function drawCard({ story, verdict, link, lang = 'en' }, W = 1080, H = 1920) {
  await Promise.all(['900 100px Cairo', '500 40px "IBM Plex Sans Arabic"', '700 40px "IBM Plex Sans Arabic"'].map((f) => document.fonts.load(f, 'Aura −17 أورا').catch(() => {})));
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = canvas.getContext('2d');
  const state = stillState(verdict.steps), M = 84;
  drawScene(ctx, { w: W, h: H, scale: 3.1, x: state.person.x, y: state.person.y, sx: verdict.steps > 0 ? W * .56 : W * .38, sy: H * .6 }, state);
  const floor = H * .7; ctx.fillStyle = COLORS.ink; ctx.fillRect(0, floor, W, H - floor);
  const ar = lang === 'ar', side = ar ? W - M : M;
  const text = (t, x, y, font, color = COLORS.ink, dir = 'ltr') => { ctx.font = font; ctx.fillStyle = color; ctx.direction = dir; ctx.textAlign = x <= M ? 'left' : 'right'; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, x, y); };
  text('Aura Judge', M, 150, '900 52px Cairo, sans-serif');
  text(signed(verdict.score), M - 14, 470, '900 370px Cairo, sans-serif');
  const small = '500 44px "IBM Plex Sans Arabic", sans-serif'; ctx.font = small;
  const told = wrap(ctx, ar ? `«${story}»` : `“${story}”`, W - 2 * M, 2);
  told.forEach((l, i) => text(l, side, floor + 92 + i * 62, small, COLORS.wall, ar ? 'rtl' : 'ltr'));
  ctx.font = '900 66px Cairo, sans-serif';
  const lines = wrap(ctx, verdict.line, W - 2 * M, 2);
  lines.forEach((l, i) => text(l, side, floor + 92 + told.length * 62 + 50 + i * 90, '900 66px Cairo, sans-serif', COLORS.wall, ar ? 'rtl' : 'ltr'));
  text(link, side, H - 84, '500 40px "IBM Plex Sans Arabic", sans-serif', COLORS.wall);
  return canvas;
}

/** Drawn as soon as the verdict is in: phones only open the share sheet if it is asked for right at the tap. */
export async function makePicture(data) {
  const canvas = await drawCard(data);
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
  return new File([blob], 'aura.png', { type: 'image/png' });
}

/** Share if the phone can, otherwise save the picture. Says which one happened. */
export async function sharePicture(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'saved';
}
