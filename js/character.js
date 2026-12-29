/**
 * WorkshopCharacter: controllable clockwork explorer inside the brass celestial workshop.
 * Supports smooth acceleration/friction movement (WASD / Arrow keys),
 * collision detection against screen bounds, the central pedestal, and workshop gears,
 * and procedural walking animation.
 */
class WorkshopCharacter {
  constructor() {
    // Normalized coordinates relative to canvas center and baseRadius
    this.x = 0;
    this.y = 0.88;
    this.vx = 0;
    this.vy = 0;

    this.radius = 0.055; // collision radius (normalized to baseRadius)
    this.accel = 4.6;
    this.maxSpeed = 0.95;
    this.friction = 10.5;

    this.facing = 1; // 1 = right, -1 = left
    this.walkCycle = 0;
    this.isMoving = false;
    this.noiseLevel = 0; // 0..1 sound emitted by movement speed

    // Beginner-friendly puzzle route (static glowing waypoints, no hazards)
    this.waypoints = [
      { x: -0.58, y: 0.72, label: "1" },
      { x: -0.68, y: -0.18, label: "2" },
      { x: 0.68, y: -0.18, label: "3" },
      { x: 0.58, y: 0.72, label: "4" }
    ];
    this.nextWaypoint = 0;
    this.routeComplete = false;
    this.score = 0;
    this.hitCooldown = 0;
    this.autoControl = false; // Level 1 helper: steers toward active waypoint

    // Starting pad location
    this.startPos = { x: 0, y: 0.88 };

    // Clockwork sentry patrols
    this.sentries = [
      { cx: -0.58, cy: 0.25, rx: 0.18, ry: 0.32, speed: 1.15, phase: 0, x: -0.58, y: 0.25, r: 0.048 },
      { cx: 0.58, cy: 0.25, rx: 0.18, ry: 0.32, speed: -1.05, phase: Math.PI, x: 0.58, y: 0.25, r: 0.048 }
    ];

    this.keys = new Set();
  }

  reset() {
    this.x = this.startPos.x;
    this.y = this.startPos.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.walkCycle = 0;
    this.isMoving = false;
    this.nextWaypoint = 0;
    this.routeComplete = false;
    this.score = 0;
    this.hitCooldown = 0;
    this.autoControl = false; // Level 1 helper: steers toward active waypoint
  }

  setKey(code, pressed) {
    if (pressed) this.keys.add(code);
    else this.keys.delete(code);
  }

  clearKeys() {
    this.keys.clear();
  }

  update(dt, renderer, sim, elapsedSec) {
    let inputX = 0;
    let inputY = 0;

    if (this.keys.has("ArrowLeft") || this.keys.has("KeyA")) inputX -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("KeyD")) inputX += 1;
    if (this.keys.has("ArrowUp") || this.keys.has("KeyW")) inputY -= 1;
    if (this.keys.has("ArrowDown") || this.keys.has("KeyS")) inputY += 1;

    // Auto Control helper: smoothly guide toward the next waypoint
    if (this.autoControl && inputX === 0 && inputY === 0 && !this.routeComplete && this.nextWaypoint < this.waypoints.length) {
      const wp = this.waypoints[this.nextWaypoint];
      const dx = wp.x - this.x;
      const dy = wp.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      inputX = dx / d;
      inputY = dy / d;
    }

    // Normalize diagonal movement
    if (inputX !== 0 && inputY !== 0) {
      const inv = 1 / Math.SQRT2;
      inputX *= inv;
      inputY *= inv;
    }

    if (inputX !== 0 || inputY !== 0) {
      this.vx += inputX * this.accel * dt;
      this.vy += inputY * this.accel * dt;
      if (inputX !== 0) this.facing = inputX > 0 ? 1 : -1;
    } else {
      // Smooth exponential damping
      const damp = Math.exp(-this.friction * dt);
      this.vx *= damp;
      this.vy *= damp;
    }

    // Clamp max speed
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > this.maxSpeed) {
      const s = this.maxSpeed / speed;
      this.vx *= s;
      this.vy *= s;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.isMoving = speed > 0.04;
    this.noiseLevel = Math.min(1, speed / this.maxSpeed);
    if (this.isMoving) {
      this.walkCycle += speed * dt * 15;
    } else {
      // Gently settle walk cycle toward neutral stance
      this.walkCycle *= Math.exp(-12 * dt);
    }

    this.resolveCollisions(renderer);

    // Update sentry patrols & check player contact
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    const t = elapsedSec || 0;
    for (const s of this.sentries) {
      s.x = s.cx + Math.cos(t * s.speed + s.phase) * s.rx;
      s.y = s.cy + Math.sin(t * s.speed + s.phase) * s.ry;
      // Sound-sensitive detection radius grows with player noise level
      const detectR = s.r + 0.1 + this.noiseLevel * 0.15;
      const dist = Math.hypot(this.x - s.x, this.y - s.y);
      s.alert = dist < detectR && this.noiseLevel > 0.25;

      if (this.hitCooldown <= 0 && (dist < s.r + this.radius || (s.alert && dist < detectR * 0.72))) {
        this.hitCooldown = 1.2;
        if (sim && typeof sim.applyJolt === "function") {
          sim.applyJolt((Math.random() < 0.5 ? -1 : 1) * 1.9);
        }
        this.score = Math.max(0, this.score - 25);
        // Gentle knockback
        const dx = this.x - s.x;
        const dy = this.y - s.y;
        const d = Math.hypot(dx, dy) || 1;
        this.vx = (dx / d) * 0.7;
        this.vy = (dy / d) * 0.7;
      }
    }

    // Stabilization objective bonus (earn points while keeping platform steady)
    if (sim && sim.stability >= 75 && !this.routeComplete) {
      this.score += dt * 4;
    }

    // Check beginner puzzle waypoint activation
    if (!this.routeComplete && this.nextWaypoint < this.waypoints.length) {
      const wp = this.waypoints[this.nextWaypoint];
      if (Math.hypot(this.x - wp.x, this.y - wp.y) < 0.14) {
        this.nextWaypoint += 1;
        this.score += 100;
        if (this.nextWaypoint >= this.waypoints.length) {
          this.routeComplete = true;
          this.score += 200;
        }
      }
    }
  }

  resolveCollisions(renderer) {
    const baseR = renderer.baseRadius || 200;

    // 1. Canvas viewport boundaries (normalized)
    const maxX = Math.max(0.4, (renderer.width * 0.5 - 24) / baseR);
    const maxY = Math.max(0.4, (renderer.height * 0.5 - 28) / baseR);
    const minX = -maxX + this.radius;
    const boundX = maxX - this.radius;
    const minY = -maxY + this.radius * 1.6;
    const boundY = maxY - this.radius;

    if (this.x < minX) {
      this.x = minX;
      if (this.vx < 0) this.vx = 0;
    } else if (this.x > boundX) {
      this.x = boundX;
      if (this.vx > 0) this.vx = 0;
    }

    if (this.y < minY) {
      this.y = minY;
      if (this.vy < 0) this.vy = 0;
    } else if (this.y > boundY) {
      this.y = boundY;
      if (this.vy > 0) this.vy = 0;
    }

    // 2. Central brass gyroscope core collision
    this.pushOutOfCircle(0, 0, 0.14);

    // 3. Workshop perimeter gears collision
    if (renderer.gears) {
      for (const g of renderer.gears) {
        this.pushOutOfCircle(g.ox, g.oy, g.r * 0.96);
      }
    }
  }

  pushOutOfCircle(cx, cy, obstacleRadius) {
    const dx = this.x - cx;
    const dy = this.y - cy;
    const dist = Math.hypot(dx, dy);
    const minDist = obstacleRadius + this.radius;

    if (dist < minDist) {
      if (dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        this.x = cx + nx * minDist;
        this.y = cy + ny * minDist;

        // Cancel velocity component pushing into the obstacle
        const dot = this.vx * nx + this.vy * ny;
        if (dot < 0) {
          this.vx -= dot * nx;
          this.vy -= dot * ny;
        }
      } else {
        this.y = cy + minDist;
      }
    }
  }
}

window.WorkshopCharacter = WorkshopCharacter;
