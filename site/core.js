export const SHAPES = { '16:9': [1920, 1080], '1:1': [1440, 1440], '9:16': [1080, 1920], '4:5': [1200, 1500] };
export const BACKGROUNDS = { ember: ['#ff5b3a', '#b3001e'], night: ['#1b1f3b', '#090a14'], lagoon: ['#19c3b2', '#0b4f8a'], candy: ['#ff8ad1', '#7b4dff'], paper: ['#f4f1ea', '#ddd6c6'], ink: ['#101014', '#101014'] };

/** Fits the picture into the stage with a margin (0 to 0.25 of the shorter side) and centers it. */
export function fit(source, stage, margin) {
  const m = Math.min(stage.w, stage.h) * margin;
  const scale = Math.min((stage.w - 2 * m) / source.w, (stage.h - 2 * m) / source.h);
  const w = source.w * scale, h = source.h * scale;
  return { x: (stage.w - w) / 2, y: (stage.h - h) / 2, w, h };
}

/** Cuts the middle out of a camera picture so that it fills a square. */
export const cover = (w, h) => { const s = Math.min(w, h); return { x: (w - s) / 2, y: (h - s) / 2, s }; };

export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Draws one frame: background, picture with shadow and round corners, camera circle. */
export function paint(ctx, { source, camera, background, margin, radius }) {
  const { width: w, height: h } = ctx.canvas, unit = Math.min(w, h);
  const [from, to] = BACKGROUNDS[background];
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, from); g.addColorStop(1, to);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (source?.w) {
    const r = fit(source, { w, h }, margin), corner = margin ? radius * unit : 0;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, corner);
    if (margin) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = unit * 0.05; ctx.shadowOffsetY = unit * 0.02; ctx.fillStyle = '#000'; ctx.fill(); ctx.shadowColor = 'transparent'; }
    ctx.clip(); ctx.drawImage(source.el, r.x, r.y, r.w, r.h);
    ctx.restore();
  }
  if (camera?.videoWidth) {
    const d = unit * 0.24, x = w - d - unit * 0.05, y = h - d - unit * 0.05, c = cover(camera.videoWidth, camera.videoHeight);
    ctx.save();
    ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d / 2, 0, 7);
    ctx.lineWidth = unit * 0.012; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.clip(); ctx.translate(x + d, y); ctx.scale(-1, 1); // mirrored, the way people know themselves
    ctx.drawImage(camera, c.x, c.y, c.s, c.s, 0, 0, d, d);
    ctx.restore();
  }
}
