function renderSkillCard(skill, side) {
  const card = document.createElement("div");
  card.className = `skill-card ${side} ${skill.id === "guard_break" ? "skill-card-guard-break" : ""}`;
  card.dataset.skillSide = side;
  card.dataset.skillId = skill.id;
  card.innerHTML = `
    <div class="skill-activate-label">↑発動</div>
    <div class="skill-art"></div>
    <strong>${skill.name}</strong>
    <small>${skill.description}</small>
  `;
  return card;
}
