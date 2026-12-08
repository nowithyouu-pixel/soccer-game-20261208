// Lantern League — shared constants: pitch geometry, teams, match rules, physics.
// One job: every number the rest of the game agrees on lives here.
export const VIEW_W = 1280;
export const VIEW_H = 800;

// Pitch rectangle (the grass). Stands sit above and below it; the scoreboard
// bar sits at the very top.
export const PITCH = { x: 90, y: 150, w: 1100, h: 500 };
export const GOAL_W = 150; // goal-mouth height along the goal line
export const GOAL_DEPTH = 26;
export const CROSSBAR_Z = 34; // ball z above this sails over the bar

// A real match is 90 minutes; here it is compressed into 2 real minutes so a
// match can end inside a short play session. Displayed minutes scale 120s -> 90'.
export const MATCH_SECONDS = 120;
export const MATCH_MINUTES = 90;

export const PLAYER_R = 13;
export const BALL_R = 7;

export const TEAMS = {
  ember: {
    id: 'ember',
    name: 'Ember Foxes',
    short: 'EMB',
    shirt: '#ff7a1a',
    shirtDark: '#c24e00',
    shorts: '#2b2b33',
    socks: '#ff7a1a',
    skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f6d7b0'],
    attackRight: true, // user team attacks the right-hand goal
    userControlled: true,
  },
  harbor: {
    id: 'harbor',
    name: 'Harbor Gulls',
    short: 'HAR',
    shirt: '#17b8a6',
    shirtDark: '#0d7d72',
    shorts: '#12303a',
    socks: '#17b8a6',
    skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f6d7b0'],
    attackRight: false,
    userControlled: false,
  },
};

// Formation spots (fractions of pitch width/height), from each team's own
// goal outward: goalkeeper, two defenders, one midfielder, one striker.
export const FORMATION = [
  { x: 0.05, y: 0.5, role: 'keeper' },
  { x: 0.22, y: 0.25, role: 'defender' },
  { x: 0.22, y: 0.75, role: 'defender' },
  { x: 0.48, y: 0.5, role: 'midfield' },
  { x: 0.68, y: 0.5, role: 'striker' },
];

export const PHYSICS = {
  walkSpeed: 205,
  sprintSpeed: 305,
  dribbleFactor: 0.82, // carrying the ball slows a player a little
  staminaDrainSprint: 22, // per second
  staminaRegenIdle: 12,
  staminaRegenMove: 6,
  staminaMinSpeed: 0.72, // exhausted players keep 72% of their speed
  ballFriction: 0.985, // ground velocity retained per frame
  ballStopSpeed: 12,
  passSpeed: 620,
  shotSpeed: 880,
  shotRise: 180, // upward z velocity: a shot from inside 300px is still under the bar at the line
  gravityZ: 900, // z falls back to the grass
  stealRadius: 20,
  possessRadius: 24,
  shootRange: 300, // AI shoots inside this distance to goal
  passCooldown: 0.45,
};

export const COLORS = {
  night: '#0a1226',
  standTop: '#101a33',
  grassA: '#2f9e44',
  grassB: '#2a8f3e',
  line: 'rgba(255,255,255,0.92)',
  hudBar: '#0d1526',
  hudText: '#f4f6ff',
  accent: '#ffc53d',
  banner: '#ffcf3d',
};
