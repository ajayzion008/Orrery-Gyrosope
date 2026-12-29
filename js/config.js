/**
 * Default configuration, color palette, and preset epicycle gyroscope models.
 * Radii are normalized (relative to the canvas base radius) so the simulation
 * scales smoothly across any screen size.
 */
window.GyroConfig = {
  ringPalette: [
    "#f5b971", // warm brass
    "#5eead4", // cyan teal
    "#a78bfa", // soft violet
    "#fb7185", // coral rose
    "#38bdf8", // sky blue
    "#fbbf24"  // amber gold
  ],

  defaults: {
    speed: 1.0,
    tiltDeg: 32,
    precession: 0.18,
    trailLength: 900,
    showGimbals: true,
    showOrbits: true,
    showGrid: true,
    showGlow: true
  },

  presets: [
    {
      id: "beginner",
      name: "Beginner Workshop",
      tiltDeg: 14,
      precession: 0.04,
      rings: [
        { radius: 0.42, speed: 0.35, phase: 0, color: "#f5b971" },
        { radius: 0.20, speed: -0.9, phase: 0.4, color: "#5eead4" }
      ]
    },
    {
      id: "orrery",
      name: "Classic Orrery",
      tiltDeg: 32,
      precession: 0.18,
      rings: [
        { radius: 0.44, speed: 0.6, phase: 0, color: "#f5b971" },
        { radius: 0.24, speed: -2.1, phase: 0.6, color: "#5eead4" },
        { radius: 0.12, speed: 5.4, phase: 1.4, color: "#a78bfa" }
      ]
    },
    {
      id: "spiro",
      name: "Harmonic Spirograph",
      tiltDeg: 18,
      precession: 0.08,
      rings: [
        { radius: 0.42, speed: 1.0, phase: 0, color: "#5eead4" },
        { radius: 0.26, speed: -3.0, phase: 0, color: "#fb7185" },
        { radius: 0.11, speed: 7.0, phase: 0.5, color: "#f5b971" }
      ]
    },
    {
      id: "golden",
      name: "Golden Ratio",
      tiltDeg: 38,
      precession: 0.24,
      rings: [
        { radius: 0.40, speed: 0.618, phase: 0, color: "#fbbf24" },
        { radius: 0.25, speed: 1.618, phase: 1.1, color: "#38bdf8" },
        { radius: 0.15, speed: -2.618, phase: 2.0, color: "#a78bfa" }
      ]
    },
    {
      id: "gimbal",
      name: "Triple Gimbal",
      tiltDeg: 52,
      precession: -0.32,
      rings: [
        { radius: 0.46, speed: 0.9, phase: 0, color: "#f5b971" },
        { radius: 0.22, speed: 2.7, phase: 0.8, color: "#5eead4" },
        { radius: 0.14, speed: -4.5, phase: 1.9, color: "#fb7185" },
        { radius: 0.07, speed: 8.1, phase: 0.2, color: "#38bdf8" }
      ]
    },
    {
      id: "petal",
      name: "Lotus Petal",
      tiltDeg: 0,
      precession: 0.0,
      rings: [
        { radius: 0.36, speed: 1.0, phase: 0, color: "#fb7185" },
        { radius: 0.28, speed: -4.0, phase: 0, color: "#5eead4" },
        { radius: 0.14, speed: 6.0, phase: 0.3, color: "#fbbf24" }
      ]
    }
  ]
};
