const skillDefinitions = {
  combo_boost: {
    id: "combo_boost",
    name: "連撃強化",
    type: "multiHitBoost",
    duration: 4.0,
    hitCount: 3,
    damagePerHitMultiplier: 1.0,
    description: "4秒間、通常攻撃が高速3連撃",
  },
  big_damage: {
    id: "big_damage",
    name: "大ダメージ技",
    type: "damage",
    value: 1500,
    description: "敵に1500ダメージ",
  },
  guard_break: {
    id: "guard_break",
    name: "ガードブレイク",
    type: "guardBreak",
    stunDuration: 3.0,
    afterStunCooldown: 1.0,
    damage: 0,
    description: "ガード中のみ。盾を破壊",
  },
};
