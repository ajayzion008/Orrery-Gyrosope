/**
 * GyroRenderer: responsive high-DPI Canvas 2D renderer.
 * Renders a brass celestial workshop backdrop (metallic platforms, interlocking
 * golden gears, planetary rings, warm volumetric lighting, dust motes) behind
 * the 3D-projected epicycle gyroscope machine and glowing trail.
 */
class GyroRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.cx = 0;
    this.cy = 0;
    this.baseRadius = 220;
    this.dpr = 1;

    this.options = {
      showGimbals: true,
      showOrbits: true,
      showGrid: true,
      showGlow: true
    };

    this.stars = this.createStars(90);
    this.dust = this.createDust(38);
    this.gears = this.createWorkshopGears();
    this.planets = this.createAmbientPlanets();
    this.resize();
  }

  createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        size: 0.5 + Math.random() * 1.3,
        alpha: 0.12 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2
      });
    }
    return stars;
  }

  createDust(count) {
    const dust = [];
    for (let i = 0; i < count; i++) {
      dust.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + Math.random() * 1.9,
        speedY: -0.004 - Math.random() * 0.008,
        drift: 0.3 + Math.random() * 0.7,
        alpha: 0.14 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2
      });
    }
    return dust;
  }

  createWorkshopGears() {
    // Positions normalized relative to (cx, cy) and baseRadius
    return [
      // Giant background celestial brass gears
      { ox: -0.95, oy: -0.05, r: 0.72, teeth: 24, speed: 0.08, dir: 1, tone: "brass" },
      { ox: 0.95, oy: -0.05, r: 0.68, teeth: 22, speed: 0.09, dir: -1, tone: "gold" },
      // Foreground perimeter gears
      { ox: -1.18, oy: 0.78, r: 0.34, teeth: 16, speed: 0.22, dir: 1, tone: "brass" },
      { ox: -0.82, oy: 0.98, r: 0.19, teeth: 10, speed: 0.35, dir: -1, tone: "gold" },
      { ox: 1.18, oy: 0.76, r: 0.32, teeth: 14, speed: 0.2, dir: -1, tone: "brass" },
      { ox: 0.86, oy: 0.96, r: 0.17, teeth: 9, speed: 0.31, dir: 1, tone: "copper" },
      { ox: -1.26, oy: -0.68, r: 0.26, teeth: 12, speed: 0.16, dir: -1, tone: "copper" },
      { ox: 1.26, oy: -0.66, r: 0.28, teeth: 14, speed: 0.15, dir: 1, tone: "gold" }
    ];
  }

  createAmbientPlanets() {
    return [
      { radius: 1.12, tilt: 0.36, speed: 0.18, phase: 0.4, size: 5.5, color: "#e6b46c", ringed: true },
      { radius: 1.26, tilt: -0.28, speed: -0.11, phase: 2.3, size: 4.2, color: "#67d8cb", ringed: false },
      { radius: 1.4, tilt: 0.22, speed: 0.08, phase: 4.1, size: 6.2, color: "#c9956b", ringed: true }
    ];
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.cx = this.width * 0.5;
    this.cy = this.height * 0.5;
    this.baseRadius = Math.min(this.width, this.height) * 0.4;
  }

  project(x, y, z) {
    const fov = 3.2;
    const scale = fov / (fov + z * 0.75);
    return {
      px: this.cx + x * this.baseRadius * scale,
      py: this.cy + y * this.baseRadius * scale,
      scale
    };
  }

  render(sim, elapsedSec, character) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    this.drawWorkshopLighting(ctx);
    this.drawStars(ctx, elapsedSec);
    this.drawChamberArchitecture(ctx, elapsedSec);
    this.drawCouplingLinks(ctx, sim);
    this.drawWorkshopGears(ctx, elapsedSec, sim);
    this.drawMetallicPlatform(ctx, sim);
    this.drawPlanetaryRings(ctx, elapsedSec);

    if (this.options.showGrid) {
      this.drawAstrolabeGrid(ctx);
    }

    if (this.options.showGimbals) {
      this.drawInterconnectedGyros(ctx, sim, elapsedSec);
      this.drawGimbals(ctx, sim);
    }

    this.drawTrail(ctx, sim);
    this.drawEpicycles(ctx, sim);
    this.drawCenterPivot(ctx);

    if (character) {
      this.drawStartPad(ctx, character);
      this.drawPuzzleRoute(ctx, character, elapsedSec);
      this.drawSentries(ctx, character, elapsedSec);
      this.drawCharacter(ctx, character, elapsedSec);
    }

    this.drawDustMotes(ctx, elapsedSec);
  }

  drawWorkshopLighting(ctx) {
    ctx.save();

    // Warm overhead chandelier / skylight cone
    const cone = ctx.createRadialGradient(
      this.cx,
      this.height * 0.08,
      this.baseRadius * 0.05,
      this.cx,
      this.height * 0.46,
      Math.max(this.width, this.height) * 0.72
    );
    cone.addColorStop(0, "rgba(255, 214, 140, 0.20)");
    cone.addColorStop(0.35, "rgba(218, 154, 78, 0.09)");
    cone.addColorStop(0.75, "rgba(28, 22, 20, 0.02)");
    cone.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = cone;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle cool cyan rim light from the right for metallic contrast
    const rim = ctx.createRadialGradient(
      this.width * 0.85,
      this.height * 0.55,
      10,
      this.width * 0.85,
      this.height * 0.55,
      this.baseRadius * 1.9
    );
    rim.addColorStop(0, "rgba(94, 234, 212, 0.07)");
    rim.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, this.width, this.height);

    // Soft brass floor bounce under the central pedestal
    const floorGlow = ctx.createRadialGradient(
      this.cx,
      this.cy + this.baseRadius * 0.92,
      this.baseRadius * 0.05,
      this.cx,
      this.cy + this.baseRadius * 0.92,
      this.baseRadius * 1.15
    );
    floorGlow.addColorStop(0, "rgba(245, 185, 113, 0.22)");
    floorGlow.addColorStop(0.6, "rgba(180, 120, 56, 0.06)");
    floorGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = floorGlow;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.restore();
  }

  drawStars(ctx, elapsedSec) {
    for (const s of this.stars) {
      const twinkle = 0.72 + 0.28 * Math.sin(elapsedSec * 1.3 + s.phase);
      ctx.fillStyle = `rgba(245, 232, 204, ${(s.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * this.width, s.y * this.height, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawMetallicPlatform(ctx, sim) {
    ctx.save();
    const py = this.cy + this.baseRadius * 0.92;
    const tilt = sim ? sim.platformTilt : 0;
    const stability = sim ? sim.stability : 100;
    const joltFlash = sim ? sim.joltFlash : 0;

    // Status-based rim glow color (teal -> amber -> rose)
    let statusColor = "rgba(94, 234, 212, 0.55)";
    if (stability < 45) statusColor = "rgba(251, 113, 133, 0.85)";
    else if (stability < 78) statusColor = "rgba(251, 191, 36, 0.72)";

    // Pivot and tilt the metallic deck
    ctx.translate(this.cx, py);
    ctx.rotate(tilt);

    // Stacked circular bronze/brass deck ellipses
    const layers = [
      { rx: 1.38, ry: 0.26, yOff: 16, c1: "#3a291a", c2: "#19130f", stroke: "rgba(215, 168, 96, 0.25)" },
      { rx: 1.12, ry: 0.21, yOff: 6, c1: "#5b4125", c2: "#241a12", stroke: statusColor },
      { rx: 0.84, ry: 0.15, yOff: -4, c1: "#7d5930", c2: "#2f2216", stroke: "rgba(255, 218, 148, 0.55)" }
    ];

    for (const l of layers) {
      const rx = this.baseRadius * l.rx;
      const ry = this.baseRadius * l.ry;
      const grad = ctx.createLinearGradient(-rx, l.yOff, rx, l.yOff);
      grad.addColorStop(0, l.c2);
      grad.addColorStop(0.5, l.c1);
      grad.addColorStop(1, l.c2);

      ctx.fillStyle = grad;
      ctx.strokeStyle = l.stroke;
      ctx.lineWidth = l.stroke === statusColor ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.ellipse(0, l.yOff, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Visual shockwave ring on external jolt
    if (joltFlash > 0.02) {
      ctx.save();
      ctx.strokeStyle = `rgba(251, 113, 133, ${(joltFlash * 0.75).toFixed(3)})`;
      ctx.lineWidth = 3 * joltFlash;
      const exp = 1 + (1 - joltFlash) * 0.32;
      ctx.beginPath();
      ctx.ellipse(0, 6, this.baseRadius * 1.15 * exp, this.baseRadius * 0.23 * exp, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Brass pedestal column connecting platform to the gyroscope center
    const colW = this.baseRadius * 0.085;
    const colGrad = ctx.createLinearGradient(-colW, 0, colW, 0);
    colGrad.addColorStop(0, "rgba(74, 52, 29, 0.55)");
    colGrad.addColorStop(0.45, "rgba(219, 168, 94, 0.65)");
    colGrad.addColorStop(1, "rgba(56, 38, 20, 0.55)");
    ctx.fillStyle = colGrad;
    ctx.fillRect(-colW * 0.5, -this.baseRadius * 0.27, colW, this.baseRadius * 0.28);

    // Engraved degree ticks along front platform rim
    ctx.strokeStyle = "rgba(255, 216, 142, 0.38)";
    ctx.lineWidth = 1;
    const rimRx = this.baseRadius * 1.12;
    const rimRy = this.baseRadius * 0.21;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const x1 = Math.cos(a) * rimRx * 0.94;
      const y1 = 6 + Math.sin(a) * rimRy * 0.94;
      const x2 = Math.cos(a) * rimRx;
      const y2 = 6 + Math.sin(a) * rimRy;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawChamberArchitecture(ctx, elapsedSec) {
    ctx.save();

    // Soft angled volumetric god-rays from upper dome
    const rayAlpha = 0.055 + 0.015 * Math.sin(elapsedSec * 0.7);
    const rays = [-0.65, 0, 0.65];
    for (const offset of rays) {
      const topX = this.cx + offset * this.baseRadius * 0.5;
      const botX = this.cx + offset * this.baseRadius * 1.45;
      const grad = ctx.createLinearGradient(topX, 0, botX, this.height);
      grad.addColorStop(0, `rgba(255, 222, 152, ${rayAlpha.toFixed(3)})`);
      grad.addColorStop(0.65, "rgba(218, 160, 82, 0.018)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(topX - 28, 0);
      ctx.lineTo(topX + 28, 0);
      ctx.lineTo(botX + 120, this.height);
      ctx.lineTo(botX - 120, this.height);
      ctx.closePath();
      ctx.fill();
    }

    // Left & right brass arch pillars with subtle rivets
    const pillarOffsets = [-1.42, 1.42];
    for (const side of pillarOffsets) {
      const px = this.cx + side * this.baseRadius;
      const pw = Math.max(10, this.baseRadius * 0.055);
      const pGrad = ctx.createLinearGradient(px - pw, 0, px + pw, 0);
      pGrad.addColorStop(0, "rgba(56, 38, 22, 0.35)");
      pGrad.addColorStop(0.5, "rgba(196, 148, 78, 0.42)");
      pGrad.addColorStop(1, "rgba(42, 28, 16, 0.35)");
      ctx.fillStyle = pGrad;
      ctx.fillRect(px - pw * 0.5, 0, pw, this.height);

      // Decorative rivet studs
      ctx.fillStyle = "rgba(255, 224, 156, 0.45)";
      const stepY = Math.max(48, this.height / 9);
      for (let ry = stepY * 0.5; ry < this.height; ry += stepY) {
        ctx.beginPath();
        ctx.arc(px, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Upper dome meridian brass arc
    ctx.strokeStyle = "rgba(245, 198, 120, 0.22)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy + this.baseRadius * 0.12, this.baseRadius * 1.48, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Subtle deep-indigo atmospheric edge vignette
    const vig = ctx.createRadialGradient(
      this.cx,
      this.cy,
      this.baseRadius * 0.65,
      this.cx,
      this.cy,
      Math.max(this.width, this.height) * 0.72
    );
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(3, 5, 12, 0.55)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.restore();
  }

  drawCouplingLinks(ctx, sim) {
    if (!sim || !sim.couplingEnabled || !sim.joints || sim.joints.length < 2) return;
    ctx.save();
    ctx.setLineDash([3, 6]);
    ctx.lineWidth = 1;

    for (let i = 0; i < this.gears.length; i++) {
      const g = this.gears[i];
      const gx = this.cx + g.ox * this.baseRadius;
      const gy = this.cy + g.oy * this.baseRadius;
      const joint = sim.joints[1 + (i % (sim.joints.length - 1))];
      const p = this.project(joint.x, joint.y, joint.z);

      ctx.strokeStyle = joint.color;
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(gx, gy);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawWorkshopGears(ctx, elapsedSec, sim) {
    const coupledPhase = sim && sim.couplingEnabled ? sim.gearPhase : elapsedSec;
    for (let i = 0; i < this.gears.length; i++) {
      const g = this.gears[i];
      const gx = this.cx + g.ox * this.baseRadius;
      const gy = this.cy + g.oy * this.baseRadius;
      const r = g.r * this.baseRadius;
      // Each gear meshes with the planetary arm network at its own gear ratio
      const angle = (coupledPhase * (1.2 + (i % 3) * 0.45) + elapsedSec * g.speed * 0.25) * g.dir;
      this.drawGear(ctx, gx, gy, r, g.teeth, angle, g.tone);
    }
  }

  drawGear(ctx, x, y, radius, teeth, angle, tone) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const outer = radius * 1.1;
    const inner = radius * 0.92;
    const step = (Math.PI * 2) / teeth;

    const grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, radius * 0.1, 0, 0, outer);
    if (tone === "gold") {
      grad.addColorStop(0, "rgba(255, 226, 150, 0.36)");
      grad.addColorStop(0.65, "rgba(186, 132, 58, 0.26)");
      grad.addColorStop(1, "rgba(92, 60, 24, 0.2)");
    } else if (tone === "copper") {
      grad.addColorStop(0, "rgba(232, 162, 114, 0.30)");
      grad.addColorStop(0.65, "rgba(148, 86, 48, 0.22)");
      grad.addColorStop(1, "rgba(68, 38, 22, 0.18)");
    } else {
      grad.addColorStop(0, "rgba(238, 198, 124, 0.32)");
      grad.addColorStop(0.65, "rgba(160, 114, 52, 0.22)");
      grad.addColorStop(1, "rgba(74, 50, 22, 0.18)");
    }

    ctx.fillStyle = grad;
    ctx.strokeStyle = "rgba(245, 200, 124, 0.32)";
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.48;
      const a3 = a0 + step * 0.72;
      if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
      else ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
      ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
      ctx.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer);
      ctx.lineTo(Math.cos(a3) * inner, Math.sin(a3) * inner);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cutout ring & spokes
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(245, 200, 124, 0.24)";
    ctx.stroke();

    const spokes = 4;
    ctx.lineWidth = Math.max(2, radius * 0.08);
    for (let i = 0; i < spokes; i++) {
      const sa = (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * radius * 0.22, Math.sin(sa) * radius * 0.22);
      ctx.lineTo(Math.cos(sa) * radius * 0.62, Math.sin(sa) * radius * 0.62);
      ctx.stroke();
    }

    // Center hub
    ctx.fillStyle = "rgba(245, 198, 120, 0.35)";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawPlanetaryRings(ctx, elapsedSec) {
    ctx.save();
    for (const p of this.planets) {
      const rx = this.baseRadius * p.radius;
      const ry = rx * Math.abs(Math.sin(p.tilt));
      ctx.strokeStyle = "rgba(245, 200, 128, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(this.cx, this.cy, rx, ry, p.tilt * 0.45, 0, Math.PI * 2);
      ctx.stroke();

      // Orbiting miniature planet
      const a = p.phase + elapsedSec * p.speed;
      const rot = p.tilt * 0.45;
      const lx = Math.cos(a) * rx;
      const ly = Math.sin(a) * ry;
      const px = this.cx + lx * Math.cos(rot) - ly * Math.sin(rot);
      const py = this.cy + lx * Math.sin(rot) + ly * Math.cos(rot);

      if (p.ringed) {
        ctx.strokeStyle = "rgba(245, 205, 138, 0.48)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(px, py, p.size * 2.1, p.size * 0.65, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    // Outer retrograde (counter-rotating) planetary arm
    const retroAngle = -elapsedSec * 0.42;
    const retroR = this.baseRadius * 1.18;
    const rx = this.cx + Math.cos(retroAngle) * retroR;
    const ry = this.cy + Math.sin(retroAngle) * retroR * 0.42;
    ctx.strokeStyle = "rgba(251, 113, 133, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.cx, this.cy);
    ctx.lineTo(rx, ry);
    ctx.stroke();
    ctx.fillStyle = "#fb7185";
    ctx.shadowColor = "#fb7185";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  drawAstrolabeGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(245, 198, 124, 0.12)";
    ctx.lineWidth = 1;

    const rings = [0.35, 0.65, 0.95, 1.08];
    for (const r of rings) {
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, this.baseRadius * r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const inner = this.baseRadius * (isMajor ? 0.88 : 0.94);
      const outer = this.baseRadius * 1.08;
      ctx.beginPath();
      ctx.moveTo(this.cx + Math.cos(angle) * inner, this.cy + Math.sin(angle) * inner);
      ctx.lineTo(this.cx + Math.cos(angle) * outer, this.cy + Math.sin(angle) * outer);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawInterconnectedGyros(ctx, sim, elapsedSec) {
    const offsets = [
      { ox: -1.04, oy: -0.18, scale: 0.34, ratio: 1.45, color: "#5eead4" },
      { ox: 1.04, oy: -0.18, scale: 0.34, ratio: -1.65, color: "#f5b971" }
    ];
    const stabGlow = sim ? sim.stability / 100 : 1;

    ctx.save();
    for (const g of offsets) {
      const gx = this.cx + g.ox * this.baseRadius;
      const gy = this.cy + g.oy * this.baseRadius;
      const r = this.baseRadius * g.scale;
      const prec = sim.precessionAngle * g.ratio;
      const tilt = ((sim.effectiveTiltDeg ?? sim.tiltDeg) * Math.PI) / 180;

      // Harmonic conduit linking secondary gyroscope to central machine
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = g.color;
      ctx.globalAlpha = 0.22 + stabGlow * 0.22;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(this.cx, this.cy);
      ctx.lineTo(gx, gy);
      ctx.stroke();
      ctx.restore();

      // Secondary tilted gimbal ring synchronized with platform balancing
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(sim.platformTilt * (g.ratio > 0 ? 0.65 : -0.65));
      ctx.strokeStyle = g.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * Math.max(0.28, Math.cos(tilt)), prec * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      // Interconnected epicycle arms inside secondary gyroscope
      const a1 = sim.time * sim.speed * 1.1 * g.ratio + prec;
      const a2 = a1 * -2.2 + elapsedSec * 0.8;
      const j1x = Math.cos(a1) * r * 0.52;
      const j1y = Math.sin(a1) * r * 0.52;
      const j2x = j1x + Math.cos(a2) * r * 0.34;
      const j2y = j1y + Math.sin(a2) * r * 0.34;

      ctx.strokeStyle = "rgba(255, 232, 186, 0.78)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(j1x, j1y);
      ctx.lineTo(j2x, j2y);
      ctx.stroke();

      ctx.fillStyle = g.color;
      ctx.shadowColor = g.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(j2x, j2y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.restore();
    }
    ctx.restore();
  }

  drawGimbals(ctx, sim) {
    const tiltRad = (sim.tiltDeg * Math.PI) / 180;
    const prec = sim.precessionAngle;

    ctx.save();
    // Outer machined brass meridian ring
    this.drawTiltedRing(ctx, 1.02, 0.15, prec * 0.25, "rgba(245, 192, 108, 0.45)", 3.2);
    this.drawTiltedRing(ctx, 1.02, 0.15, prec * 0.25, "rgba(255, 232, 180, 0.55)", 1.0);
    // Middle precessing gimbal ring
    this.drawTiltedRing(ctx, 0.94, tiltRad, prec, "rgba(94, 234, 212, 0.34)", 2.2);
    // Inner counter-tilted brass-violet ring
    this.drawTiltedRing(ctx, 0.85, tiltRad + Math.PI * 0.35, -prec * 0.65, "rgba(218, 174, 108, 0.30)", 1.6);
    ctx.restore();
  }

  drawTiltedRing(ctx, radiusNorm, tiltRad, yawRad, strokeStyle, lineWidth) {
    const steps = 72;
    const cosTilt = Math.cos(tiltRad);
    const sinTilt = Math.sin(tiltRad);
    const cosYaw = Math.cos(yawRad);
    const sinYaw = Math.sin(yawRad);

    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const lx = Math.cos(a) * radiusNorm;
      const ly = Math.sin(a) * radiusNorm;
      const ty = ly * cosTilt;
      const tz = ly * sinTilt;
      const wx = lx * cosYaw + tz * sinYaw;
      const wz = -lx * sinYaw + tz * cosYaw;

      const { px, py } = this.project(wx, ty, wz);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  drawTrail(ctx, sim) {
    const trail = sim.trail;
    if (trail.length < 2) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const len = trail.length;
    for (let i = 1; i < len; i++) {
      const prev = trail[i - 1];
      const curr = trail[i];
      const t = i / len;

      const p1 = this.project(prev.x, prev.y, prev.z);
      const p2 = this.project(curr.x, curr.y, curr.z);

      ctx.strokeStyle = curr.color;
      ctx.globalAlpha = t * t * 0.94;
      ctx.lineWidth = 0.8 + t * 2.4;

      if (this.options.showGlow && i > len - 95) {
        ctx.shadowColor = curr.color;
        ctx.shadowBlur = 11 * t;
      } else {
        ctx.shadowBlur = 0;
      }

      ctx.beginPath();
      ctx.moveTo(p1.px, p1.py);
      ctx.lineTo(p2.px, p2.py);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawEpicycles(ctx, sim) {
    const joints = sim.joints;
    if (joints.length < 2) return;

    ctx.save();
    const tiltRad = (sim.tiltDeg * Math.PI) / 180;
    const prec = sim.precessionAngle;

    for (let i = 0; i < joints.length - 1; i++) {
      const start = joints[i];
      const end = joints[i + 1];
      const pStart = this.project(start.x, start.y, start.z);
      const pEnd = this.project(end.x, end.y, end.z);

      if (this.options.showOrbits) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        this.drawLocalOrbit(ctx, start, end.radius, tiltRad, prec, end.color);
        ctx.restore();
      }

      // Machined brass-tinted arm
      ctx.strokeStyle = "rgba(255, 234, 194, 0.78)";
      ctx.lineWidth = Math.max(1.3, 2.8 - i * 0.4);
      ctx.beginPath();
      ctx.moveTo(pStart.px, pStart.py);
      ctx.lineTo(pEnd.px, pEnd.py);
      ctx.stroke();

      const isTip = i === joints.length - 2;
      const nodeRadius = isTip ? 5.8 : 4.0;

      ctx.fillStyle = isTip ? "#fff8e8" : end.color;
      if (this.options.showGlow) {
        ctx.shadowColor = end.color;
        ctx.shadowBlur = isTip ? 20 : 10;
      } else {
        ctx.shadowBlur = 0;
      }

      ctx.beginPath();
      ctx.arc(pEnd.px, pEnd.py, nodeRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawLocalOrbit(ctx, center, radiusNorm, tiltRad, yawRad, color) {
    const steps = 48;
    const cosTilt = Math.cos(tiltRad);
    const sinTilt = Math.sin(tiltRad);
    const cosYaw = Math.cos(yawRad);
    const sinYaw = Math.sin(yawRad);

    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const lx = Math.cos(a) * radiusNorm;
      const ly = Math.sin(a) * radiusNorm;
      const ty = ly * cosTilt;
      const tz = ly * sinTilt;
      const wx = center.x + lx * cosYaw + tz * sinYaw;
      const wy = center.y + ty;
      const wz = center.z - lx * sinYaw + tz * cosYaw;

      const { px, py } = this.project(wx, wy, wz);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawCenterPivot(ctx) {
    ctx.save();
    ctx.fillStyle = "#ffe0a3";
    ctx.shadowColor = "#f5b971";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(245, 192, 108, 0.65)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawStartPad(ctx, character) {
    const sp = character.startPos || { x: 0, y: 0.88 };
    const x = this.cx + sp.x * this.baseRadius;
    const y = this.cy + sp.y * this.baseRadius;
    ctx.save();
    ctx.strokeStyle = "rgba(94, 234, 212, 0.55)";
    ctx.fillStyle = "rgba(94, 234, 212, 0.10)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(94, 234, 212, 0.78)";
    ctx.font = "600 9px ui-monospace, SFMono-Regular, monospace";
    ctx.textAlign = "center";
    ctx.fillText("START", x, y + 26);
    ctx.restore();
  }

  drawSentries(ctx, character, elapsedSec) {
    if (!character.sentries) return;
    ctx.save();
    for (const s of character.sentries) {
      // Faint patrol track
      const tcx = this.cx + s.cx * this.baseRadius;
      const tcy = this.cy + s.cy * this.baseRadius;
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = "rgba(251, 113, 133, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(tcx, tcy, s.rx * this.baseRadius, s.ry * this.baseRadius, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Sentry drone orb & sound-detection ring
      const sx = this.cx + s.x * this.baseRadius;
      const sy = this.cy + s.y * this.baseRadius;
      const r = Math.max(8, s.r * this.baseRadius * 0.75);
      const pulse = 1 + 0.12 * Math.sin(elapsedSec * 6 + s.phase);
      const detectR = (s.r + 0.08 + (character.noiseLevel || 0) * 0.12) * this.baseRadius;

      ctx.beginPath();
      ctx.arc(sx, sy, detectR, 0, Math.PI * 2);
      ctx.fillStyle = s.alert ? "rgba(251, 113, 133, 0.14)" : "rgba(251, 191, 36, 0.05)";
      ctx.fill();
      ctx.strokeStyle = s.alert ? "rgba(251, 113, 133, 0.65)" : "rgba(251, 191, 36, 0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = s.alert ? "#581c28" : "#3a1e28";
      ctx.strokeStyle = s.alert ? "#fda4af" : "#fb7185";
      ctx.lineWidth = 2;
      ctx.shadowColor = "#fb7185";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(sx, sy, r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffe4e6";
      ctx.beginPath();
      ctx.arc(sx, sy, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  drawPuzzleRoute(ctx, character, elapsedSec) {
    const wps = character.waypoints;
    if (!wps || wps.length === 0) return;

    ctx.save();
    // Dotted golden path connecting the beginner route beacons
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = character.routeComplete
      ? "rgba(94, 234, 212, 0.55)"
      : "rgba(245, 198, 120, 0.34)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    wps.forEach((wp, i) => {
      const x = this.cx + wp.x * this.baseRadius;
      const y = this.cy + wp.y * this.baseRadius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw each waypoint beacon
    wps.forEach((wp, i) => {
      const x = this.cx + wp.x * this.baseRadius;
      const y = this.cy + wp.y * this.baseRadius;
      const isDone = i < character.nextWaypoint;
      const isActive = i === character.nextWaypoint && !character.routeComplete;
      const pulse = isActive ? 1 + 0.18 * Math.sin(elapsedSec * 4.5) : 1;

      ctx.beginPath();
      ctx.arc(x, y, 14 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = isDone
        ? "rgba(94, 234, 212, 0.25)"
        : isActive
          ? "rgba(245, 185, 113, 0.32)"
          : "rgba(255, 255, 255, 0.08)";
      ctx.fill();

      ctx.lineWidth = isActive ? 2.4 : 1.5;
      ctx.strokeStyle = isDone
        ? "#5eead4"
        : isActive
          ? "#ffd280"
          : "rgba(245, 198, 120, 0.35)";
      ctx.stroke();

      ctx.fillStyle = isDone ? "#5eead4" : isActive ? "#fff4d6" : "rgba(235, 224, 198, 0.7)";
      ctx.font = "600 12px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isDone ? "✓" : wp.label, x, y + 0.5);
    });

    if (character.routeComplete) {
      ctx.fillStyle = "#5eead4";
      ctx.font = "600 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Route Complete! Press R to replay.", this.cx, this.cy + this.baseRadius * 0.62);
    }

    ctx.restore();
  }

  drawCharacter(ctx, character, elapsedSec) {
    const px = this.cx + character.x * this.baseRadius;
    const py = this.cy + character.y * this.baseRadius;
    const s = Math.max(0.75, Math.min(1.25, this.baseRadius / 220));

    const swing = character.isMoving ? Math.sin(character.walkCycle) : 0;
    const bob = character.isMoving
      ? Math.abs(Math.sin(character.walkCycle)) * 3.5 * s
      : Math.sin(elapsedSec * 2.8) * 1.4 * s;

    ctx.save();
    ctx.translate(px, py);

    // Soft contact shadow on the workshop floor
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 14 * s, 12 * s, 4.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flip horizontally based on facing direction
    ctx.scale(character.facing, 1);
    ctx.translate(0, -bob);

    // Back leg
    ctx.strokeStyle = "#8a6234";
    ctx.lineWidth = 4.2 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-2 * s, 2 * s);
    ctx.lineTo((-2 - swing * 6) * s, 12 * s);
    ctx.stroke();

    // Back arm
    ctx.strokeStyle = "#b58342";
    ctx.lineWidth = 3.2 * s;
    ctx.beginPath();
    ctx.moveTo(-3 * s, -7 * s);
    ctx.lineTo((-5 + swing * 6) * s, 1 * s);
    ctx.stroke();

    // Brass cloak / torso
    const torsoGrad = ctx.createLinearGradient(-8 * s, -12 * s, 8 * s, 4 * s);
    torsoGrad.addColorStop(0, "#e6b66d");
    torsoGrad.addColorStop(1, "#7b5226");
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = "rgba(255, 224, 160, 0.65)";
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.roundRect(-7 * s, -10 * s, 14 * s, 15 * s, 5 * s);
    ctx.fill();
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = "#cfa059";
    ctx.lineWidth = 4.2 * s;
    ctx.beginPath();
    ctx.moveTo(2 * s, 2 * s);
    ctx.lineTo((2 + swing * 6) * s, 12 * s);
    ctx.stroke();

    // Head / brass helmet
    const headGrad = ctx.createRadialGradient(-2 * s, -19 * s, 1 * s, 0, -17 * s, 9 * s);
    headGrad.addColorStop(0, "#ffe4ad");
    headGrad.addColorStop(1, "#9a6c34");
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(0, -17 * s, 7.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan visor
    ctx.fillStyle = "#5eead4";
    ctx.shadowColor = "#5eead4";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(1.5 * s, -19.5 * s, 6.2 * s, 4.2 * s, 2 * s);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Front arm holding a tiny golden lantern
    const handX = (6 - swing * 5) * s;
    const handY = 0 * s;
    ctx.strokeStyle = "#e6b66d";
    ctx.lineWidth = 3.2 * s;
    ctx.beginPath();
    ctx.moveTo(3 * s, -7 * s);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    ctx.fillStyle = "#ffe6a8";
    ctx.shadowColor = "#f5b971";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(handX + 2 * s, handY + 2 * s, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  drawDustMotes(ctx, elapsedSec) {
    ctx.save();
    for (const d of this.dust) {
      const x = ((d.x + Math.sin(elapsedSec * 0.4 + d.phase) * 0.02 * d.drift) + 1) % 1;
      const y = ((d.y + elapsedSec * d.speedY) % 1 + 1) % 1;
      const pulse = 0.65 + 0.35 * Math.sin(elapsedSec * 1.6 + d.phase);
      ctx.fillStyle = `rgba(255, 218, 148, ${(d.alpha * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x * this.width, y * this.height, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

window.GyroRenderer = GyroRenderer;
