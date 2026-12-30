import { S3E2_CONFIG } from "../data/s3e2.js";
import { BASE_ITEMS, calcItemAtk, calcItemDef } from "../data/items.js";

const SAVE_KEY = "mu_s3e2_mini_arpg_v1";

export function createDefaultState() {
  return {
    player: {
      name: "BladeKnight",
      level: 1,
      exp: 0,
      expNext: 120,
      resets: 0,
      statPoints: 5,
      masterPoints: 2,
      str: 28,
      agi: 20,
      vit: 25,
      ene: 15,
      hp: 620,
      maxHp: 620,
      mp: 240,
      maxMp: 240,
      zen: 4500,
      hpPotions: 15,
      mpPotions: 12,
      wingId: "storm",
      x: 0,
      y: 0,
      facing: 0
    },
    equipped: {
      weapon: {
        ...BASE_ITEMS.blade_of_devourer,
        level: 7,
        sockets: ["fire_atk", null, null]
      },
      armor: {
        ...BASE_ITEMS.dragon_knight_armor,
        level: 7,
        sockets: ["water_def", null, null]
      }
    },
    jewels: {
      bless: 6,
      soul: 5,
      chaos: 4,
      life: 2
    },
    master: {
      offense: 0,
      defense: 0,
      fortune: 0
    },
    settings: {
      autoHelper: false,
      soundOn: true,
      admOpen: false
    },
    invasion: {
      active: false,
      timer: S3E2_CONFIG.invasionIntervalSec,
      bossAlive: false,
      bossHp: 0,
      bossMaxHp: 0
    }
  };
}

export class GameState {
  constructor() {
    this.state = this.load();
    this.recomputeDerived();
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultState(),
        ...parsed,
        player: { ...createDefaultState().player, ...(parsed.player || {}) },
        equipped: { ...createDefaultState().equipped, ...(parsed.equipped || {}) },
        jewels: { ...createDefaultState().jewels, ...(parsed.jewels || {}) },
        master: { ...createDefaultState().master, ...(parsed.master || {}) },
        settings: { ...createDefaultState().settings, ...(parsed.settings || {}) },
        invasion: { ...createDefaultState().invasion, ...(parsed.invasion || {}) }
      };
    } catch {
      return createDefaultState();
    }
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch {
      // Depolama dolu veya kapalıysa sessizce geç
    }
  }

  resetSave() {
    this.state = createDefaultState();
    this.recomputeDerived();
    this.save();
  }

  getSocketBonuses() {
    const bonus = { atk: 0, def: 0, maxHp: 0, critPct: 0, reflectPct: 0 };
    const items = [this.state.equipped.weapon, this.state.equipped.armor];
    for (const item of items) {
      if (!item || !Array.isArray(item.sockets)) continue;
      for (const sockId of item.sockets) {
        const s = S3E2_CONFIG.sockets[sockId];
        if (!s) continue;
        bonus[s.stat] = (bonus[s.stat] || 0) + s.value;
      }
    }
    return bonus;
  }

  recomputeDerived() {
    const p = this.state.player;
    const m = this.state.master;
    const sock = this.getSocketBonuses();
    const wing = S3E2_CONFIG.wings3[p.wingId] || S3E2_CONFIG.wings3.storm;

    const newMaxHp =
      260 +
      p.vit * 14 +
      p.level * 12 +
      sock.maxHp +
      m.defense * S3E2_CONFIG.masterTree.defense.perRank.maxHp;

    const newMaxMp = 120 + p.ene * 8 + p.level * 4;

    p.maxHp = Math.round(newMaxHp);
    p.maxMp = Math.round(newMaxMp);
    p.hp = Math.min(p.hp, p.maxHp);
    p.mp = Math.min(p.mp, p.maxMp);

    const weaponAtk = calcItemAtk(this.state.equipped.weapon);
    const armorDef = calcItemDef(this.state.equipped.armor);

    this.derived = {
      atk: Math.round(p.str * 1.45 + p.agi * 0.35 + weaponAtk + sock.atk),
      def: Math.round(p.agi * 0.65 + p.vit * 0.4 + armorDef + sock.def + m.defense * 12),
      critPct: Math.min(
        0.75,
        0.08 + p.agi * 0.001 + sock.critPct / 100 + m.offense * 0.02
      ),
      reflectChance: Math.min(0.45, (wing.reflectChance || 0) + sock.reflectPct / 100),
      reflectPct: Math.min(
        0.45,
        (wing.reflectPct || 0) + m.defense * 0.015 + sock.reflectPct / 100
      ),
      wingDmgPct: wing.dmgPct || 0,
      wingAbsorbPct: wing.absorbPct || 0,
      ignoreDefChance: wing.ignoreDefChance || 0,
      skillDmgPct: m.offense * 0.06,
      dropPct: m.fortune * 0.05,
      jewelBonus: m.fortune * 0.02
    };
  }

  addExp(amount) {
    const p = this.state.player;
    p.exp += amount;
    let leveled = false;
    while (p.exp >= p.expNext && p.level < S3E2_CONFIG.maxLevel) {
      p.exp -= p.expNext;
      p.level += 1;
      p.statPoints += 5;
      if (p.level % 3 === 0) p.masterPoints += 1;
      p.expNext = Math.round(p.expNext * 1.24 + 60);
      this.recomputeDerived();
      p.hp = p.maxHp;
      p.mp = p.maxMp;
      leveled = true;
    }
    if (leveled) this.save();
    return leveled;
  }

  spendStat(statKey) {
    const p = this.state.player;
    if (p.statPoints <= 0 || !["str", "agi", "vit", "ene"].includes(statKey)) return false;
    p[statKey] += 1;
    p.statPoints -= 1;
    this.recomputeDerived();
    this.save();
    return true;
  }

  upgradeMaster(branchId) {
    const p = this.state.player;
    const def = S3E2_CONFIG.masterTree[branchId];
    if (!def || p.masterPoints <= 0) return false;
    if (this.state.master[branchId] >= def.maxRank) return false;
    this.state.master[branchId] += 1;
    p.masterPoints -= 1;
    this.recomputeDerived();
    this.save();
    return true;
  }

  insertSocket(slot, socketIndex, socketId) {
    const item = this.state.equipped[slot];
    const sock = S3E2_CONFIG.sockets[socketId];
    if (!item || !sock) return { ok: false, msg: "Geçersiz eşya veya taş." };
    if (socketIndex < 0 || socketIndex >= item.maxSockets) {
      return { ok: false, msg: "Geçersiz yuva." };
    }
    if (this.state.player.zen < sock.costZen) {
      return { ok: false, msg: `Yetersiz Zen (${sock.costZen}z gerekli).` };
    }
    this.state.player.zen -= sock.costZen;
    item.sockets[socketIndex] = socketId;
    this.recomputeDerived();
    this.save();
    return { ok: true, msg: `${sock.name} yuvaya eklendi.` };
  }

  upgradeItem(slot) {
    const item = this.state.equipped[slot];
    if (!item) return { ok: false, msg: "Eşya bulunamadı." };
    if (item.level >= 13) return { ok: false, msg: "Zaten +13 seviyesinde." };

    const nextLvl = item.level + 1;
    const rule = S3E2_CONFIG.upgradeRates[nextLvl];
    if (!rule) return { ok: false, msg: "Yükseltme kuralı yok." };
    if ((this.state.jewels[rule.jewel] || 0) <= 0) {
      return { ok: false, msg: `Yetersiz Jewel of ${rule.jewel}.` };
    }
    if (this.state.player.zen < rule.costZen) {
      return { ok: false, msg: `Yetersiz Zen (${rule.costZen}z gerekli).` };
    }

    this.state.jewels[rule.jewel] -= 1;
    this.state.player.zen -= rule.costZen;

    const finalRate = Math.min(0.98, rule.rate + this.derived.jewelBonus);
    if (Math.random() <= finalRate) {
      item.level = nextLvl;
      this.recomputeDerived();
      this.save();
      return { ok: true, success: true, msg: `${item.name} +${nextLvl} oldu!` };
    }

    if (rule.failAction === "drop" && item.level > 0) {
      item.level -= 1;
    }
    this.recomputeDerived();
    this.save();
    return { ok: true, success: false, msg: `Başarısız! ${item.name} +${item.level} seviyesine düştü.` };
  }
}
