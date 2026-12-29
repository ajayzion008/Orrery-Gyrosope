/**
 * GyroRenderer: responsive high-DPI Canvas 2D renderer.
 * Draws the starfield backdrop, astrolabe polar grid, 3D gimbal rings,
 * epicycle arms & dashed orbits, fading luminous trail, and glowing tip.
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

    this.stars = this.createStars(110);
    this.resize();
  }

  createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        size: 0.6 + Math.random() * 1.4,
        alpha: 0.15 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2
      });
    }
    return stars;
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Keep the gyroscope well-centered and responsive on desktop & mobile
    this.cx = this.width * 0.5;
    this.cy = this.height * 0.5;
    this.baseRadius = Math.min(this.width, this.height) * 0.42;
  }

  /**
   * Simple perspective projection from normalized 3D coordinates to canvas 2D.
   */
  project(x, y, z) {
    const fov = 3.2;
    const scale = fov / (fov + z * 0.75);
    return {
      px: this.cx + x * this.baseRadius * scale,
      py: this.cy + y * this.baseRadius * scale,
      scale
    };
  }

  render(sim, elapsedSec) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    this.drawStars(ctx, elapsedSec);

    if (this.options.showGrid) {
      this.drawAstrolabeGrid(ctx);
    }

    if (this.options.showGimbals) {
      this.drawGimbals(ctx, sim);
    }

    this.drawTrail(ctx, sim);
    this.drawEpicycles(ctx, sim);
    this.drawCenterPivot(ctx);
  }

  drawStars(ctx, elapsedSec) {
    for (const s of this.stars) {
      const twinkle = 0.75 + 0.25 * Math.sin(elapsedSec * 1.4 + s.phase);
      ctx.fillStyle = `rgba(210, 228, 255, ${(s.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x * this.width, s.y * this.height, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAstrolabeGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(148, 180, 235, 0.08)";
    ctx.lineWidth = 1;

    const rings = [0.35, 0.65, 0.95, 1.08];
    for (const r of rings) {
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, this.baseRadius * r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle crosshair ticks
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const inner = this.baseRadius * 0.92;
      const outer = this.baseRadius * 1.08;
      ctx.beginPath();
      ctx.moveTo(this.cx + Math.cos(angle) * inner, this.cy + Math.sin(angle) * inner);
      ctx.lineTo(this.cx + Math.cos(angle) * outer, this.cy + Math.sin(angle) * outer);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawGimbals(ctx, sim) {
    const tiltRad = (sim.tiltDeg * Math.PI) / 180;
    const prec = sim.precessionAngle;

    ctx.save();
    // Outer fixed meridian ring
    this.drawTiltedRing(ctx, 1.02, 0.15, prec * 0.25, "rgba(245, 185, 113, 0.28)", 1.5);
    // Middle precessing gimbal ring
    this.drawTiltedRing(ctx, 0.94, tiltRad, prec, "rgba(94, 234, 212, 0.26)", 1.4);
    // Inner counter-tilted ring
    this.drawTiltedRing(ctx, 0.85, tiltRad + Math.PI * 0.35, -prec * 0.65, "rgba(167, 139, 250, 0.20)", 1.1);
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
      const t = i / len; // 0 = oldest, 1 = newest

      const p1 = this.project(prev.x, prev.y, prev.z);
      const p2 = this.project(curr.x, curr.y, curr.z);

      ctx.strokeStyle = curr.color;
      ctx.globalAlpha = t * t * 0.92;
      ctx.lineWidth = 0.8 + t * 2.2;

      if (this.options.showGlow && i > len - 90) {
        ctx.shadowColor = curr.color;
        ctx.shadowBlur = 10 * t;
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

      // Draw tilted orbital circle around start joint
      if (this.options.showOrbits) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        this.drawLocalOrbit(ctx, start, end.radius, tiltRad, prec, end.color);
        ctx.restore();
      }

      // Draw epicycle arm
      ctx.strokeStyle = "rgba(235, 242, 255, 0.72)";
      ctx.lineWidth = Math.max(1.2, 2.4 - i * 0.35);
      ctx.beginPath();
      ctx.moveTo(pStart.px, pStart.py);
      ctx.lineTo(pEnd.px, pEnd.py);
      ctx.stroke();

      // Draw joint node
      const isTip = i === joints.length - 2;
      const nodeRadius = isTip ? 5.5 : 3.6;

      ctx.fillStyle = isTip ? "#ffffff" : end.color;
      if (this.options.showGlow) {
        ctx.shadowColor = end.color;
        ctx.shadowBlur = isTip ? 18 : 8;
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
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawCenterPivot(ctx) {
    ctx.save();
    ctx.fillStyle = "#f5b971";
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 185, 113, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

window.GyroRenderer = GyroRenderer;
