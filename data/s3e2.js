export const S3E2_CONFIG = {
  version: "S3E2",
  maxLevel: 400,
  resetLevel: 350,
  invasionIntervalSec: 45,
  invasionDurationSec: 35,

  // 3. Kanatlar (S3E2)
  wings3: {
    storm: {
      id: "storm",
      name: "Storm Wings",
      class: "BK",
      dmgPct: 0.39,
      absorbPct: 0.39,
      reflectChance: 0.05,
      reflectPct: 0.05,
      ignoreDefChance: 0.05,
      color: "#38bdf8"
    },
    eternal: {
      id: "eternal",
      name: "Wings of Eternal",
      class: "DW",
      dmgPct: 0.39,
      absorbPct: 0.39,
      reflectChance: 0.05,
      reflectPct: 0.05,
      ignoreDefChance: 0.05,
      color: "#818cf8"
    },
    cape: {
      id: "cape",
      name: "Cape of Lord",
      class: "DL",
      dmgPct: 0.24,
      absorbPct: 0.24,
      reflectChance: 0.04,
      reflectPct: 0.04,
      ignoreDefChance: 0.03,
      color: "#f59e0b"
    }
  },

  // Socket Taşları (Ateş / Su / Toprak)
  sockets: {
    fire_atk: {
      id: "fire_atk",
      name: "Fire (Hasar)",
      element: "fire",
      stat: "atk",
      value: 45,
      costZen: 1500,
      color: "#ef4444"
    },
    fire_crit: {
      id: "fire_crit",
      name: "Fire (Kritik %)",
      element: "fire",
      stat: "critPct",
      value: 6,
      costZen: 2200,
      color: "#f97316"
    },
    water_def: {
      id: "water_def",
      name: "Water (Savunma)",
      element: "water",
      stat: "def",
      value: 30,
      costZen: 1500,
      color: "#3b82f6"
    },
    water_reflect: {
      id: "water_reflect",
      name: "Water (Reflect %)",
      element: "water",
      stat: "reflectPct",
      value: 4,
      costZen: 2500,
      color: "#06b6d4"
    },
    earth_hp: {
      id: "earth_hp",
      name: "Earth (Max HP)",
      element: "earth",
      stat: "maxHp",
      value: 250,
      costZen: 1800,
      color: "#22c55e"
    }
  },

  // Jewel Yükseltme (+0 -> +13)
  upgradeRates: {
    // targetLevel: { jewel, rate (0-1), failAction: 'keep' | 'drop' | 'break', costZen }
    1:  { jewel: "bless", rate: 1.00, failAction: "keep",  costZen: 200 },
    2:  { jewel: "bless", rate: 1.00, failAction: "keep",  costZen: 250 },
    3:  { jewel: "bless", rate: 1.00, failAction: "keep",  costZen: 300 },
    4:  { jewel: "bless", rate: 1.00, failAction: "keep",  costZen: 400 },
    5:  { jewel: "bless", rate: 1.00, failAction: "keep",  costZen: 500 },
    6:  { jewel: "bless", rate: 1.00, failAction: "keep",  costZen: 650 },
    7:  { jewel: "soul",  rate: 0.70, failAction: "drop",  costZen: 1000 },
    8:  { jewel: "soul",  rate: 0.65, failAction: "drop",  costZen: 1200 },
    9:  { jewel: "soul",  rate: 0.60, failAction: "drop",  costZen: 1500 },
    10: { jewel: "chaos", rate: 0.60, failAction: "drop",  costZen: 2500 },
    11: { jewel: "chaos", rate: 0.55, failAction: "drop",  costZen: 3500 },
    12: { jewel: "chaos", rate: 0.50, failAction: "drop",  costZen: 4500 },
    13: { jewel: "chaos", rate: 0.45, failAction: "drop",  costZen: 6000 }
  },

  // Master Skill Tree (3 Dal)
  masterTree: {
    offense: {
      id: "offense",
      name: "Saldırı / Alan",
      maxRank: 10,
      desc: "Her seviye +6% yetenek hasarı ve +2% kritik şansı",
      perRank: { skillDmgPct: 0.06, critPct: 0.02 }
    },
    defense: {
      id: "defense",
      name: "Savunma & Reflect",
      maxRank: 10,
      desc: "Her seviye +12 Defans, +1.5% Reflect ve +60 Max HP",
      perRank: { def: 12, reflectPct: 0.015, maxHp: 60 }
    },
    fortune: {
      id: "fortune",
      name: "Drop / Jewel Şansı",
      maxRank: 10,
      desc: "Her seviye +5% Zen/Drop şansı ve +2% Jewel başarı bonusu",
      perRank: { dropPct: 0.05, jewelBonus: 0.02 }
    }
  }
};
