// Lantern League — the players: who they are, how they move, how tired
// they get, and the simple brains that press, support and shoot.
// One job: every player on the pitch and what they decide to do.
import { FORMATION, GOAL_W, PHYSICS, PITCH, PLAYER_R, TEAMS } from './config.js';
import { angleTo, clamp, dist } from './random.js';
import { kickBall } from './ball.js';

const FIRST_NAMES = ['Raka', 'Dimas', 'Yusuf', 'Bimo', 'Arka', 'Sinta', 'Reno', 'Fajar', 'Tari', 'Gilang'];
const LAST_NAMES = ['Wijaya', 'Santoso', 'Pratama', 'Nugroho', 'Saputra', 'Hidayat', 'Ramadhan', 'Kusuma'];

export function makeSquad(teamId, rng) {
  const team = TEAMS[teamId];
  const players = FORMATION.map((spot, i) => {
    const flip = team.attackRight ? 1 : -1;
    const fx = team.attackRight ? spot.x : 1 - spot.x;
    return {
      id: `${teamId}-${i}`,
      team: teamId,
      role: spot.role,
      name: `${FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`,
      number: [1, 4, 5, 8, 9][i],
      homeX: PITCH.x + PITCH.w * fx,
      homeY: PITCH.y + PITCH.h * spot.y,
      x: PITCH.x + PITCH.w * fx,
      y: PITCH.y + PITCH.h * spot.y,
      vx: 0,
      vy: 0,
      facing: team.attackRight ? 0 : Math.PI,
      stamina: 100,
      sprinting: false,
      hasBall: false,
      passCooldown: 0,
      decisionTimer: 0,
      moveTarget: null, // mouse click target for the controlled player
      skin: team.skin[i % team.skin.length],
    };
  });
  return players;
}

function speedOf(p) {
  const stamFactor = PHYSICS.staminaMinSpeed + (1 - PHYSICS.staminaMinSpeed) * (p.stamina / 100);
  const base = p.sprinting ? PHYSICS.sprintSpeed : PHYSICS.walkSpeed;
  return base * stamFactor * (p.hasBall ? PHYSICS.dribbleFactor : 1);
}

function moveToward(p, tx, ty, dt, sprint) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 4) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const sp = speedOf(p);
  p.vx = ((tx - p.x) / d) * sp;
  p.vy = ((ty - p.y) / d) * sp;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.facing = Math.atan2(p.vy, p.vx);
  p.sprinting = sprint && p.stamina > 5;
}

function drainStamina(p, dt) {
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - PHYSICS.staminaDrainSprint * dt);
  else if (Math.hypot(p.vx, p.vy) > 10) p.stamina = Math.min(100, p.stamina + PHYSICS.staminaRegenMove * dt);
  else p.stamina = Math.min(100, p.stamina + PHYSICS.staminaRegenIdle * dt);
}

function keepOnPitch(p) {
  p.x = clamp(p.x, PITCH.x - 20, PITCH.x + PITCH.w + 20);
  p.y = clamp(p.y, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
}

// Where a player should stand when their team does not have the ball:
// their home spot shifted toward the ball, so the shape presses up.
function defensiveSpot(p, ball) {
  const shift = 0.35;
  return {
    x: p.homeX + (ball.x - p.homeX) * shift * 0.45,
    y: p.homeY + (ball.y - p.homeY) * shift * 0.45,
  };
}

// Where a player should stand when their team has the ball: push up and
// offer a passing lane away from the carrier.
function attackingSpot(p, ball, carrier) {
  const team = TEAMS[p.team];
  const dir = team.attackRight ? 1 : -1;
  const spread = p.id === carrier?.id ? 0 : 1;
  return {
    x: p.homeX + dir * 90 + (ball.x - p.homeX) * 0.35 * spread,
    y: p.homeY + (ball.y - p.homeY) * 0.25 * spread,
  };
}

// Pick the best teammate to pass to in roughly direction `angle`:
// aligned with the pass, ahead of the ball, and not marked tight.
function bestPassTarget(players, passer, angle) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of players) {
    if (mate.team !== passer.team || mate.id === passer.id) continue;
    const d = dist(passer.x, passer.y, mate.x, mate.y);
    if (d < 30 || d > 620) continue;
    const a = angleTo(passer.x, passer.y, mate.x, mate.y);
    let diff = Math.abs(a - angle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const score = Math.cos(diff) * 2 - d / 620 + (mate.role === 'striker' ? 0.25 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

export function passBall(ball, players, passer, angle) {
  if (passer.passCooldown > 0) return false;
  const target = bestPassTarget(players, passer, angle);
  if (!target) return false;
  // Lead the pass: aim slightly ahead of the receiver's run.
  const lead = 26;
  const tx = target.x + Math.cos(target.facing) * lead;
  const ty = target.y + Math.sin(target.facing) * lead;
  kickBall(ball, tx, ty, PHYSICS.passSpeed, 0, passer.team);
  passer.hasBall = false;
  passer.passCooldown = PHYSICS.passCooldown;
  return true;
}

export function shootBall(ball, players, shooter) {
  if (shooter.passCooldown > 0) return false;
  const team = TEAMS[shooter.team];
  const goalX = team.attackRight ? PITCH.x + PITCH.w + 30 : PITCH.x - 30;
  const cy = PITCH.y + PITCH.h / 2;
  // Aim at the far corner from the shooter: top or bottom post.
  const cornerY = shooter.y < cy ? cy - GOAL_W / 2 + 12 : cy + GOAL_W / 2 - 12;
  kickBall(ball, goalX, cornerY, PHYSICS.shotSpeed, PHYSICS.shotRise, shooter.team);
  shooter.hasBall = false;
  shooter.passCooldown = PHYSICS.passCooldown;
  return true;
}

// One AI brain tick for a single player. `controlled` is the user-driven
// player (skipped here); `carrier` is whoever currently dribbles.
export function updatePlayerAI(p, players, ball, carrier, dt, rng) {
  p.passCooldown = Math.max(0, p.passCooldown - dt);
  p.decisionTimer -= dt;
  const myTeamHasBall = carrier && carrier.team === p.team;
  const oppGoalX = TEAMS[p.team].attackRight ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;

  if (p.role === 'keeper') {
    // Stay on the goal line, shuffling with the ball's height up the pitch.
    const gx = TEAMS[p.team].attackRight ? PITCH.x + 14 : PITCH.x + PITCH.w - 14;
    const gy = goalY + (ball.y - goalY) * 0.45;
    moveToward(p, gx, gy, dt, false);
    return;
  }

  if (p.hasBall) {
    // With the ball: drive at goal, shoot in range, pass when pressed.
    const dGoal = dist(p.x, p.y, oppGoalX, goalY);
    const nearestFoe = nearestOpponent(players, p);
    const pressed = nearestFoe && dist(p.x, p.y, nearestFoe.x, nearestFoe.y) < 46;
    if (dGoal < PHYSICS.shootRange && p.decisionTimer <= 0) {
      shootBall(ball, players, p);
      p.decisionTimer = 0.8;
      return;
    }
    if (pressed && p.decisionTimer <= 0 && rng() < 0.6) {
      const angle = angleTo(p.x, p.y, oppGoalX, goalY);
      if (passBall(ball, players, p, angle)) {
        p.decisionTimer = 0.7;
        return;
      }
    }
    if (p.decisionTimer <= 0) p.decisionTimer = 0.25;
    moveToward(p, oppGoalX, goalY + (p.y - goalY) * 0.3, dt, dGoal > 200);
    return;
  }

  if (myTeamHasBall) {
    const spot = attackingSpot(p, ball, carrier);
    moveToward(p, spot.x, spot.y, dt, false);
    return;
  }

  // Defending: the nearest outfield player presses the carrier; the rest
  // drop into shape and cut the passing lanes.
  const nearestToBall = nearestOutfield(players, p.team, ball);
  if (nearestToBall && nearestToBall.id === p.id) {
    moveToward(p, ball.x, ball.y, dt, true);
  } else {
    const spot = defensiveSpot(p, ball);
    moveToward(p, spot.x, spot.y, dt, false);
  }
}

function nearestOpponent(players, p) {
  let best = null;
  let bestD = Infinity;
  for (const q of players) {
    if (q.team === p.team) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return best;
}

function nearestOutfield(players, teamId, ball) {
  let best = null;
  let bestD = Infinity;
  for (const q of players) {
    if (q.team !== teamId || q.role === 'keeper') continue;
    const d = dist(q.x, q.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return best;
}

// The controlled player: keyboard moves them, a mouse click sets a target.
export function updateControlledPlayer(p, input, dt) {
  p.passCooldown = Math.max(0, p.passCooldown - dt);
  const kx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ky = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (kx !== 0 || ky !== 0) {
    p.moveTarget = null;
    const d = Math.hypot(kx, ky);
    const sp = speedOf(p);
    p.vx = (kx / d) * sp;
    p.vy = (ky / d) * sp;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.facing = Math.atan2(ky, kx);
    p.sprinting = input.sprint && p.stamina > 5;
  } else if (p.moveTarget) {
    moveToward(p, p.moveTarget.x, p.moveTarget.y, dt, input.sprint);
    if (dist(p.x, p.y, p.moveTarget.x, p.moveTarget.y) < 6) p.moveTarget = null;
  } else {
    p.vx = 0;
    p.vy = 0;
    p.sprinting = false;
  }
  drainStamina(p, dt);
  keepOnPitch(p);
}

export function updatePlayerCommon(p, dt) {
  drainStamina(p, dt);
  keepOnPitch(p);
}
