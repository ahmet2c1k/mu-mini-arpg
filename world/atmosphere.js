export function drawAtmosphere(ctx, viewW, viewH, invasionActive, timeSec) {
  ctx.save();

  // Kenar karartma (vignette)
  const vig = ctx.createRadialGradient(
    viewW * 0.5,
    viewH * 0.5,
    Math.min(viewW, viewH) * 0.25,
    viewW * 0.5,
    viewH * 0.5,
    Math.max(viewW, viewH) * 0.72
  );
  vig.addColorStop(0, "rgba(0, 0, 0, 0)");
  vig.addColorStop(1, "rgba(5, 6, 10, 0.68)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewW, viewH);

  // Golden Invasion sırasında hafif altın atmosfer
  if (invasionActive) {
    const pulse = 0.05 + Math.sin(timeSec * 3) * 0.025;
    ctx.fillStyle = `rgba(245, 158, 11, ${pulse})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  ctx.restore();
}
