import { SKILLS, getEffectiveCooldown } from "../data/skills.js";

export class CombatSystem {
  constructor(gameState, onEvent) {
    this.gameState = gameState;
    this.onEvent = onEvent || (() => {});
    this.cooldowns = {
      slash: 0,
      twistingSlash: 0,
      deathStab: 0,
      ragefulBlow: 0
    };
    this.hitStopMs = 0;
    this.effects = [];
    this.floatingTexts = [];
  }

  update(dtSec) {
    const dtMs = dtSec * 1000;
    for (const key of Object.keys(this.cooldowns)) {
      if (this.cooldowns[key] > 0) {
        this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dtMs);
      }
    }
    if (this.hitStopMs > 0) {
      this.hitStopMs = Math.max(0, this.hitStopMs - dtMs);
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.age += dtSec;
      if (fx.age >= fx.duration) this.effects.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.age += dtSec;
      ft.y -= 28 * dtSec;
      if (ft.age >= ft.life) this.floatingTexts.splice(i, 1);
    }
  }

  isPausedForHitStop() {
    return this.hitStopMs > 0;
  }

  getCooldownRatio(skillId) {
    const skill = SKILLS[skillId];
    if (!skill) return 0;
    const total = getEffectiveCooldown(skill, this.gameState.state.player.ene);
    return Math.min(1, (this.cooldowns[skillId] || 0) / total);
  }

  castSkill(skillId, mobs, onMobKilled) {
    const skill = SKILLS[skillId];
    const state = this.gameState.state;
    const p = state.player;
    const d = this.gameState.derived;

    if (!skill) return false;
    if (this.cooldowns[skillId] > 0) return false;
    if (p.mp < skill.mpCost) {
      this.spawnText(p.x, p.y - 34, "MP YOK", "#60a5fa");
      return false;
    }

    p.mp -= skill.mpCost;
    this.cooldowns[skillId] = getEffectiveCooldown(skill, p.ene);

    // En yakın hedefe yönel
    let nearest = null;
    let bestDist = Infinity;
    for (const m of mobs) {
      if (m.hp <= 0) continue;
      const dist = Math.hypot(m.x - p.x, m.y - p.y);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = m;
      }
    }
    if (nearest && bestDist <= skill.range * 1.35) {
      p.facing = Math.atan2(nearest.y - p.y, nearest.x - p.x);
    }

    // Görsel efekt
    this.effects.push({
      type: skill.type,
      x: p.x,
      y: p.y,
      angle: p.facing,
      radius: skill.aoeRadius || skill.range,
      color: skill.color,
      age: 0,
      duration: skill.type === "aoe" ? 0.32 : 0.24
    });

    // Hasar hesabı
    const targets = mobs.filter((m) => {
      if (m.hp <= 0) return false;
      const dist = Math.hypot(m.x - p.x, m.y - p.y);
      if (skill.type === "aoe" || skill.type === "slam") {
        return dist <= skill.aoeRadius;
      }
      return dist <= skill.range;
    });

    let hitAny = false;
    for (const mob of targets) {
      hitAny = true;
      const isCrit = Math.random() < d.critPct;
      const ignoreDef = Math.random() < d.ignoreDefChance;
      const critMult = isCrit ? 1.65 : 1.0;
      const skillMult = skillId === "slash" ? 1.0 : skill.dmgMult * (1 + d.skillDmgPct);
      const wingMult = 1 + d.wingDmgPct;

      const raw = d.atk * skillMult * wingMult * critMult;
      const defMitigation = ignoreDef ? 0 : mob.atk * 0.25;
      const dmg = Math.max(1, Math.round(raw - defMitigation));

      mob.hp -= dmg;
      mob.hitFlash = 0.12;

      this.spawnText(
        mob.x + (Math.random() * 16 - 8),
        mob.y - 24,
        isCrit ? `${dmg}!` : `${dmg}`,
        isCrit ? "#facc15" : "#f8fafc"
      );

      // Mobun Reflect ihtimali
      if (Math.random() < 0.06) {
        const ref = Math.max(1, Math.round(dmg * 0.08 * (1 - d.wingAbsorbPct)));
        p.hp = Math.max(1, p.hp - ref);
        this.spawnText(p.x, p.y - 42, `REF ${ref}`, "#fb923c");
      }

      if (mob.hp <= 0 && typeof onMobKilled === "function") {
        onMobKilled(mob);
      }
    }

    if (hitAny && (skillId === "ragefulBlow" || skillId === "deathStab")) {
      this.hitStopMs = 45;
    }

    this.onEvent("skill", { skillId, hits: targets.length });
    return true;
  }

  applyMobAttack(mob, dtSec) {
    const state = this.gameState.state;
    const p = state.player;
    const d = this.gameState.derived;

    mob.attackCd = Math.max(0, mob.attackCd - dtSec);
    const dist = Math.hypot(p.x - mob.x, p.y - mob.y);
    const reach = mob.isBoss ? 66 : 44;

    if (dist <= reach && mob.attackCd <= 0) {
      mob.attackCd = mob.isBoss ? 1.35 : 1.65;
      const mitigated = Math.max(2, Math.round(mob.atk - d.def * 0.45));
      const finalDmg = Math.max(1, Math.round(mitigated * (1 - d.wingAbsorbPct * 0.6)));
      p.hp = Math.max(1, p.hp - finalDmg);
      this.spawnText(p.x, p.y - 28, `-${finalDmg}`, "#f87171");

      // Oyuncu Reflect
      if (Math.random() < d.reflectChance) {
        const refDmg = Math.max(1, Math.round(finalDmg * (1 + d.reflectPct * 10)));
        mob.hp -= refDmg;
        mob.hitFlash = 0.1;
        this.spawnText(mob.x, mob.y - 40, `REF ${refDmg}`, "#38bdf8");
      }
    }
  }

  spawnText(x, y, text, color) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      age: 0,
      life: 0.72
    });
  }

  drawEffects(ctx, camX, camY, viewW, viewH) {
    ctx.save();
    ctx.translate(viewW / 2 - camX, viewH / 2 - camY);

    for (const fx of this.effects) {
      const t = fx.age / fx.duration;
      const alpha = 1 - t;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = fx.type === "slam" ? 6 : 4;

      if (fx.type === "aoe") {
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius * (0.35 + t * 0.65), 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.type === "pierce") {
        const ex = fx.x + Math.cos(fx.angle) * fx.radius;
        const ey = fx.y + Math.sin(fx.angle) * fx.radius;
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius * t, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const ft of this.floatingTexts) {
      const alpha = 1 - ft.age / ft.life;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ft.color;
      ctx.font = "700 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }
}
