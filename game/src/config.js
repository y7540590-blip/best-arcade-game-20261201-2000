// Every number that tunes VOIDLIGHT lives here, so the game can be balanced
// without touching the rules in world.js or the drawing in render.js.
export const STEP = 1 / 60;

export const FIELD = {
  width: 1280,
  height: 720,
  // The player never flies above this line; the top strip is the HUD.
  playTop: 84,
};

export const PLAYER = {
  radius: 14,
  speed: 460,
  focusSpeed: 210,
  fireInterval: 0.16,
  rapidFireInterval: 0.085,
  bulletSpeed: 780,
  bulletRadius: 4,
  invulnerableSeconds: 2.2,
  startLives: 3,
};

export const ENEMY = {
  drone: { radius: 15, hp: 1, speed: 95, score: 100, fireInterval: 2.6 },
  weaver: { radius: 17, hp: 2, speed: 130, score: 200, fireInterval: 2.2 },
  tank: { radius: 26, hp: 6, speed: 55, score: 400, fireInterval: 1.8 },
  boss: { radius: 64, hp: 90, speed: 42, score: 5000, fireInterval: 0.9 },
};

export const BULLET = {
  enemySpeed: 240,
  enemyRadius: 6,
};

export const POWERUP = {
  fallSpeed: 90,
  radius: 13,
  dropChance: 0.14,
  durationSeconds: 10,
};

export const SCORING = {
  grazePoints: 25,
  grazeRadius: 30,
  comboWindowSeconds: 2.0,
  comboCap: 8,
  waveClearBonus: 500,
};

export const WAVES = {
  // Drones, weavers and tanks per wave, before the boss waves.
  baseDrones: 6,
  baseWeavers: 2,
  baseTanks: 0,
  dronesPerWave: 2,
  weaversPerWave: 1,
  tanksFromWave: 3,
  tanksPerWave: 1,
  bossEvery: 5,
  spawnGapSeconds: 0.55,
  betweenWavesSeconds: 2.4,
};

export const PARTICLES = {
  explosionCount: 26,
  sparkCount: 10,
  maxParticles: 420,
  floaterRiseSpeed: 46,
  floaterLifeSeconds: 1.1,
};

export const STARFIELD = {
  layers: [
    { count: 70, speed: 22, size: 1, alpha: 0.45 },
    { count: 46, speed: 55, size: 2, alpha: 0.7 },
    { count: 22, speed: 120, size: 2.5, alpha: 1.0 },
  ],
};
export const COLOURS = {
  backgroundTop: '#070a1d',
  backgroundBottom: '#0d1030',
  player: '#37f4ff',
  playerCore: '#e8feff',
  bullet: '#ffe45e',
  enemyBullet: '#ff4d8d',
  drone: '#ff7a3c',
  weaver: '#c86bff',
  tank: '#ff4d5e',
  boss: '#ff2e63',
  powerSpread: '#37f4ff',
  powerRapid: '#ffe45e',
  powerShield: '#7dff8a',
  text: '#eaf2ff',
  dimText: '#8fa3c8',
  accent: '#37f4ff',
};
