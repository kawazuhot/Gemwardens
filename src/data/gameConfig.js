const gameConfig = {
  screenWidth: 720,
  screenHeight: 1280,
  defaultStageId: "stage_001",
  baseAttackDamage: 1,
  guardPenaltyTime: 3,
  specialGaugeMax: 30,
  flickMinDistance: 88,
  flickMaxDurationMs: 700,
  audio: {
    se: {
      slashSmall: "assets/audio/se/slash_small.mp3",
      slashMedium: "assets/audio/se/slash_medium.mp3",
      groundRumbleImpact: "assets/audio/se/ground_rumble_impact.mp3",
      spBigDamageSlash: "assets/audio/se/sp_big_damage_slash.mp3",
      spGuardBreak: "assets/audio/se/sp_guard_break.mp3",
    },
  },
  slashEffect: {
    small: {
      durationMs: 260,
      length: 330,
      thickness: 15,
      glow: 0.45,
      sparkCount: 5,
    },
    medium: {
      durationMs: 340,
      length: 420,
      thickness: 21,
      glow: 0.65,
      sparkCount: 8,
    },
    large: {
      durationMs: 700,
      length: 630,
      thickness: 33,
      glow: 0.9,
      sparkCount: 16,
    },
  },
};
