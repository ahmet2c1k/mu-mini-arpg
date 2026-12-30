export const BASE_ITEMS = {
  // Silahlar
  blade_of_devourer: {
    id: "blade_of_devourer",
    name: "Blade of Devourer",
    slot: "weapon",
    baseAtk: 78,
    baseDef: 0,
    maxSockets: 3,
    tier: "S3E2",
    excellent: true
  },
  bone_blade: {
    id: "bone_blade",
    name: "Bone Blade",
    slot: "weapon",
    baseAtk: 96,
    baseDef: 0,
    maxSockets: 3,
    tier: "S3E2",
    excellent: true
  },
  knight_blade: {
    id: "knight_blade",
    name: "Knight Blade",
    slot: "weapon",
    baseAtk: 56,
    baseDef: 0,
    maxSockets: 2,
    tier: "Classic",
    excellent: false
  },

  // Zırhlar
  dragon_knight_armor: {
    id: "dragon_knight_armor",
    name: "Dragon Knight Armor",
    slot: "armor",
    baseAtk: 0,
    baseDef: 64,
    maxSockets: 3,
    tier: "S3E2",
    excellent: true
  },
  titan_armor: {
    id: "titan_armor",
    name: "Titan Socket Armor",
    slot: "armor",
    baseAtk: 0,
    baseDef: 82,
    maxSockets: 3,
    tier: "S3E2",
    excellent: true
  }
};

export const BOX_OF_KUNDUN = {
  1: { name: "Box of Kundun +1", zen: [600, 1200], jewelChance: 0.45, itemPool: ["knight_blade"] },
  2: { name: "Box of Kundun +2", zen: [1200, 2200], jewelChance: 0.55, itemPool: ["knight_blade", "blade_of_devourer"] },
  3: { name: "Box of Kundun +3", zen: [2200, 3800], jewelChance: 0.65, itemPool: ["blade_of_devourer", "dragon_knight_armor"] },
  4: { name: "Box of Kundun +4", zen: [3500, 6000], jewelChance: 0.75, itemPool: ["bone_blade", "dragon_knight_armor"] },
  5: { name: "Box of Kundun +5", zen: [5500, 9500], jewelChance: 0.88, itemPool: ["bone_blade", "titan_armor"] }
};

export function calcItemAtk(item) {
  if (!item || item.slot !== "weapon") return 0;
  const plusMult = 1 + (item.level || 0) * 0.11;
  const excBonus = item.excellent ? 18 : 0;
  return Math.round((item.baseAtk + excBonus) * plusMult);
}

export function calcItemDef(item) {
  if (!item || item.slot !== "armor") return 0;
  const plusMult = 1 + (item.level || 0) * 0.1;
  const excBonus = item.excellent ? 14 : 0;
  return Math.round((item.baseDef + excBonus) * plusMult);
}
