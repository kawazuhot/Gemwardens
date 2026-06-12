const directions = ["right", "down", "left", "up"];

const directionAngles = {
  right: 0,
  down: 90,
  left: 180,
  up: 270,
};

function directionFromDelta(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? "right" : "left";
  }
  return dy > 0 ? "down" : "up";
}

function directionLabel(direction) {
  return { right: "右", down: "下", left: "左", up: "上" }[direction] ?? "";
}
