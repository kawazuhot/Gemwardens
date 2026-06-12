
class GuardController {
  constructor(enemyDefinition, onChange) {
    this.guard = enemyDefinition.guard;
    this.onChange = onChange;
    this.state = "attackable";
    this.timer = randomBetween(this.guard.intervalMin, this.guard.intervalMax);
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer > 0) return;
    if (this.state === "attackable") {
      this.setState("telegraph", this.guard.telegraphTime);
    } else if (this.state === "telegraph") {
      this.setState("guarding", this.guard.duration);
    } else {
      this.setState("attackable", randomBetween(this.guard.intervalMin, this.guard.intervalMax));
    }
  }

  setState(state, timer) {
    this.state = state;
    this.timer = timer;
    this.onChange(state);
  }
}
