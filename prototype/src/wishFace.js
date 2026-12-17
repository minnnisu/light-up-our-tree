import { wishCharacters } from './wish.js';

export const WISH_FACE_SIZE = 512;

function paintMotif(ctx, pattern, index) {
  const inks = ['#aa493e', '#517232', '#c1943f'];
  ctx.fillStyle = inks[index % inks.length];
  ctx.beginPath();
  if (pattern === 'stars') {
    for (let point = 0; point < 10; point++) {
      const angle = point * Math.PI / 5 - Math.PI / 2;
      const radius = point % 2 ? 6 : 13;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
  } else if (pattern === 'leaves') {
    ctx.rotate(index % 2 ? .55 : -.55);
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(-17, 2, 0, -14);
    ctx.quadraticCurveTo(16, 1, 0, 14);
  } else {
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-23, -2, -10, -19, 0, -8);
    ctx.bezierCurveTo(10, -19, 23, -2, 0, 12);
  }
  ctx.closePath();
  ctx.fill();
}

export function paintWishFace(canvas, { text, pattern }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, WISH_FACE_SIZE, WISH_FACE_SIZE);
  ctx.save();
  ctx.translate(256, 256);
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(-256, -256, 512, 512);
  for (let index = 0; index < 16; index++) {
    const angle = index * Math.PI / 8;
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(0, -211);
    paintMotif(ctx, pattern, index);
    ctx.fillStyle = '#b89858';
    ctx.beginPath();
    ctx.arc(41, 4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const lineWidth = 330;
  const textHeight = 222;
  const lineSpacing = 1.06;
  let lines = [];
  let fontSize = 108;
  for (; fontSize >= 10; fontSize -= 2) {
    ctx.font = `${fontSize}px Jua, sans-serif`;
    lines = [''];
    for (const word of text.split(' ')) {
      const last = lines.length - 1;
      const joined = lines[last] ? `${lines[last]} ${word}` : word;
      if (ctx.measureText(joined).width <= lineWidth) {
        lines[last] = joined;
      } else if (ctx.measureText(word).width <= lineWidth) {
        lines.push(word);
      } else {
        if (lines[last]) lines.push('');
        for (const character of wishCharacters(word)) {
          const current = lines.length - 1;
          if (lines[current] && ctx.measureText(lines[current] + character).width > lineWidth) lines.push(character);
          else lines[current] += character;
        }
      }
    }
    if (lines.length * fontSize * lineSpacing <= textHeight) break;
  }
  ctx.fillStyle = ctx.strokeStyle = '#291910';
  ctx.lineWidth = fontSize * .045;
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [index, line] of lines.entries()) {
    const y = (index - (lines.length - 1) / 2) * fontSize * lineSpacing;
    const label = line.trim();
    ctx.strokeText(label, 0, y, lineWidth);
    ctx.fillText(label, 0, y, lineWidth);
  }
  ctx.restore();
}
