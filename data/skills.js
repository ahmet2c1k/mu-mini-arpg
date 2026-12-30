export const SKILLS = {
  slash: {
    id: "slash",
    key: "VUR",
    name: "Normal Saldırı",
    mpCost: 0,
    cooldownMs: 360,
    range: 92,
    aoeRadius: 0,
    dmgMult: 1.0,
    color: "#f59e0b",
    type: "melee"
  },
  twistingSlash: {
    id: "twistingSlash",
    key: "TS",
    name: "Twisting Slash",
    mpCost: 14,
    cooldownMs: 650,
    range: 125,
    aoeRadius: 125,
    dmgMult: 1.55,
    color: "#38bdf8",
    type: "aoe"
  },
  deathStab: {
    id: "deathStab",
    key: "DS",
    name: "Death Stab",
    mpCost: 22,
    cooldownMs: 900,
    range: 165,
    aoeRadius: 72,
    dmgMult: 2.15,
    color: "#facc15",
    type: "pierce"
  },
  ragefulBlow: {
    id: "ragefulBlow",
    key: "RB",
    name: "Rageful Blow",
    mpCost: 34,
    cooldownMs: 1850,
    range: 145,
    aoeRadius: 155,
    dmgMult: 2.65,
    color: "#ef4444",
    type: "slam"
  }
};

export function getEffectiveCooldown(skill, energy) {
  // Enerji arttıkça hızlanır (max ~%45 hızlanma)
  const haste = Math.min(0.45, energy / 4000);
  return Math.max(220, Math.round(skill.cooldownMs * (1 - haste)));
}
