/**
 * Main entry point: wires up the responsive canvas, UI controls,
 * keyboard shortcuts, and the requestAnimationFrame game loop.
 */
(function () {
  const canvas = document.getElementById("gyro-canvas");
  const sim = new window.EpicycleGyroscope(window.GyroConfig);
  const renderer = new window.GyroRenderer(canvas);

  // UI elements
  const fpsDisplay = document.getElementById("fps-display");
  const timeDisplay = document.getElementById("time-display");
  const panelToggle = document.getElementById("panel-toggle");
  const controlPanel = document.getElementById("control-panel");

  const playPauseBtn = document.getElementById("play-pause-btn");
  const clearBtn = document.getElementById("clear-btn");
  const resetBtn = document.getElementById("reset-btn");
  const presetSelect = document.getElementById("preset-select");

  const speedSlider = document.getElementById("speed-slider");
  const speedValue = document.getElementById("speed-value");
  const tiltSlider = document.getElementById("tilt-slider");
  const tiltValue = document.getElementById("tilt-value");
  const precessionSlider = document.getElementById("precession-slider");
  const precessionValue = document.getElementById("precession-value");
  const trailSlider = document.getElementById("trail-slider");
  const trailValue = document.getElementById("trail-value");

  const toggleGimbals = document.getElementById("toggle-gimbals");
  const toggleOrbits = document.getElementById("toggle-orbits");
  const toggleGrid = document.getElementById("toggle-grid");
  const toggleGlow = document.getElementById("toggle-glow");

  const addRingBtn = document.getElementById("add-ring-btn");
  const ringsList = document.getElementById("rings-list");

  // Loop state
  let isRunning = true;
  let lastFrameTime = performance.now();
  let elapsedSec = 0;
  let fpsFrames = 0;
  let fpsLastCheck = performance.now();

  // Populate presets dropdown
  for (const preset of window.GyroConfig.presets) {
    const opt = document.createElement("option");
    opt.value = preset.id;
    opt.textContent = preset.name;
    presetSelect.appendChild(opt);
  }

  function syncSlidersFromSim() {
    speedSlider.value = sim.speed;
    speedValue.textContent = `${sim.speed.toFixed(1)}×`;
    tiltSlider.value = sim.tiltDeg;
    tiltValue.textContent = `${Math.round(sim.tiltDeg)}°`;
    precessionSlider.value = sim.precession;
    precessionValue.textContent = sim.precession.toFixed(2);
    trailSlider.value = sim.maxTrail;
    trailValue.textContent = `${sim.maxTrail}`;
  }

  function renderRingControls() {
    ringsList.innerHTML = "";

    sim.rings.forEach((ring, index) => {
      const card = document.createElement("div");
      card.className = "ring-item";

      const head = document.createElement("div");
      head.className = "ring-head";

      const title = document.createElement("span");
      title.className = "ring-title";
      const dot = document.createElement("span");
      dot.className = "ring-dot";
      dot.style.background = ring.color;
      title.appendChild(dot);
      title.appendChild(document.createTextNode(`Ring ${index + 1}`));
      head.appendChild(title);

      if (sim.rings.length > 1) {
        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "ring-remove";
        removeBtn.title = "Remove ring";
        removeBtn.textContent = "×";
        removeBtn.addEventListener("click", () => {
          sim.removeRing(index);
          renderRingControls();
        });
        head.appendChild(removeBtn);
      }

      const sliders = document.createElement("div");
      sliders.className = "ring-sliders";

      // Radius slider
      const rWrap = document.createElement("div");
      const rLabel = document.createElement("div");
      rLabel.className = "ring-mini-label";
      rLabel.innerHTML = `<span>R</span><span>${ring.radius.toFixed(2)}</span>`;
      const rInput = document.createElement("input");
      rInput.type = "range";
      rInput.min = "0.04";
      rInput.max = "0.60";
      rInput.step = "0.01";
      rInput.value = ring.radius;
      rInput.addEventListener("input", () => {
        ring.radius = parseFloat(rInput.value);
        rLabel.lastChild.textContent = ring.radius.toFixed(2);
        sim.computeJoints();
      });
      rWrap.appendChild(rLabel);
      rWrap.appendChild(rInput);

      // Angular velocity slider
      const wWrap = document.createElement("div");
      const wLabel = document.createElement("div");
      wLabel.className = "ring-mini-label";
      wLabel.innerHTML = `<span>ω</span><span>${ring.speed.toFixed(1)}</span>`;
      const wInput = document.createElement("input");
      wInput.type = "range";
      wInput.min = "-10";
      wInput.max = "10";
      wInput.step = "0.1";
      wInput.value = ring.speed;
      wInput.addEventListener("input", () => {
        ring.speed = parseFloat(wInput.value);
        wLabel.lastChild.textContent = ring.speed.toFixed(1);
      });
      wWrap.appendChild(wLabel);
      wWrap.appendChild(wInput);

      sliders.appendChild(rWrap);
      sliders.appendChild(wWrap);
      card.appendChild(head);
      card.appendChild(sliders);
      ringsList.appendChild(card);
    });

    addRingBtn.disabled = sim.rings.length >= 6;
  }

  function setRunning(next) {
    isRunning = next;
    playPauseBtn.textContent = isRunning ? "Pause" : "Play";
  }

  // Event listeners
  panelToggle.addEventListener("click", () => {
    const collapsed = controlPanel.classList.toggle("collapsed");
    panelToggle.setAttribute("aria-expanded", String(!collapsed));
  });

  playPauseBtn.addEventListener("click", () => setRunning(!isRunning));
  clearBtn.addEventListener("click", () => sim.clearTrail());
  resetBtn.addEventListener("click", () => sim.reset());

  presetSelect.addEventListener("change", () => {
    sim.loadPreset(presetSelect.value);
    syncSlidersFromSim();
    renderRingControls();
  });

  speedSlider.addEventListener("input", () => {
    sim.speed = parseFloat(speedSlider.value);
    speedValue.textContent = `${sim.speed.toFixed(1)}×`;
  });

  tiltSlider.addEventListener("input", () => {
    sim.tiltDeg = parseFloat(tiltSlider.value);
    tiltValue.textContent = `${Math.round(sim.tiltDeg)}°`;
    sim.computeJoints();
  });

  precessionSlider.addEventListener("input", () => {
    sim.precession = parseFloat(precessionSlider.value);
    precessionValue.textContent = sim.precession.toFixed(2);
  });

  trailSlider.addEventListener("input", () => {
    const len = parseInt(trailSlider.value, 10);
    sim.setMaxTrail(len);
    trailValue.textContent = `${len}`;
  });

  toggleGimbals.addEventListener("change", () => {
    renderer.options.showGimbals = toggleGimbals.checked;
  });
  toggleOrbits.addEventListener("change", () => {
    renderer.options.showOrbits = toggleOrbits.checked;
  });
  toggleGrid.addEventListener("change", () => {
    renderer.options.showGrid = toggleGrid.checked;
  });
  toggleGlow.addEventListener("change", () => {
    renderer.options.showGlow = toggleGlow.checked;
  });

  addRingBtn.addEventListener("click", () => {
    if (sim.addRing()) {
      renderRingControls();
    }
  });

  window.addEventListener("resize", () => renderer.resize());

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    if (e.code === "Space") {
      e.preventDefault();
      setRunning(!isRunning);
    } else if (e.key === "c" || e.key === "C") {
      sim.clearTrail();
    } else if (e.key === "r" || e.key === "R") {
      sim.reset();
    }
  });

  // Collapse control panel by default on narrow mobile screens
  if (window.innerWidth <= 680) {
    controlPanel.classList.add("collapsed");
    panelToggle.setAttribute("aria-expanded", "false");
  }

  // Initial sync
  syncSlidersFromSim();
  renderRingControls();

  // Main game loop
  function frame(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    elapsedSec += dt;

    if (isRunning) {
      sim.update(dt);
    }

    renderer.render(sim, elapsedSec);

    // Telemetry update every ~300ms
    fpsFrames += 1;
    if (now - fpsLastCheck >= 300) {
      const fps = Math.round((fpsFrames * 1000) / (now - fpsLastCheck));
      fpsDisplay.textContent = `${fps} FPS`;
      timeDisplay.textContent = `${sim.time.toFixed(1)}s`;
      fpsFrames = 0;
      fpsLastCheck = now;
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
