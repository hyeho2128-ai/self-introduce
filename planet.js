const movers = [...document.querySelectorAll(".orb")];
let pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
let tick = 0;

function render() {
  tick += 0.018;

  movers.forEach((item, index) => {
    const depth = Number(item.dataset.depth || 0.3);
    const rect = item.getBoundingClientRect();
    const itemX = rect.left + rect.width / 2;
    const itemY = rect.top + rect.height / 2;
    const dx = itemX - pointer.x;
    const dy = itemY - pointer.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const force = Math.max(0, 1 - distance / 360);
    const repel = force * 78 * depth;
    const driftX = Math.sin(tick + index * 1.9) * 9 * depth;
    const driftY = Math.cos(tick * 1.1 + index * 1.3) * 12 * depth;
    const pulse = 1 + Math.sin(tick * 1.8 + index) * 0.035;

    item.style.setProperty("--mx", `${(dx / distance) * repel + driftX}px`);
    item.style.setProperty("--my", `${(dy / distance) * repel + driftY}px`);
    item.style.setProperty("--pulse", pulse.toFixed(3));
  });

  requestAnimationFrame(render);
}

window.addEventListener("pointermove", (event) => {
  pointer = { x: event.clientX, y: event.clientY };
});

window.addEventListener("pointerleave", () => {
  pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
});

render();
