/**
 * EpicycleGyroscope: pure simulation state and math.
 * Maintains the chain of epicycle arms, gyroscope precession/tilt angles,
 * and a bounded trail buffer of normalized tip coordinates.
 */
class EpicycleGyroscope {
  constructor(config) {
    this.config = config;
    this.speed = config.defaults.speed;
    this.tiltDeg = config.defaults.tiltDeg;
    this.precession = config.defaults.precession;
    this.nutation = 4; // wobble amplitude in degrees
    this.effectiveTiltDeg = this.tiltDeg;
    this.maxTrail = config.defaults.trailLength;

    this.time = 0;
    this.precessionAngle = 0;
    this.rings = [];
    this.joints = []; // Computed positions [{x, y, z, radius, color}]
    this.trail = [];  // History of tip points [{x, y, z, color}]

    this.loadPreset(config.presets[0].id);
  }

  loadPreset(presetId) {
    const preset =
      this.config.presets.find((p) => p.id === presetId) ||
      this.config.presets[0];

    this.tiltDeg = preset.tiltDeg;
    this.precession = preset.precession;
    this.rings = preset.rings.map((ring) => ({
      radius: ring.radius,
      speed: ring.speed,
      phase: ring.phase || 0,
      color: ring.color,
      angle: ring.phase || 0
    }));

    this.reset();
  }

  addRing() {
    if (this.rings.length >= 6) return null;
    const idx = this.rings.length;
    const color = this.config.ringPalette[idx % this.config.ringPalette.length];
    const radius = Math.max(0.06, +(0.26 / (idx + 1)).toFixed(2));
    const speed = idx % 2 === 0 ? idx + 2 : -(idx + 2.5);
    const ring = { radius, speed, phase: 0, color, angle: 0 };
    this.rings.push(ring);
    this.computeJoints();
    return ring;
  }

  removeRing(index) {
    if (this.rings.length <= 1) return false;
    this.rings.splice(index, 1);
    this.computeJoints();
    return true;
  }

  clearTrail() {
    this.trail.length = 0;
  }

  /**
   * Align all epicycle arms to a clean harmonic phase (zero angle) and clear trail.
   */
  alignArms(mode = "line") {
    for (let i = 0; i < this.rings.length; i++) {
      this.rings[i].angle = mode === "spread" ? (i / this.rings.length) * Math.PI * 2 : 0;
    }
    this.precessionAngle = 0;
    this.trail.length = 0;
    this.computeJoints();
  }

  reset() {
    this.time = 0;
    this.precessionAngle = 0;
    this.effectiveTiltDeg = this.tiltDeg;
    for (const ring of this.rings) {
      ring.angle = ring.phase || 0;
    }
    this.trail.length = 0;
    this.computeJoints();
  }

  setMaxTrail(length) {
    this.maxTrail = length;
    if (this.trail.length > this.maxTrail) {
      this.trail.splice(0, this.trail.length - this.maxTrail);
    }
  }

  /**
   * Advance simulation by dt seconds (already clamped in main loop).
   */
  update(dt) {
    const scaledDt = dt * this.speed;
    this.time += scaledDt;
    this.precessionAngle += this.precession * scaledDt;
    // Gyroscopic nutation: subtle wobble coupled to precession frequency
    const wobble = Math.sin(this.time * (1.8 + Math.abs(this.precession) * 2.5)) * this.nutation;
    this.effectiveTiltDeg = Math.max(0, Math.min(82, this.tiltDeg + wobble));

    for (const ring of this.rings) {
      ring.angle += ring.speed * scaledDt;
    }

    this.computeJoints();

    const tip = this.joints[this.joints.length - 1];
    if (tip) {
      this.trail.push({
        x: tip.x,
        y: tip.y,
        z: tip.z,
        color: tip.color
      });
      if (this.trail.length > this.maxTrail) {
        this.trail.splice(0, this.trail.length - this.maxTrail);
      }
    }
  }

  /**
   * Compute 3D-tilted positions for every joint in the epicycle chain.
   * Coordinates are normalized around (0, 0, 0) with roughly [-1, 1] range.
   */
  computeJoints() {
    const tiltRad = ((this.effectiveTiltDeg ?? this.tiltDeg) * Math.PI) / 180;
    const cosTilt = Math.cos(tiltRad);
    const sinTilt = Math.sin(tiltRad);
    const cosPrec = Math.cos(this.precessionAngle);
    const sinPrec = Math.sin(this.precessionAngle);

    let localX = 0;
    let localY = 0;

    this.joints = [{ x: 0, y: 0, z: 0, radius: 0, color: "#f5b971" }];

    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      localX += Math.cos(ring.angle) * ring.radius;
      localY += Math.sin(ring.angle) * ring.radius;

      // Apply gyroscopic tilt around X, then precession around Y
      const tiltedY = localY * cosTilt;
      const tiltedZ = localY * sinTilt;

      const worldX = localX * cosPrec + tiltedZ * sinPrec;
      const worldZ = -localX * sinPrec + tiltedZ * cosPrec;

      this.joints.push({
        x: worldX,
        y: tiltedY,
        z: worldZ,
        radius: ring.radius,
        color: ring.color,
        angle: ring.angle
      });
    }
  }
}

window.EpicycleGyroscope = EpicycleGyroscope;
