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

    // Tilting platform & gyroscope balancing physics
    this.platformTilt = 0;       // radians
    this.platformVel = 0;        // rad/s
    this.autoBalance = true;     // gyroscope active stabilization
    this.autoJolts = false;      // optional periodic external jolts
    this.joltTimer = 0;
    this.joltFlash = 0;          // 0..1 visual flash decay
    this.stability = 100;        // 0..100%

    // Coupled planetary arm -> gear & gyroscope network state
    this.couplingEnabled = true;
    this.gearPhase = 0;          // driven by weighted sum of planetary arm rotations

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

  applyJolt(strength = null) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const impulse = strength !== null ? strength : dir * (1.75 + Math.random() * 1.45);
    this.platformVel += impulse;
    this.joltFlash = 1.0;
  }

  reset() {
    this.time = 0;
    this.precessionAngle = 0;
    this.effectiveTiltDeg = this.tiltDeg;
    this.platformTilt = 0;
    this.platformVel = 0;
    this.joltTimer = 0;
    this.joltFlash = 0;
    this.stability = 100;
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

    // Tilting platform physics with gyroscopic stabilization
    if (this.autoJolts) {
      this.joltTimer += dt;
      if (this.joltTimer >= 4.2) {
        this.joltTimer = 0;
        this.applyJolt();
      }
    }

    const gyroStrength = this.autoBalance ? 8.5 + this.speed * 4.5 : 1.4;
    const damping = this.autoBalance ? 4.2 : 0.9;
    const angularAccel = -gyroStrength * this.platformTilt - damping * this.platformVel;
    this.platformVel += angularAccel * dt;
    this.platformTilt = Math.max(-0.42, Math.min(0.42, this.platformTilt + this.platformVel * dt));

    this.joltFlash = Math.max(0, this.joltFlash - dt * 2.4);
    const tiltRatio = Math.min(1, Math.abs(this.platformTilt) / 0.32);
    const velRatio = Math.min(1, Math.abs(this.platformVel) / 2.2);
    this.stability = Math.round(Math.max(0, 100 - (tiltRatio * 72 + velRatio * 28)));

    for (const ring of this.rings) {
      ring.angle += ring.speed * scaledDt;
    }

    // Coupled planetary network: rotating arms drive gear phase & subtle precession torque
    if (this.couplingEnabled && this.rings.length > 0) {
      let weightedOmega = 0;
      for (let i = 0; i < this.rings.length; i++) {
        weightedOmega += this.rings[i].speed * (0.45 / (i + 1));
      }
      this.gearPhase += weightedOmega * scaledDt;
      // Inner arm torque subtly couples into gyroscope precession
      if (this.rings.length >= 2) {
        this.precessionAngle += (this.rings[0].speed * 0.04 - this.rings[1].speed * 0.02) * scaledDt;
      }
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
