const movers = [...document.querySelectorAll(".orb")];
const stage = document.querySelector(".planet-stage");
const message = document.querySelector("[data-message]");
const detailPop = document.querySelector("[data-detail-pop]");
const indicators = [...document.querySelectorAll("[data-indicator]")];
const sceneLinks = [...document.querySelectorAll("[data-scene-link]")];
const walkerImage = document.querySelector(".walker");
const walkerWrap = document.querySelector(".walker-wrap");
let pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
let tick = 0;
let burstStart = performance.now();
let burstOrigin = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
let typingTimer = 0;
let sceneTimer = 0;
let sceneSwapTimer = 0;
let currentScene = "";
let audioContext;
let melodyTimer = 0;
let melodyStep = 0;
const sceneOrder = ["day", "about", "skills"];
const walkMelody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46];

const sceneMessages = {
  day: "경험하고 도전하는 것을 좋아하는 디자이너 HYESUN입니다.\n일상을 더 쉽게 만드는 UI/UX 경험을 설계해요.",
  about: "오후에는 경험을 관찰하고 이야기를 모읍니다.\n작은 불편함을 발견해 더 쉬운 흐름으로 바꿔요.",
  skills: "밤에는 아이디어를 다듬고 프로토타입을 움직입니다.\n리서치, 피그마, 디자인 시스템으로 경험을 선명하게 만들어요.",
};

const sceneCharacters = {
  day: {
    src: "./me_morning.png",
    alt: "HYESUN morning character planning ideas with coffee and laptop",
  },
  about: {
    src: "./me.png",
    alt: "HYESUN character walking with a butterfly net",
  },
  skills: {
    src: "./me_night.png",
    alt: "HYESUN night character working on a laptop at a desk",
  },
};

function writeMessage(text, onDone) {
  if (!message) return;

  window.clearInterval(typingTimer);
  message.classList.add("is-typing");
  message.innerHTML = "";

  let index = 0;
  typingTimer = window.setInterval(() => {
    index += 1;
    message.innerHTML = text.slice(0, index).replace(/\n/g, "<br />");

    if (index >= text.length) {
      window.clearInterval(typingTimer);
      message.classList.remove("is-typing");
      if (onDone) onDone();
    }
  }, 38);
}

function nextScene(scene) {
  const currentIndex = Math.max(0, sceneOrder.indexOf(scene));
  return sceneOrder[(currentIndex + 1) % sceneOrder.length];
}

function scheduleSceneChange(scene) {
  window.clearTimeout(sceneTimer);
  sceneTimer = window.setTimeout(() => {
    setScene(nextScene(scene), true);
  }, 10000);
}

function applyScene(scene, fromAuto = false) {
  if (!stage || !sceneMessages[scene]) return;

  currentScene = scene;
  stage.dataset.scene = scene;
  if (walkerImage && sceneCharacters[scene]) {
    walkerImage.src = sceneCharacters[scene].src;
    walkerImage.alt = sceneCharacters[scene].alt;
  }
  indicators.forEach((dot) => {
    dot.classList.toggle("is-active", dot.dataset.indicator === scene);
  });
  sceneLinks.forEach((link) => {
    const isActive = link.dataset.sceneLink === scene;
    link.classList.toggle("is-active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
  writeMessage(sceneMessages[scene], () => scheduleSceneChange(scene));

  if (!fromAuto) {
    const hash = scene === "day" ? "./index.html" : `#${scene}`;
    history.replaceState(null, "", hash);
  }
}

function setScene(scene, fromAuto = false) {
  if (!stage || !sceneMessages[scene]) return;

  window.clearTimeout(sceneSwapTimer);
  const shouldAnimate = currentScene && currentScene !== scene && walkerWrap;

  if (!shouldAnimate) {
    applyScene(scene, fromAuto);
    return;
  }

  stage.classList.add("is-scene-shifting");
  stage.classList.add("is-scene-out");
  stage.classList.remove("is-scene-in");
  walkerWrap.classList.remove("is-entering");
  walkerWrap.classList.add("is-exiting");

  sceneSwapTimer = window.setTimeout(() => {
    applyScene(scene, fromAuto);
    updateBurstOrigin();
    stage.classList.remove("is-scene-out");
    stage.classList.add("is-scene-in");
    walkerWrap.classList.remove("is-exiting");
    walkerWrap.classList.add("is-entering");

    sceneSwapTimer = window.setTimeout(() => {
      walkerWrap.classList.remove("is-entering");
      stage.classList.remove("is-scene-shifting");
      stage.classList.remove("is-scene-in");
    }, 680);
  }, 430);
}

function playTone(frequency, startTime, duration) {
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, startTime);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.045, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function startWalkMusic() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;

  audioContext ||= new AudioCtor();
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
  if (melodyTimer) return;

  melodyTimer = window.setInterval(() => {
    const now = audioContext.currentTime;
    const note = walkMelody[melodyStep % walkMelody.length];
    playTone(note, now, 0.16);
    if (melodyStep % 2 === 0) {
      playTone(note / 2, now + 0.01, 0.18);
    }
    melodyStep += 1;
  }, 430);
}

function updateBurstOrigin() {
  const walker = document.querySelector(".walker-wrap");
  if (!walker) return;

  const rect = walker.getBoundingClientRect();
  burstOrigin = {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height * 0.52,
  };
}

function easeOutBack(value) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2);
}

function render() {
  tick += 0.018;
  const elapsed = performance.now() - burstStart;
  const burstProgress = Math.min(1, elapsed / 1150);
  const burstEase = easeOutBack(burstProgress);

  movers.forEach((item, index) => {
    const depth = Number(item.dataset.depth || 0.3);
    const rect = item.getBoundingClientRect();
    const itemX = rect.left + rect.width / 2;
    const itemY = rect.top + rect.height / 2;
    const introX = (burstOrigin.x - itemX) * (1 - burstEase);
    const introY = (burstOrigin.y - itemY) * (1 - burstEase);
    const dx = itemX - pointer.x;
    const dy = itemY - pointer.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const force = Math.max(0, 1 - distance / 360);
    const repel = force * 78 * depth;
    const driftX = Math.sin(tick + index * 1.9) * 9 * depth;
    const driftY = Math.cos(tick * 1.1 + index * 1.3) * 12 * depth;
    const pulse = 1 + Math.sin(tick * 1.8 + index) * 0.035;

    item.style.setProperty("--burst-x", `${introX.toFixed(2)}px`);
    item.style.setProperty("--burst-y", `${introY.toFixed(2)}px`);
    item.style.setProperty("--burst-scale", (0.22 + 0.78 * Math.min(1, burstEase)).toFixed(3));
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

window.addEventListener("resize", updateBurstOrigin);
window.addEventListener("load", () => {
  updateBurstOrigin();
  burstStart = performance.now();
});

sceneLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const scene = link.dataset.sceneLink;
    if (!scene || !stage) return;

    event.preventDefault();
    startWalkMusic();
    setScene(scene);
  });
});

document.querySelectorAll(".obj[data-detail]").forEach((item) => {
  item.addEventListener("click", (event) => {
    if (!detailPop) return;

    event.stopPropagation();
    const [title, body] = item.dataset.detail.split("|");
    detailPop.innerHTML = `<strong>${title}</strong><span>${body}</span>`;

    const x = Math.min(window.innerWidth - 150, Math.max(150, event.clientX));
    const y = Math.min(window.innerHeight - 110, Math.max(110, event.clientY - 18));
    detailPop.style.left = `${x}px`;
    detailPop.style.top = `${y}px`;
    detailPop.classList.add("is-visible");

    item.classList.remove("is-popped");
    void item.offsetWidth;
    item.classList.add("is-popped");
  });
});

window.addEventListener("pointerdown", (event) => {
  if (!event.target.closest(".obj") && !event.target.closest(".detail-pop")) {
    detailPop?.classList.remove("is-visible");
  }
});

updateBurstOrigin();
const initialHash = window.location.hash.replace("#", "");
setScene(sceneMessages[initialHash] ? initialHash : "day", true);
render();
