import { S3E2_CONFIG } from "../data/s3e2.js";
import { BOX_OF_KUNDUN } from "../data/items.js";
import { clampToLorencia, drawLorenciaGround } from "../world/lorencia.js";
import { drawAtmosphere } from "../world/atmosphere.js";
import { createMob, drawDrop, drawMob, drawPlayer } from "../world/entities.js";

export class GameRenderer {
  constructor(canvas, gameState, combat, input, onHudSync, onNotify) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.gameState = gameState;
    this.combat = combat;
    this.input = input;
    this.onHudSync = onHudSync || (() => {});
    this.onNotify = onNotify || (() => {});

    this.mobs = [];
    this.drops = [];
    this.nextMobId = 1;
    this.timeSec = 0;
    this.hudSyncAccum = 0;
    this.rafId = null;
    this.lastTs = 0;

    this.seedMobs();
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.viewW = w;
    this.viewH = h;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  seedMobs() {
    this.mobs = [];
    const kinds = ["hound", "bull"];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const dist = 160 + (i % 2) * 85;
      this.mobs.push(
        createMob(
          this.nextMobId++,
          kinds[i % kinds.length],
          Math.cos(angle) * dist,
          Math.sin(angle) * dist,
          false
        )
      );
    }
  }

  startInvasion() {
    const inv = this.gameState.state.invasion;
    inv.active = true;
    inv.timer = S3E2_CONFIG.invasionDurationSec;
    inv.bossAlive = true;

    const boss = createMob(this.nextMobId++, "tantalos", 0, -210, true);
    inv.bossMaxHp = boss.maxHp;
    inv.bossHp = boss.hp;
    this.mobs.push(boss);
    this.onNotify("Golden Invasion başladı! Golden Tantalos belirdi.", "warn");
  }

  start() {
    this.lastTs = performance.now();
    const loop = (ts) => {
      const dtSec = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.update(dtSec);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  update(dtSec) {
    this.timeSec += dtSec;
    this.combat.update(dtSec);

    const state = this.gameState.state;
    const p = state.player;
    const inv = state.invasion;

    // Invasion sayacı
    if (inv.active) {
      inv.timer -= dtSec;
      if (inv.timer <= 0) {
        inv.active = false;
        inv.bossAlive = false;
        inv.timer = S3E2_CONFIG.invasionIntervalSec;
        this.onNotify("Golden Invasion sona erdi.", "info");
      }
    } else {
      inv.timer -= dtSec;
      if (inv.timer <= 0) {
        this.startInvasion();
      }
    }

    if (this.combat.isPausedForHitStop()) return;

    // Oyuncu hareketi
    let move = this.input.getMovementVector();
    const nearestMob = this.findNearestMob(p.x, p.y);

    if (state.settings.autoHelper && Math.hypot(move.x, move.y) < 0.05 && nearestMob) {
      const dx = nearestMob.x - p.x;
      const dy = nearestMob.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 95) {
        move = { x: dx / dist, y: dy / dist };
      } else {
        this.combat.castSkill("twistingSlash", this.mobs, (m) => this.handleMobDeath(m)) ||
          this.combat.castSkill("slash", this.mobs, (m) => this.handleMobDeath(m));
      }
    }

    const speed = 195 + p.agi * 0.25;
    if (Math.hypot(move.x, move.y) > 0.05) {
      p.facing = Math.atan2(move.y, move.x);
      const clamped = clampToLorencia(p.x + move.x * speed * dtSec, p.y + move.y * speed * dtSec);
      p.x = clamped.x;
      p.y = clamped.y;
    }

    // Pasif MP yenileme
    p.mp = Math.min(p.maxMp, p.mp + (8 + p.ene * 0.15) * dtSec);

    // Mob güncelleme
    let activeBoss = null;
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (m.hp <= 0) {
        this.mobs.splice(i, 1);
        continue;
      }
      if (m.isBoss) activeBoss = m;
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dtSec);

      const dx = p.x - m.x;
      const dy = p.y - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 34 && dist < 440) {
        m.x += (dx / dist) * m.speed * dtSec;
        m.y += (dy / dist) * m.speed * dtSec;
      }
      this.combat.applyMobAttack(m, dtSec);
    }

    inv.bossAlive = Boolean(activeBoss);
    inv.bossHp = activeBoss ? activeBoss.hp : 0;

    // Drop toplama
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const drop = this.drops[i];
      if (Math.hypot(p.x - drop.x, p.y - drop.y) <= 56) {
        this.collectDrop(drop);
        this.drops.splice(i, 1);
      }
    }

    // Minimum slot popülasyonu
    const regularCount = this.mobs.filter((m) => !m.isBoss).length;
    if (regularCount < 5) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 190 + Math.random() * 140;
      this.mobs.push(
        createMob(
          this.nextMobId++,
          Math.random() < 0.45 ? "bull" : "hound",
          p.x + Math.cos(angle) * dist,
          p.y + Math.sin(angle) * dist,
          false
        )
      );
    }

    this.hudSyncAccum += dtSec;
    if (this.hudSyncAccum >= 0.1) {
      this.hudSyncAccum = 0;
      this.onHudSync();
    }
  }

  findNearestMob(x, y) {
    let best = null;
    let bestDist = Infinity;
    for (const m of this.mobs) {
      if (m.hp <= 0) continue;
      const d = Math.hypot(m.x - x, m.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  handleMobDeath(mob) {
    const state = this.gameState.state;
    const dropMult = 1 + this.gameState.derived.dropPct;
    const leveled = this.gameState.addExp(mob.expReward);

    this.drops.push({
      x: mob.x,
      y: mob.y,
      kind: mob.isBoss ? "box" : Math.random() < 0.25 ? "jewel" : "zen",
      zen: Math.round(mob.zenReward * dropMult),
      boxTier: mob.isBoss ? 4 : 0
    });

    if (leveled) {
      this.onNotify(`Level Up! Lv.${state.player.level} (+5 Stat)`, "success");
    }
    if (mob.isBoss) {
      this.onNotify("Golden Tantalos düştü! Box of Kundun +4 bırakıldı.", "success");
    }
  }

  collectDrop(drop) {
    const state = this.gameState.state;
    const p = state.player;
    p.zen += drop.zen || 0;

    if (drop.kind === "jewel") {
      const keys = ["bless", "soul", "chaos"];
      const k = keys[Math.floor(Math.random() * keys.length)];
      state.jewels[k] = (state.jewels[k] || 0) + 1;
      this.onNotify(`Jewel of ${k} toplandı!`, "success");
    } else if (drop.kind === "box") {
      const box = BOX_OF_KUNDUN[drop.boxTier || 3];
      if (box) {
        const bonusZen = Math.round(box.zen[0] + Math.random() * (box.zen[1] - box.zen[0]));
        p.zen += bonusZen;
        state.jewels.bless += 2;
        state.jewels.soul += 1;
        this.onNotify(`${box.name} açıldı: +${bonusZen}z ve Jewel!`, "success");
      }
    }
    this.gameState.save();
  }

  render() {
    const { ctx, viewW, viewH, gameState } = this;
    const p = gameState.state.player;
    const camX = p.x;
    const camY = p.y;

    ctx.clearRect(0, 0, viewW, viewH);
    drawLorenciaGround(ctx, camX, camY, viewW, viewH, this.timeSec);

    for (const drop of this.drops) {
      drawDrop(ctx, drop, viewW / 2 + (drop.x - camX), viewH / 2 + (drop.y - camY));
    }

    for (const mob of this.mobs) {
      drawMob(ctx, mob, viewW / 2 + (mob.x - camX), viewH / 2 + (mob.y - camY));
    }

    drawPlayer(
      ctx,
      p,
      viewW / 2,
      viewH / 2,
      this.timeSec,
      gameState.state.equipped.weapon?.level || 0
    );

    this.combat.drawEffects(ctx, camX, camY, viewW, viewH);
    drawAtmosphere(ctx, viewW, viewH, gameState.state.invasion.active, this.timeSec);
  }
}
