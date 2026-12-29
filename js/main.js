/**
 * Main entry point: wires up the responsive canvas, UI controls,
 * keyboard shortcuts, and the requestAnimationFrame game loop.
 */
(function () {
  const canvas = document.getElementById("gyro-canvas");
  const sim = new window.EpicycleGyroscope(window.GyroConfig);
  const character = new window.WorkshopCharacter();
  const renderer = new window.GyroRenderer(canvas);
  const sound = new window.SoundEngine();

  // UI elements
  const hudHeader = document.getElementById("hud-header");
  const menuBackBtn = document.getElementById("menu-back-btn");
  const menuOverlay = document.getElementById("menu-overlay");
  const menuMainView = document.getElementById("menu-main-view");
  const menuLevelsView = document.getElementById("menu-levels-view");
  const menuInstructionsView = document.getElementById("menu-instructions-view");
  const menuExitView = document.getElementById("menu-exit-view");
  const levelsGrid = document.getElementById("levels-grid");

  const menuPlayBtn = document.getElementById("menu-play-btn");
  const menuLevelsBtn = document.getElementById("menu-levels-btn");
  const menuInstructionsBtn = document.getElementById("menu-instructions-btn");
  const menuSoundBtn = document.getElementById("menu-sound-btn");
  const menuExitBtn = document.getElementById("menu-exit-btn");
  const exitReturnBtn = document.getElementById("exit-return-btn");

  const outcomeOverlay = document.getElementById("outcome-overlay");
  const outcomeBadge = document.getElementById("outcome-badge");
  const outcomeTitle = document.getElementById("outcome-title");
  const outcomeSubtitle = document.getElementById("outcome-subtitle");
  const outcomeScore = document.getElementById("outcome-score");
  const outcomeProgress = document.getElementById("outcome-progress");
  const outcomeNextBtn = document.getElementById("outcome-next-btn");
  const outcomeRestartBtn = document.getElementById("outcome-restart-btn");
  const outcomeMenuBtn = document.getElementById("outcome-menu-btn");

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
  const nutationSlider = document.getElementById("nutation-slider");
  const nutationValue = document.getElementById("nutation-value");
  const alignLineBtn = document.getElementById("align-line-btn");
  const alignSpreadBtn = document.getElementById("align-spread-btn");
  const joltBtn = document.getElementById("jolt-btn");
  const autoBalanceBtn = document.getElementById("autobalance-btn");
  const autoJoltBtn = document.getElementById("autojolt-btn");
  const stabilityLabel = document.getElementById("stability-label");
  const stabilityPct = document.getElementById("stability-pct");
  const stabilityFill = document.getElementById("stability-fill");
  const scoreDisplay = document.getElementById("score-display");
  const timerDisplay = document.getElementById("timer-display");
  const progressDisplay = document.getElementById("progress-display");
  const tutorialBanner = document.getElementById("tutorial-banner");
  const tutorialText = document.getElementById("tutorial-text");
  const autoControlBtn = document.getElementById("auto-control-btn");
  const trailSlider = document.getElementById("trail-slider");
  const trailValue = document.getElementById("trail-value");

  const toggleGimbals = document.getElementById("toggle-gimbals");
  const toggleOrbits = document.getElementById("toggle-orbits");
  const toggleGrid = document.getElementById("toggle-grid");
  const toggleGlow = document.getElementById("toggle-glow");

  const addRingBtn = document.getElementById("add-ring-btn");
  const ringsList = document.getElementById("rings-list");

  // Loop & progression state
  let isRunning = true;
  let gameEnded = false;
  let timeLeft = 45;
  let lastFrameTime = performance.now();
  let elapsedSec = 0;
  let fpsFrames = 0;
  let fpsLastCheck = performance.now();
  let currentLevelIdx = 0;
  let unlockedLevel = parseInt(localStorage.getItem("orrery_unlocked_level") || "1", 10);
  if (Number.isNaN(unlockedLevel) || unlockedLevel < 1) unlockedLevel = 1;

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

  // Menu navigation helpers
  function showMenuSubview(target) {
    menuMainView.classList.add("hidden");
    menuLevelsView.classList.add("hidden");
    menuInstructionsView.classList.add("hidden");
    menuExitView.classList.add("hidden");
    target.classList.remove("hidden");
  }

  function openMenu() {
    outcomeOverlay.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
    hudHeader.classList.add("hud-hidden");
    panelToggle.classList.add("hud-hidden");
    controlPanel.classList.add("collapsed");
    panelToggle.setAttribute("aria-expanded", "false");
    buildLevelsList();
    showMenuSubview(menuMainView);
  }

  function startGame() {
    sound.playStart();
    gameEnded = false;
    outcomeOverlay.classList.add("hidden");
    menuOverlay.classList.add("hidden");
    hudHeader.classList.remove("hud-hidden");
    panelToggle.classList.remove("hud-hidden");
    setRunning(true);
  }

  function applyLevelDifficulty(idx) {
    const timeLimits = [45, 40, 36, 32, 28];
    timeLeft = timeLimits[idx] || 30;
    const speedScale = 1 + idx * 0.14;
    if (character.sentries) {
      character.sentries.forEach((s, i) => {
        const base = i === 0 ? 1.15 : -1.05;
        s.speed = base * speedScale;
      });
    }
    // Challenging final mission automatically enables periodic external jolts
    const isFinalMission = idx === window.GyroConfig.presets.length - 1;
    sim.autoJolts = isFinalMission;
    if (autoJoltBtn) {
      autoJoltBtn.textContent = `Auto Jolts: ${sim.autoJolts ? "On" : "Off"}`;
      autoJoltBtn.classList.toggle("btn-primary", sim.autoJolts);
    }
  }

  function restartLevel() {
    sound.playClick();
    sim.reset();
    character.reset();
    applyLevelDifficulty(currentLevelIdx);
    gameEnded = false;
    outcomeOverlay.classList.add("hidden");
    setRunning(true);
  }

  function triggerOutcome(won) {
    if (gameEnded) return;
    gameEnded = true;
    setRunning(false);

    outcomeScore.textContent = `${Math.floor(character.score)}`;
    outcomeProgress.textContent = `${character.nextWaypoint} / ${character.waypoints.length}`;

    if (won) {
      // Smooth platform stabilization animation: lock level and emit pulse
      sim.platformTilt = 0;
      sim.platformVel = 0;
      sim.stability = 100;
      sim.joltFlash = 0.85;

      // Unlock next level smoothly
      const maxLevels = window.GyroConfig.presets.length;
      if (currentLevelIdx + 1 < maxLevels && unlockedLevel < currentLevelIdx + 2) {
        unlockedLevel = currentLevelIdx + 2;
        localStorage.setItem("orrery_unlocked_level", String(unlockedLevel));
      }

      outcomeBadge.textContent = "★";
      outcomeBadge.classList.remove("lose");
      outcomeTitle.textContent = "Stabilized!";
      outcomeSubtitle.textContent =
        currentLevelIdx + 1 < maxLevels
          ? "Platform locked. Next level unlocked!"
          : "All celestial levels mastered!";
      outcomeNextBtn.style.display = currentLevelIdx + 1 < maxLevels ? "block" : "none";
      sound.playStart();
    } else {
      outcomeBadge.textContent = "!";
      outcomeBadge.classList.add("lose");
      outcomeTitle.textContent = "Destabilized";
      outcomeSubtitle.textContent = "The gyroscope platform lost balance. Try again!";
      outcomeNextBtn.style.display = "none";
      sound.playClick();
    }

    outcomeOverlay.classList.remove("hidden");
  }

  // Build level buttons from presets with lock state
  function buildLevelsList() {
    levelsGrid.innerHTML = "";
    window.GyroConfig.presets.forEach((preset, idx) => {
      const isLocked = idx + 1 > unlockedLevel;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `level-item${isLocked ? " locked" : ""}`;
      btn.disabled = isLocked;
      btn.innerHTML = `<span>${idx + 1}. ${preset.name}</span><span class="level-badge">${isLocked ? "Locked" : `${preset.rings.length} rings`}</span>`;
      if (!isLocked) {
        btn.addEventListener("mouseenter", () => sound.playHover());
        btn.addEventListener("click", () => {
          currentLevelIdx = idx;
          presetSelect.value = preset.id;
          sim.loadPreset(preset.id);
          character.reset();
          applyLevelDifficulty(currentLevelIdx);
          syncSlidersFromSim();
          renderRingControls();
          startGame();
        });
      }
      levelsGrid.appendChild(btn);
    });
  }
  buildLevelsList();

  outcomeRestartBtn.addEventListener("click", restartLevel);
  outcomeMenuBtn.addEventListener("click", () => {
    sound.playClick();
    openMenu();
  });
  outcomeNextBtn.addEventListener("click", () => {
    const nextIdx = currentLevelIdx + 1;
    if (nextIdx < window.GyroConfig.presets.length) {
      currentLevelIdx = nextIdx;
      const nextPreset = window.GyroConfig.presets[nextIdx];
      presetSelect.value = nextPreset.id;
      sim.loadPreset(nextPreset.id);
      character.reset();
      applyLevelDifficulty(currentLevelIdx);
      syncSlidersFromSim();
      renderRingControls();
      startGame();
    }
  });

  // Sound cues on menu buttons
  document.querySelectorAll(".menu-btn").forEach((btn) => {
    btn.addEventListener("mouseenter", () => sound.playHover());
  });

  menuPlayBtn.addEventListener("click", startGame);

  menuLevelsBtn.addEventListener("click", () => {
    sound.playClick();
    showMenuSubview(menuLevelsView);
  });

  menuInstructionsBtn.addEventListener("click", () => {
    sound.playClick();
    showMenuSubview(menuInstructionsView);
  });

  menuSoundBtn.addEventListener("click", () => {
    const on = sound.toggle();
    menuSoundBtn.textContent = `Sound: ${on ? "On" : "Off"}`;
  });

  menuExitBtn.addEventListener("click", () => {
    sound.playClick();
    showMenuSubview(menuExitView);
    // Attempt to close tab if allowed by browser, otherwise show farewell subview
    if (window.opener) {
      window.close();
    }
  });

  exitReturnBtn.addEventListener("click", () => {
    sound.playClick();
    showMenuSubview(menuMainView);
  });

  document.querySelectorAll(".menu-back-sub").forEach((btn) => {
    btn.addEventListener("click", () => {
      sound.playClick();
      showMenuSubview(menuMainView);
    });
  });

  menuBackBtn.addEventListener("click", () => {
    sound.playClick();
    openMenu();
  });

  // Start with the animated menu visible while the orrery spins behind it
  controlPanel.classList.add("collapsed");
  panelToggle.setAttribute("aria-expanded", "false");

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

  nutationSlider.addEventListener("input", () => {
    sim.nutation = parseFloat(nutationSlider.value);
    nutationValue.textContent = `${Math.round(sim.nutation)}°`;
  });

  alignLineBtn.addEventListener("click", () => {
    sound.playClick();
    sim.alignArms("line");
  });

  alignSpreadBtn.addEventListener("click", () => {
    sound.playClick();
    sim.alignArms("spread");
  });

  joltBtn.addEventListener("click", () => {
    sound.playJolt();
    sim.applyJolt();
  });

  autoBalanceBtn.addEventListener("click", () => {
    sim.autoBalance = !sim.autoBalance;
    autoBalanceBtn.textContent = `Balance: ${sim.autoBalance ? "On" : "Off"}`;
    autoBalanceBtn.classList.toggle("btn-primary", sim.autoBalance);
    sound.playClick();
  });

  autoJoltBtn.addEventListener("click", () => {
    sim.autoJolts = !sim.autoJolts;
    autoJoltBtn.textContent = `Auto Jolts: ${sim.autoJolts ? "On" : "Off"}`;
    autoJoltBtn.classList.toggle("btn-primary", sim.autoJolts);
    sound.playClick();
  });

  if (autoControlBtn) {
    autoControlBtn.addEventListener("click", () => {
      character.autoControl = !character.autoControl;
      autoControlBtn.textContent = `Auto Control: ${character.autoControl ? "On" : "Off"}`;
      autoControlBtn.classList.toggle("btn-primary", character.autoControl);
      sound.playClick();
    });
  }

  // Mouse / pointer drag to rotate precession & tilt the gyroscope directly
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  canvas.style.cursor = "grab";

  canvas.addEventListener("pointerdown", (e) => {
    if (!menuOverlay.classList.contains("hidden")) return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    canvas.style.cursor = "grabbing";
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    sim.precessionAngle += dx * 0.008;
    sim.tiltDeg = Math.max(0, Math.min(75, sim.tiltDeg + dy * 0.25));
    sim.effectiveTiltDeg = sim.tiltDeg;
    tiltSlider.value = sim.tiltDeg;
    tiltValue.textContent = `${Math.round(sim.tiltDeg)}°`;
    sim.computeJoints();
  });

  function endDrag() {
    if (!isDragging) return;
    isDragging = false;
    canvas.style.cursor = "grab";
  }

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  // Mouse wheel adjusts gyroscope rotation speed smoothly
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!menuOverlay.classList.contains("hidden")) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      sim.speed = Math.max(0.1, Math.min(4.0, +(sim.speed + delta).toFixed(1)));
      speedSlider.value = sim.speed;
      speedValue.textContent = `${sim.speed.toFixed(1)}×`;
    },
    { passive: false }
  );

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
    if (
      e.code === "ArrowUp" ||
      e.code === "ArrowDown" ||
      e.code === "ArrowLeft" ||
      e.code === "ArrowRight" ||
      e.code === "KeyW" ||
      e.code === "KeyA" ||
      e.code === "KeyS" ||
      e.code === "KeyD"
    ) {
      e.preventDefault();
      character.setKey(e.code, true);
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      setRunning(!isRunning);
    } else if (e.key === "j" || e.key === "J") {
      sound.playClick();
      sim.applyJolt();
    } else if (e.key === "c" || e.key === "C") {
      sim.clearTrail();
    } else if (e.key === "r" || e.key === "R") {
      sim.reset();
      character.reset();
    } else if (e.key === "Escape") {
      if (menuOverlay.classList.contains("hidden")) {
        openMenu();
      } else {
        showMenuSubview(menuMainView);
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    character.setKey(e.code, false);
  });

  window.addEventListener("blur", () => character.clearKeys());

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

    if (menuOverlay.classList.contains("hidden") && !gameEnded) {
      const prevWp = character.nextWaypoint;
      const prevCooldown = character.hitCooldown;
      timeLeft = Math.max(0, timeLeft - dt);
      character.update(dt, renderer, sim, elapsedSec);

      if (character.nextWaypoint > prevWp) {
        sound.playWaypoint();
      }
      if (character.hitCooldown > prevCooldown + 0.5) {
        sound.playJolt();
      }

      // Win condition: all waypoint beacons activated before timer expires
      if (character.routeComplete) {
        triggerOutcome(true);
      } else if (sim.stability <= 5 || timeLeft <= 0) {
        // Lose condition: platform destabilized or countdown expired
        triggerOutcome(false);
      }
    }

    renderer.render(sim, elapsedSec, character);

    // Live stability bar, score, timer, and waypoint progress HUD
    scoreDisplay.textContent = `${Math.floor(character.score)}`;
    timerDisplay.textContent = `${Math.ceil(timeLeft)}s`;
    timerDisplay.style.color = timeLeft <= 10 ? "#fb7185" : "";
    progressDisplay.textContent = `${character.nextWaypoint} / ${character.waypoints.length}`;

    // Show step-by-step tutorial banner on Level 1
    if (tutorialBanner && tutorialText) {
      tutorialBanner.style.display = currentLevelIdx === 0 ? "block" : "none";
      if (currentLevelIdx === 0) {
        const step = character.nextWaypoint + 1;
        if (character.routeComplete) {
          tutorialText.textContent = "Tutorial Complete! Great job stabilizing Level 1.";
        } else {
          tutorialText.textContent = `Step ${step}/4: Move (WASD / Arrows) to Beacon ${step}, avoid red sentry rings, or toggle Auto Control.`;
        }
      }
    }
    stabilityPct.textContent = `${sim.stability}%`;
    stabilityFill.style.width = `${sim.stability}%`;
    if (sim.stability >= 78) {
      stabilityLabel.textContent = "Stable";
      stabilityFill.style.backgroundColor = "#5eead4";
    } else if (sim.stability >= 45) {
      stabilityLabel.textContent = "Wobbling";
      stabilityFill.style.backgroundColor = "#fbbf24";
    } else {
      stabilityLabel.textContent = "Critical";
      stabilityFill.style.backgroundColor = "#fb7185";
    }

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
