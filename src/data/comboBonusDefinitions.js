const comboBonusDefinitions = [
  { combo: 5, multiplier: 1.2, colorType: "blue" },
  { combo: 10, multiplier: 1.2, colorType: "blue" },
  { combo: 15, multiplier: 1.2, colorType: "blue" },
  { combo: 20, multiplier: 1.3, colorType: "blue" },
  { combo: 25, multiplier: 1.5, colorType: "yellow" },
  { combo: 30, multiplier: 1.5, colorType: "yellow" },
  { combo: 35, multiplier: 1.7, colorType: "red" },
  { combo: 40, multiplier: 1.7, colorType: "red" },
  { combo: 45, multiplier: 1.7, colorType: "red" },
  { combo: 50, multiplier: 2.0, colorType: "rainbow" },
];

function getComboBonus(combo) {
  const exact = comboBonusDefinitions.find((item) => item.combo === combo);
  if (exact) return exact;
  if (combo > 50 && combo % 5 === 0) {
    return {
      combo,
      multiplier: 2.0,
      colorType: "rainbow",
    };
  }
  return null;
}
