// Lantern League — the ball: ground physics plus a z-height so a driven
// shot visibly rises, with a shrinking shadow while it is in the air.
// One job: where the ball is, how fast it moves, and whether it crossed a line.
import { BALL_R, CROSSBAR_Z, GOAL_DEPTH, GOAL_W, PHYSICS, PITCH } from './config.js';
import { clamp } from './random.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    lastTouch: null, // team id that last touched it
    loose: true, // nobody is dribbling it right now
  };
}

export function placeBallAtCentre(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.loose = true;
}

// Kick the ball toward (tx, ty) at the given speed; lift>0 makes it rise.
export function kickBall(ball, tx, ty, speed, lift, teamId) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift;
  ball.lastTouch = teamId;
  ball.loose = true;
}

export function updateBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= PHYSICS.gravityZ * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  ball.vx *= Math.pow(PHYSICS.ballFriction, dt * 60);
  ball.vy *= Math.pow(PHYSICS.ballFriction, dt * 60);
  if (Math.hypot(ball.vx, ball.vy) < PHYSICS.ballStopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // Walls: the ball bounces off the touchlines and the goal line outside the
  // mouth; inside the mouth it may cross for a goal (checked by match.js).
  const top = PITCH.y + BALL_R;
  const bottom = PITCH.y + PITCH.h - BALL_R;
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_W / 2 - BALL_R;
  const left = PITCH.x + BALL_R;
  const right = PITCH.x + PITCH.w - BALL_R;
  if (ball.x < left && (!inMouth || ball.z >= CROSSBAR_Z)) {
    ball.x = left;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x > right && (!inMouth || ball.z >= CROSSBAR_Z)) {
    ball.x = right;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
  ball.x = clamp(ball.x, PITCH.x - 40, PITCH.x + PITCH.w + 40);
  ball.y = clamp(ball.y, PITCH.y - 40, PITCH.y + PITCH.h + 40);
}

// Returns 'ember' | 'harbor' | null: which team's goal the ball just entered,
// or null when it did not cross a line inside the mouth below the bar.
export function checkGoal(ball) {
  const cy = PITCH.y + PITCH.h / 2;
  if (ball.z >= CROSSBAR_Z) return null;
  if (Math.abs(ball.y - cy) >= GOAL_W / 2) return null;
  if (ball.x <= PITCH.x - GOAL_DEPTH + 4) return 'ember'; // into Ember's goal: Harbor scores
  if (ball.x >= PITCH.x + PITCH.w + GOAL_DEPTH - 4) return 'harbor'; // into Harbor's goal: Ember scores
  return null;
}
