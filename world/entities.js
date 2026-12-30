import { S3E2_CONFIG } from "../data/s3e2.js";

export function createMob(id, kind, x, y, isBoss = false) {
  const hp = isBoss ? 1800 : kind === "bull" ? 190 : 110;
  return {
    id,
    kind,
    isBoss,
    x,
    y,
    hp,
    maxHp: hp,
    atk: isBoss ? 48 : kind === "bull" ? 18 : 11,
    speed: isBoss ? 52 : 64,
    expReward: isBoss ? 420 : kind === "bull" ? 42 : 24,
    zenReward: isBoss ? 2500 : kind === "bull" ? 140 : 75,
    attackCd: 0,
    hitFlash: 0
  };
}

export function drawPlayer(ctx, player, screenX, screenY, timeSec, weaponLevel = 0) {
  const wing = S3E2_CONFIG.wings3[player.wingId] || S3E2_CONFIG.wings3.storm;
  const flap = Math.sin(timeSec * 7) * 0.14;

  ctx.save();
  ctx.translate(screenX, screenY);

  // Gölge
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.beginPath();
  ctx.ellipse(0, 18, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Kanat (sol/sağ)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = wing.color;
  ctx.globalAlpha = 0.55;

  ctx.save();
  ctx.rotate(-0.35 + flap);
  ctx.beginPath();
  ctx.ellipse(-24, -4, 22, 9, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.rotate(0.35 - flap);
  ctx.beginPath();
  ctx.ellipse(24, -4, 22, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Zırh gövde
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.roundRect(-13, -10, 26, 26, 6);
  ctx.fill();

  // Kask
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.arc(0, -16, 10, 0, Math.PI * 2);
  ctx.fill();

  // Silah + parıltı
  ctx.save();
  ctx.rotate(player.facing || 0);
  ctx.fillStyle = weaponLevel >= 7 ? "#38bdf8" : "#e2e8f0";
  ctx.fillRect(12, -3, 26, 6);
  if (weaponLevel >= 10) {
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(12, -2, 26, 4);
  }
  ctx.restore();

  // İsim etiketi
  ctx.fillStyle = "#f8fafc";
  ctx.font = "600 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${player.name} Lv.${player.level}`, 0, -32);

  ctx.restore();
}

export function drawMob(ctx, mob, screenX, screenY) {
  ctx.save();
  ctx.translate(screenX, screenY);

  const radius = mob.isBoss ? 28 : 16;

  // Gölge
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.75, radius * 0.9, radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gövde
  ctx.fillStyle =
    mob.hitFlash > 0 ? "#ffffff" : mob.isBoss ? "#f59e0b" : mob.kind === "bull" ? "#991b1b" : "#475569";
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // HP bar
  const barW = mob.isBoss ? 64 : 36;
  const pct = Math.max(0, mob.hp / mob.maxHp);
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
  ctx.fillRect(-barW / 2, -radius - 12, barW, 5);
  ctx.fillStyle = mob.isBoss ? "#fbbf24" : "#ef4444";
  ctx.fillRect(-barW / 2, -radius - 12, barW * pct, 5);

  if (mob.isBoss) {
    ctx.fillStyle = "#fde68a";
    ctx.font = "700 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GOLDEN TANTALOS", 0, -radius - 17);
  }

  ctx.restore();
}

export function drawDrop(ctx, drop, screenX, screenY) {
  ctx.save();
  ctx.translate(screenX, screenY);
  ctx.fillStyle = drop.kind === "box" ? "#facc15" : drop.kind === "jewel" ? "#38bdf8" : "#eab308";
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 9);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
