import { CITY_VISTA_FILES } from '@/data/cityArtwork';
import { CITY_PROFILES } from '@/data/cityProfiles';
import type { OneYearPlayer } from '@/data/oneYearEngine';

export const SHARE_CARD_WIDTH = 1200;
export const SHARE_CARD_HEIGHT = 630;

export interface YearShareCardData {
  player: OneYearPlayer;
  roleTitle: string;
  epithet: string;
  score: number;
  goalLine: string;
  endingLine: string;
  closestBond: string | null;
}

export type ShareOutcome = 'shared' | 'copied' | 'saved' | 'cancelled';

type CardImage = CanvasImageSource & { width: number; height: number };

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Shrinks the font until the text fits, so a long player name can't run off the card. */
function fillFitted(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  size: number,
  font: (px: number) => string,
) {
  let px = size;
  ctx.font = font(px);
  while (px > 18 && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    ctx.font = font(px);
  }
  ctx.fillText(text, x, y, maxWidth);
}

export function drawYearShareCard(
  ctx: CanvasRenderingContext2D,
  data: YearShareCardData,
  cityImage: CardImage | null,
) {
  const W = SHARE_CARD_WIDTH;
  const H = SHARE_CARD_HEIGHT;
  const { player } = data;
  const { palette } = CITY_PROFILES[player.city];
  const left = 72;

  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(1, '#050509');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  if (cityImage) {
    const scale = Math.max(W / cityImage.width, H / cityImage.height);
    const w = cityImage.width * scale;
    const h = cityImage.height * scale;
    ctx.drawImage(cityImage, (W - w) / 2, (H - h) / 2, w, h);
  }

  // Dark on the left, where the words are; the city stays visible on the right
  const shade = ctx.createLinearGradient(0, 0, W, 0);
  shade.addColorStop(0, 'rgba(4,6,12,0.94)');
  shade.addColorStop(0.55, 'rgba(4,6,12,0.8)');
  shade.addColorStop(1, 'rgba(4,6,12,0.3)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(251,191,36,0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`ONE YEAR IN ${player.city.toUpperCase()}`, left, 100);

  ctx.fillStyle = '#ffffff';
  fillFitted(ctx, player.name, left, 176, 700, 68, (px) => `700 ${px}px "Playfair Display", Georgia, serif`);

  ctx.fillStyle = '#a5f3fc';
  fillFitted(ctx, data.epithet, left, 222, 700, 30, (px) => `600 ${px}px "Plus Jakarta Sans", sans-serif`);

  ctx.fillStyle = '#d4d4d8';
  ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${data.roleTitle} · ${data.goalLine}`, left, 260, 760);

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'italic 400 26px "Newsreader", Georgia, serif';
  wrapText(ctx, data.endingLine, 700)
    .slice(0, 3)
    .forEach((line, i) => ctx.fillText(line, left, 316 + i * 36));

  const stats: Array<[string, string]> = [
    ['CASH', `${player.cash < 0 ? '-' : ''}$${Math.abs(player.cash).toLocaleString('en-US')}`],
    ['CAREER', String(player.career)],
    ['BELONGING', String(player.belonging)],
    ['ENERGY', String(player.energy)],
  ];
  stats.forEach(([label, value], i) => {
    const x = left + i * 172;
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.fillText(value, x, 478, 160);
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(label, x, 504);
  });

  if (data.closestBond) {
    ctx.fillStyle = '#d4d4d8';
    ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Closest to ${data.closestBond}`, left, 562, 700);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 104px "JetBrains Mono", monospace';
  ctx.fillText(`${data.score}%`, W - left, 180);
  ctx.fillStyle = '#e4e4e7';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('YEAR SCORE', W - left, 214);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('IF by Upcurious', W - left, 562);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Resolves to null when the browser can't draw or export the picture. */
export async function createYearShareCard(data: YearShareCardData): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_CARD_WIDTH;
  canvas.height = SHARE_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const [cityImage] = await Promise.all([
    loadImage(CITY_VISTA_FILES[data.player.city]),
    document.fonts?.ready,
  ]);
  drawYearShareCard(ctx, data, cityImage);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/** Phones open their share sheet, computers copy the picture, and anything else downloads it. */
export async function shareYearCard(blob: Blob, playerName: string): Promise<ShareOutcome> {
  const slug = playerName.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  const file = new File([blob], `if-${slug || 'my-year'}.png`, { type: 'image/png' });

  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
    }
  }

  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return 'copied';
  } catch {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'saved';
  }
}
