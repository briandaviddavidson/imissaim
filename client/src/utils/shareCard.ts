import { expandAwayVariables } from '@shared/types';

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawBevelRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  inset = false,
  fill = '#c0c0c0'
) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);

  const tlOuter = inset ? '#808080' : '#ffffff';
  const brOuter = inset ? '#ffffff' : '#000000';
  const tlInner = inset ? '#000000' : '#dfdfdf';
  const brInner = inset ? '#dfdfdf' : '#808080';

  ctx.fillStyle = tlOuter;
  ctx.fillRect(x, y, w, 3);
  ctx.fillRect(x, y, 3, h);

  ctx.fillStyle = brOuter;
  ctx.fillRect(x, y + h - 3, w, 3);
  ctx.fillRect(x + w - 3, y, 3, h);

  ctx.fillStyle = tlInner;
  ctx.fillRect(x + 3, y + 3, w - 6, 2);
  ctx.fillRect(x + 3, y + 3, 2, h - 6);

  ctx.fillStyle = brInner;
  ctx.fillRect(x + 3, y + h - 5, w - 6, 2);
  ctx.fillRect(x + w - 5, y + 3, 2, h - 6);
}

function drawWalkingBuddy(ctx: CanvasRenderingContext2D, bx: number, by: number, size: number) {
  const s = size / 48;
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(s, s);

  // Royal blue square badge
  ctx.fillStyle = '#003399';
  ctx.fillRect(0, 0, 48, 48);

  // Tiny white speech bubble
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(31, 7);
  ctx.lineTo(44, 7);
  ctx.lineTo(44, 17);
  ctx.lineTo(36, 17);
  ctx.lineTo(33, 20);
  ctx.lineTo(33, 17);
  ctx.lineTo(31, 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#003399';
  for (const cx of [35, 38, 41]) {
    ctx.beginPath();
    ctx.arc(cx, 12, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Limbs helper
  const drawLimb = (x1: number, y1: number, x2: number, y2: number, w: number) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#FFD200';
    ctx.lineWidth = w - 2.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  drawLimb(17, 25, 9.5, 29, 5.4);
  drawLimb(19.5, 32, 14, 40, 5.6);
  drawLimb(25, 32, 31, 40, 5.6);

  // Sneakers
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(13, 41.2, 4.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(32.5, 41.2, 4.8, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Torso
  ctx.fillStyle = '#FFD200';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(16, 21.5, 12, 12.5, 5);
  ctx.fill();
  ctx.stroke();

  drawLimb(26.5, 25, 33, 20.5, 5.4);

  // Head
  ctx.fillStyle = '#FFD200';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(22.2, 14, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes & smile
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(20.2, 12.8, 1.3, 0, Math.PI * 2);
  ctx.arc(25.2, 12.8, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(19.5, 16.6);
  ctx.quadraticCurveTo(22.8, 19.2, 26, 16.4);
  ctx.stroke();

  ctx.restore();
}

export function downloadAwayMessageCard(params: {
  screenName: string;
  awayTitle: string;
  awayBody: string;
}): void {
  const { screenName, awayTitle, awayBody } = params;
  const W = 1080;
  const H = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Classic Windows 98 Teal Desktop background
  ctx.fillStyle = '#008080';
  ctx.fillRect(0, 0, W, H);

  // Subtle retro dithered vignette
  const grad = ctx.createRadialGradient(W * 0.3, H * 0.25, 80, W * 0.5, H * 0.5, W * 0.8);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Main beveled Win98 window
  const winX = 76;
  const winY = 126;
  const winW = W - 152;
  const winH = H - 252;

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(winX + 12, winY + 14, winW, winH);
  drawBevelRect(ctx, winX, winY, winW, winH, false, '#c0c0c0');

  // Title bar gradient
  const tbX = winX + 8;
  const tbY = winY + 8;
  const tbW = winW - 16;
  const tbH = 56;
  const tbGrad = ctx.createLinearGradient(tbX, tbY, tbX + tbW, tbY);
  tbGrad.addColorStop(0, '#000080');
  tbGrad.addColorStop(1, '#1084d0');
  ctx.fillStyle = tbGrad;
  ctx.fillRect(tbX, tbY, tbW, tbH);

  // Title bar text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px Tahoma, Arial, sans-serif';
  ctx.fillText(`Away Message — ${screenName}`, tbX + 20, tbY + 37);

  // Classic window control buttons (minimize, close)
  drawBevelRect(ctx, tbX + tbW - 94, tbY + 10, 38, 36, false, '#c0c0c0');
  drawBevelRect(ctx, tbX + tbW - 48, tbY + 10, 38, 36, false, '#c0c0c0');
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 26px Tahoma, Arial, sans-serif';
  ctx.fillText('_', tbX + tbW - 82, tbY + 33);
  ctx.fillText('×', tbX + tbW - 38, tbY + 36);

  // Header row inside window (Mascot + Screen Name + Status pill)
  const contentX = winX + 34;
  const headerY = tbY + tbH + 30;
  drawBevelRect(ctx, contentX, headerY, 128, 128, true, '#003399');
  drawWalkingBuddy(ctx, contentX + 5, headerY + 5, 118);

  ctx.fillStyle = '#000080';
  ctx.font = 'bold 46px Tahoma, Arial, sans-serif';
  ctx.fillText(screenName, contentX + 154, headerY + 54);

  // Yellow Away badge
  ctx.fillStyle = '#FFF3A1';
  ctx.fillRect(contentX + 154, headerY + 72, 340, 44);
  ctx.strokeStyle = '#B59500';
  ctx.lineWidth = 2;
  ctx.strokeRect(contentX + 154, headerY + 72, 340, 44);
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 24px Tahoma, Arial, sans-serif';
  ctx.fillText(`AWAY: ${awayTitle.slice(0, 22)}`, contentX + 172, headerY + 102);

  // Sunken white message box
  const boxX = contentX;
  const boxY = headerY + 158;
  const boxW = winW - 68;
  const boxH = 388;
  drawBevelRect(ctx, boxX, boxY, boxW, boxH, true, '#FFFFFF');

  const expanded = expandAwayVariables(
    awayBody.trim() || 'I am away from my computer right now.',
    'friend'
  );
  ctx.fillStyle = '#000000';
  ctx.font = '38px "Times New Roman", Georgia, serif';
  const lines = wrapLines(ctx, expanded, boxW - 72).slice(0, 7);
  const lineHeight = 50;
  const startTextY = boxY + 68 + Math.max(0, (300 - lines.length * lineHeight) / 2);
  lines.forEach((line, idx) => {
    ctx.fillText(line, boxX + 36, startTextY + idx * lineHeight);
  });

  // Footer CTA bar
  const footY = boxY + boxH + 34;
  drawBevelRect(ctx, boxX, footY, boxW - 230, 68, true, '#FFFFF0');
  ctx.fillStyle = '#000080';
  ctx.font = 'bold 26px Tahoma, Arial, sans-serif';
  ctx.fillText(`imissaim.com/?add=${encodeURIComponent(screenName)}`, boxX + 20, footY + 43);

  drawBevelRect(ctx, boxX + boxW - 210, footY, 210, 68, false, '#c0c0c0');
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 26px Tahoma, Arial, sans-serif';
  ctx.fillText('IM Me!', boxX + boxW - 148, footY + 43);

  // Bottom desktop tagline
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px Tahoma, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('I Miss AIM • Retro 90s Instant Messenger • imissaim.com', W / 2, H - 50);

  // Trigger download
  const safeName = screenName.replace(/[^A-Za-z0-9_-]+/g, '_').toLowerCase();
  const link = document.createElement('a');
  link.download = `imissaim-${safeName}-away.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
