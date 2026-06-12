
class BossInterferenceController {
  constructor(enemy, state, taskController, announce, callbacks = {}) {
    this.pattern = enemy.interferencePattern;
    this.enemy = enemy;
    this.state = state;
    this.taskController = taskController;
    this.announce = announce;
    this.callbacks = callbacks;
    this.timer = randomBetween(this.pattern.intervalMin, this.pattern.intervalMax);
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer <= 0) {
      if (this.state.guardState !== "attackable") {
        this.timer = 1.0;
        return;
      }
      this.activate(pickOne(this.pattern.actions));
      this.timer = randomBetween(this.pattern.intervalMin, this.pattern.intervalMax);
    }
    this.state.activeInterferences.forEach((effect) => {
      effect.remaining -= dt;
      if (effect.remaining <= 0) this.clear(effect);
    });
    this.state.activeInterferences = this.state.activeInterferences.filter((effect) => effect.remaining > 0);
  }

  activate(id) {
    const definition = interferenceDefinitions[id];
    if (!definition) return;
    if (definition.type === "groundRumble") {
      this.apply(definition);
      this.callbacks.onInterferenceActive?.(true);
      this.announce(definition.messageTemplate.replace("{enemyName}", this.enemy.name));
      window.setTimeout(() => this.callbacks.onInterferenceActive?.(false), definition.duration * 1000);
      return;
    }
    const active = { ...definition, remaining: definition.duration };
    this.state.activeInterferences.push(active);
    this.apply(active);
    this.callbacks.onInterferenceActive?.(true);
    this.announce(definition.messageTemplate.replace("{enemyName}", this.enemy.name));
  }

  apply(effect) {
    if (effect.type === "taskScale") this.taskController.setEffect("taskScale", effect.value);
    if (effect.type === "groundRumble") {
      this.callbacks.onGroundRumbleStart?.(effect);
      window.setTimeout(() => {
        if (this.state.isBattleEnded) return;
        this.taskController.playGroundRumble(effect.taskBounce);
        this.callbacks.onGroundRumbleImpact?.(effect);
      }, effect.windupMs ?? 1000);
    }
  }

  clear(effect) {
    if (effect.type === "taskScale") this.taskController.clearEffect("taskScale");
    this.callbacks.onInterferenceActive?.(false);
  }
}
