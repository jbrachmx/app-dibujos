// Trazo con textura de crayón.
export function drawCrayonSegment(ctx, from, to, color, radius) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = radius * 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();

  const dx = to.x - from.x, dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const n = Math.ceil((dist + 1) * radius / 25);

  // Borde irregular: motitas de color alrededor del trazo.
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < n; i++) {
    const t = Math.random(), a = Math.random() * Math.PI * 2;
    const r = radius * (0.85 + Math.random() * 0.3);
    const s = 1 + Math.random() * 2;
    ctx.fillRect(from.x + dx * t + Math.cos(a) * r, from.y + dy * t + Math.sin(a) * r, s, s);
  }
  // Grano del papel: puntitos más claros dentro del trazo.
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < n; i++) {
    const t = Math.random(), a = Math.random() * Math.PI * 2;
    const r = radius * Math.random() * 0.8;
    const s = 1 + Math.random() * 2;
    ctx.fillRect(from.x + dx * t + Math.cos(a) * r, from.y + dy * t + Math.sin(a) * r, s, s);
  }
  ctx.restore();
}

export function eraseSegment(ctx, from, to, radius) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineWidth = radius * 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.restore();
}
